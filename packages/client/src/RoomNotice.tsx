import { Icon } from "./Icon";
import { DraftNote } from "./RoomFeedbackArt";

export function ConnectionNotice({
  offline,
  hasDraft,
}: {
  offline: boolean;
  hasDraft: boolean;
}) {
  const status = offline ? "You’re offline." : "Reconnecting…";
  return (
    <div className="room-notice connection-notice" role="alert">
      <DraftNote />
      <div>
        {hasDraft ? (
          <>
            <span className="sr-only">{status} </span>
            <strong>Draft kept in this tab</strong>
            <small>
              {offline
                ? "Send it when you’re back online."
                : "Send it once you reconnect."}
            </small>
          </>
        ) : (
          <strong>{status}</strong>
        )}
      </div>
    </div>
  );
}

export function RoomNotice({
  message,
  onDismiss,
}: {
  message?: string | null;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  return (
    <div className="room-notice" role="status">
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          aria-label="Dismiss room update"
          onClick={onDismiss}
        >
          <Icon name="close" />
        </button>
      )}
    </div>
  );
}
