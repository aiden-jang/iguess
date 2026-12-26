const TIMEOUT_MS = 8_000;

export interface HealthBody {
  ok?: boolean;
  provider?: string;
  guessReady?: boolean;
  status?: "configured" | "operational" | "degraded" | "unavailable";
  retiring?: boolean;
}

// Health checks disclose mock fallback before it becomes a silent recognition failure.
export async function aiWorkerProblem(
  baseUrl: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  if (!baseUrl) return "AI_WORKER_URL is unset, so AI modes have no AI";
  let res: Response;
  try {
    res = await fetchImpl(`${baseUrl.replace(/\/$/, "")}/health`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    return `ai-worker unreachable: ${err instanceof Error ? err.message : String(err)}`;
  }
  if (!res.ok) return `ai-worker /health responded ${res.status}`;
  const body = (await res.json().catch(() => null)) as HealthBody | null;
  if (!body?.ok) return "ai-worker /health did not report ok";
  if (body.provider === "mock")
    return "ai-worker is on the mock provider: check the vision key";
  if (body.guessReady !== true || body.status === "unavailable")
    return "ai-worker vision is disabled: configure AI_SHARED_SECRET on both Workers";
  if (!body.provider) return "ai-worker reported no provider";
  if (body.retiring)
    return "ai-worker uses a retiring model: review model overrides";
  if (body.status === "degraded")
    return "ai-worker recently failed to use its primary vision provider";
  return null;
}
