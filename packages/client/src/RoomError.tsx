import { ClubFace } from "./ClubFace";
import { Icon } from "./Icon";
import type { RoomFailure } from "./roomTransport";
import "./room-error.css";

const messages = {
  load: [
    "The game couldn’t load.",
    "Check your connection, then reload to try again.",
  ],
  unreachable: [
    "We couldn’t reach the room.",
    "Check your connection and try joining again.",
  ],
  removed: ["The host removed you from this room."],
  expired: ["This room expired after a day without activity."],
  taken: [
    "That code already belongs to another room.",
    "Go back and generate a new code.",
  ],
  moved: [
    "This room was reopened in another tab.",
    "Return to join to play here again.",
  ],
};

export function RoomError({
  reason,
  onLeave,
}: {
  reason: Exclude<RoomFailure, "full"> | "load";
  onLeave: () => void;
}) {
  const [
    title,
    advice = "Go back to join another room or start one of your own.",
  ] = messages[reason];
  return (
    <main className="room-error">
      <div className="room-brand">
        iguess <ClubFace />
      </div>
      <section role="alert" aria-labelledby="room-error-title">
        <ClubFace />
        <h1 id="room-error-title">{title}</h1>
        <p>{advice}</p>
        <button type="button" onClick={onLeave}>
          Back to join <Icon name="arrow" />
        </button>
        <a href="mailto:me@aidenjang.com">Get help</a>
      </section>
      <span>No drawing skills lost. Try again.</span>
    </main>
  );
}
