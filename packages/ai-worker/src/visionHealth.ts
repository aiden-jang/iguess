import type { Env } from "./env.ts";
import type { VisionProvider } from "./visionTypes.ts";
import { DEFAULT_OPENAI_MODEL } from "./visionProviders.ts";
import { DEFAULT_WORKERS_AI_MODEL } from "./workersVision.ts";

// Observations are local to this isolate. Never retain requests or schedule paid probes.
export class VisionHealth {
  private recent?: { primary: string; actual?: string; until: number };

  record(primary: string, actual?: string, now = Date.now()) {
    this.recent = { primary, actual, until: now + 300_000 };
  }

  report(env: Env, providers: VisionProvider[], now = Date.now()) {
    const provider = providers[0]?.name ?? "mock";
    const guessReady = provider !== "mock" && Boolean(env.AI_SHARED_SECRET);
    const recent = this.recent;
    const observed = recent?.primary === provider && recent.until > now;
    const status = !guessReady
      ? "unavailable"
      : !observed
        ? "configured"
        : recent.actual === provider
          ? "operational"
          : "degraded";
    const retiring = providers.some(({ name }) => {
      if (name === "openai")
        return /^gpt-4o-mini(-2024-07-18)?$/.test(
          env.OPENAI_MODEL ?? DEFAULT_OPENAI_MODEL,
        );
      return (
        name === "workers-ai" &&
        (env.WORKERS_AI_MODEL ?? DEFAULT_WORKERS_AI_MODEL) ===
          "@cf/llava-hf/llava-1.5-7b-hf"
      );
    });
    return { ok: true, provider, guessReady, status, retiring };
  }
}
