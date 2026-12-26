import { usePlayStatus } from "./usePlayStatus";
import { usesVision } from "./gameModes";

export function VisionNotice({
  mode,
  onMode,
}: {
  mode: string;
  onMode?: (mode: string) => void;
}) {
  return usesVision(mode) ? <LiveVisionNotice onMode={onMode} /> : null;
}

function LiveVisionNotice({ onMode }: { onMode?: (mode: string) => void }) {
  return <VisionFeedback status={usePlayStatus()} onMode={onMode} />;
}

export function VisionFeedback({
  status: { vision, retry },
  onMode,
}: {
  status: ReturnType<typeof usePlayStatus>;
  onMode?: (mode: string) => void;
}) {
  if (vision === "ready") return null;
  return (
    <aside className="vision-notice" aria-label="AI availability">
      <p>
        {vision === "checking"
          ? "Checking live AI guessing…"
          : vision === "offline"
            ? "You’re offline. Reconnect to check live AI guessing."
            : vision === "unknown"
              ? "Couldn’t check live AI guessing."
              : "Live AI guessing is unavailable. Drawing still works."}
      </p>
      {vision !== "checking" && vision !== "offline" && (
        <div>
          {onMode ? (
            <button type="button" onClick={() => onMode("ai-drawer")}>
              Play AI Drawer instead ↗
            </button>
          ) : (
            <a href="/#mode=ai-drawer">Start a new AI Drawer room ↗</a>
          )}
          <button type="button" onClick={retry}>
            Check again
          </button>
        </div>
      )}
    </aside>
  );
}
