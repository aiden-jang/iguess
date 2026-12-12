import { ClubFace } from "./ClubFace";
import { Icon } from "./Icon";
import "./room-error.css";

export function RoomError({
  reason,
  onLeave,
}: {
  reason: string;
  onLeave: () => void;
}) {
  const split = reason.indexOf(". ");
  const title = split === -1 ? reason : reason.slice(0, split + 1);
  const advice =
    split === -1
      ? "Go back to join another room or start one of your own."
      : reason.slice(split + 2);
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
