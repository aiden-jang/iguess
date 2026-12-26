import type { AiBinding } from "./env.ts";
import { promptFor, rank } from "./visionText.ts";
import type { VisionProvider } from "./visionTypes.ts";

export const DEFAULT_WORKERS_AI_MODEL = "@cf/moondream/moondream3.1-9B-A2B";

export class WorkersAIProvider implements VisionProvider {
  readonly name = "workers-ai";
  constructor(
    private ai: AiBinding,
    private model: string,
  ) {}

  async guess(pngBase64: string, hint?: string, signal?: AbortSignal) {
    const prompt = promptFor(hint);
    // Existing model overrides can still use the byte-array vision API.
    const query = this.model.startsWith("@cf/moondream/");
    const inputs: Parameters<AiBinding["run"]>[1] = query
      ? {
          task: "query",
          image: `data:image/png;base64,${pngBase64}`,
          question: prompt,
          reasoning: false,
          max_tokens: 48,
        }
      : {
          image: Array.from(atob(pngBase64), (c) => c.charCodeAt(0)),
          prompt,
          max_tokens: 24,
        };
    signal?.throwIfAborted();
    const result = await this.ai.run(this.model, inputs);
    const text = query
      ? result.answer
      : (result.description ?? result.response);
    return rank(text ?? "");
  }
}
