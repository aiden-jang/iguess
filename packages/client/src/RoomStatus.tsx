import { Icon } from "./Icon";
import { FullBox, PaperPlane } from "./RoomStatusArt";
import "./room-status.css";

export function RoomStatus({
  kind,
  room,
  onLeave,
}: {
  kind: "opening" | "full";
  room: string;
  onLeave: () => void;
}) {
  const opening = kind === "opening";
  const code = <bdi translate="no">#{room}</bdi>;
  return (
    <main className="room-status" data-kind={kind}>
      <div className="room-status-brand">
        iguess <img src="/icon.svg?v=3" alt="" width="32" height="32" />
      </div>
      <div className="room-status-body">
        {opening ? <PaperPlane /> : <FullBox />}
        <div role={opening ? "status" : "alert"} aria-atomic="true">
          {opening ? (
            <>
              <h1>
                Opening your room<span>…</span>
              </h1>
              <p>Joining {code}</p>
            </>
          ) : (
            <>
              <h1>This room is full.</h1>
              <p>Ask the host of {code} to make space, or join another room.</p>
            </>
          )}
        </div>
        <button type="button" onClick={onLeave}>
          <Icon name="left" />
          Back to join
        </button>
        {!opening && <a href="mailto:me@aidenjang.com">Get help</a>}
      </div>
    </main>
  );
}
