import { test } from "node:test";
import assert from "node:assert/strict";
import { describeEvidence, wrapCaption } from "./evidenceCard";
import { fittedLabel, scoreRows } from "./evidenceArtwork";

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const parts = (s: string) =>
  Array.from(segmenter.segment(s), ({ segment }) => segment);
const ctx = {
  measureText: (s: string) => ({ width: parts(s).length * 10 }) as TextMetrics,
};

test("long unbroken guesses fit every evidence-card line with whole emoji", () => {
  const emoji = "👩🏽‍💻";
  const lines = wrapCaption(ctx, emoji.repeat(30), 100, 2);
  assert.deepEqual(lines, [emoji.repeat(10), `${emoji.repeat(9)}…`]);
  for (const line of lines) assert.ok(ctx.measureText(line).width <= 100);
});
test("captions preserve short words and complete accents without needless ellipses", () => {
  assert.deepEqual(wrapCaption(ctx, "small dog", 100, 2), ["small dog"]);
  assert.deepEqual(wrapCaption(ctx, "cafe\u0301 noir", 50, 2), [
    "cafe\u0301",
    "noir",
  ]);
  assert.deepEqual(wrapCaption(ctx, "", 100, 2), []);
  assert.equal(fittedLabel(ctx, "cafe\u0301".repeat(100), 50), "cafe\u0301…");
  assert.equal(fittedLabel(ctx, "snail", 45), "snail");
});

const item = {
  word: "sun",
  artist: "Mia",
  png: "",
  guess: "fried egg",
  right: false,
};
test("only AI guessing turns show AI feedback on the print", () => {
  assert.deepEqual(describeEvidence(item), {
    credit: "by Mia",
    caption: "“fried egg”",
    guessing: true,
    right: false,
  });
  assert.equal(describeEvidence({ ...item, right: true }).caption, "AI got it");
  assert.equal(
    describeEvidence({ ...item, guess: null }).caption,
    "AI had no guess.",
  );
  const classic = describeEvidence({
    ...item,
    aiParticipated: false,
    right: true,
  });
  assert.deepEqual(classic, {
    credit: "by Mia",
    caption: "Human-made. Somehow.",
    guessing: false,
    right: false,
  });
  const machine = describeEvidence({
    ...item,
    artist: undefined,
    drawerId: "ai-1",
  });
  assert.deepEqual(machine, {
    credit: "by AI",
    caption: "Drawn by AI",
    guessing: false,
    right: false,
  });
});

test("export standings keep names and scores together across narrow columns", () => {
  const scores = "you 8  ·  Mia 6  ·  Jo 5  ·  🤖 3";
  assert.deepEqual(scoreRows(ctx, scores, 160), [
    "you 8  ·  Mia 6",
    "Jo 5  ·  AI 3",
  ]);
  assert.deepEqual(scoreRows(ctx, "Humans 4 · AI 2", 220), ["Humans 4 · AI 2"]);
  assert.deepEqual(scoreRows(ctx, "🤖 Mia 3  ·  🤖 1", 80), [
    "🤖 Mia 3",
    "AI 1",
  ]);
});
