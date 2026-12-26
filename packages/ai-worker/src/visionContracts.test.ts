import assert from "node:assert/strict";
import { test } from "node:test";
import { guessWithFallback, selectProviders } from "./visionProviders.ts";
import { VisionHealth } from "./visionHealth.ts";
import type { Env } from "./env.ts";

const hint = "g _ i t _ r";

test("OpenAI sends a bounded image query and reads ranked Chat Completions", async (t) => {
  const controller = new AbortController();
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.openai.com/v1/chat/completions");
    assert.equal(init.signal, controller.signal);
    const body = JSON.parse(String(init.body));
    assert.equal(body.model, "gpt-6-luna");
    assert.equal(body.reasoning_effort, "none");
    assert.equal(body.max_completion_tokens, 48);
    assert.equal(body.store, false);
    assert.ok(!("max_tokens" in body));
    const [text, image] = body.messages[0].content;
    assert.ok(text.text.includes(hint));
    assert.ok(!text.text.includes("guitar"));
    assert.equal(image.image_url.url, "data:image/png;base64,QUJD");
    return Response.json({
      choices: [{ message: { content: "guitar, violin, guitar" } }],
    });
  });
  const [primary] = selectProviders({ OPENAI_API_KEY: "fixture" });
  assert.deepEqual(await primary!.guess("QUJD", hint, controller.signal), [
    "guitar",
    "violin",
  ]);
});

test("custom OpenAI selection preserves the override without Luna options", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      assert.equal(body.model, "custom");
      assert.ok(!("reasoning_effort" in body));
      return Response.json({ choices: [{ message: { content: "apple" } }] });
    },
  );
  const [provider] = selectProviders({
    OPENAI_API_KEY: "fixture",
    OPENAI_MODEL: "custom",
  });
  assert.deepEqual(await provider!.guess("QUJD"), ["apple"]);
});

test("Moondream query uses a private data URI and reads the answer", async () => {
  const [provider] = selectProviders({
    AI: {
      async run(model, input) {
        assert.equal(model, "@cf/moondream/moondream3.1-9B-A2B");
        assert.ok("task" in input);
        assert.equal(input.task, "query");
        assert.equal(input.image, "data:image/png;base64,QUJD");
        assert.equal(input.reasoning, false);
        assert.ok(input.question.includes(hint));
        assert.ok(!input.question.includes("guitar"));
        return { answer: "guitar, banjo" };
      },
    },
  });
  assert.deepEqual(await provider!.guess("QUJD", hint), ["guitar", "banjo"]);
});

test("an empty paid reply tries the next provider and discloses mock as a last resort", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ choices: [] }),
  );
  const env = {
    OPENAI_API_KEY: "fixture",
    AI: { run: async () => ({ answer: "tree" }) },
  };
  const result = await guessWithFallback(selectProviders(env), "QUJD");
  assert.equal(result?.provider, "workers-ai");
  assert.equal(result?.guess, "tree");
  const empty = selectProviders({ AI: { run: async () => ({ answer: "" }) } });
  assert.equal((await guessWithFallback(empty, "QUJD"))?.provider, "mock");
});

const configured: Env = {
  OPENAI_API_KEY: "fixture",
  AI_SHARED_SECRET: "fixture",
};
test("health distinguishes configuration from recent inference and expires evidence", () => {
  const health = new VisionHealth();
  const report = (now: number) =>
    health.report(configured, selectProviders(configured), now);
  assert.equal(report(0).status, "configured");
  assert.equal(report(0).retiring, false);
  health.record("openai", "openai", 1);
  assert.equal(report(2).status, "operational");
  health.record("openai", "workers-ai", 3);
  assert.equal(report(4).status, "degraded");
  health.record("openai", "mock", 5);
  assert.equal(report(6).status, "degraded");
  assert.equal(report(300005).status, "configured");
  assert.equal(health.report({}, selectProviders({})).status, "unavailable");
});

test("known retired model overrides are flagged even on a backup provider", () => {
  const health = new VisionHealth();
  for (const env of [
    { ...configured, OPENAI_MODEL: "gpt-4o-mini" },
    {
      ...configured,
      WORKERS_AI_MODEL: "@cf/llava-hf/llava-1.5-7b-hf",
      AI: { run: async () => ({}) },
    },
  ])
    assert.equal(health.report(env, selectProviders(env)).retiring, true);
});
