import { Icon } from "./Icon";
import { LastRoomSketch, RoomInvitation } from "./JoinArt";
import { MODES } from "./gameModes";
import type { JoinProps } from "./join.types";
import "./join-heading.css";

type Props = Pick<
  JoinProps,
  "invited" | "draftRoom" | "draftMode" | "lastRoom" | "selectRoom"
>;

export function JoinHeading({
  invited,
  draftRoom,
  draftMode,
  lastRoom,
  selectRoom,
}: Props) {
  if (invited) {
    const mode = MODES.find((entry) => entry.value === draftMode);
    return (
      <div className="join-invitation">
        <div>
          <p>{lastRoom === draftRoom ? "Welcome back!" : "You’re invited"}</p>
          <h2 id="join-form-title">
            {draftRoom.trim() ? (
              <bdi translate="no">{draftRoom}</bdi>
            ) : (
              "New room"
            )}
          </h2>
          <p className="invite-mode">
            {mode && (
              <span>
                {mode.label} · {mode.audience}
              </span>
            )}
            <span>{mode?.blurb ?? "The host sets the mode."}</span>
          </p>
        </div>
        <RoomInvitation />
      </div>
    );
  }
  if (lastRoom) {
    return (
      <>
        <div className="returning-room">
          <LastRoomSketch />
          <div>
            <p>Last room</p>
            <bdi translate="no">{lastRoom}</bdi>
          </div>
          <button
            type="button"
            aria-label={`Rejoin ${lastRoom}`}
            onClick={() => selectRoom(lastRoom)}
          >
            Rejoin <Icon name="arrow" />
          </button>
        </div>
        <h2 id="join-form-title" className="fresh-room">
          Start a new game
        </h2>
      </>
    );
  }
  return (
    <>
      <div className="join-card-heading">
        <h2 id="join-form-title">You’re up!</h2>
        <svg viewBox="0 0 48 50" aria-hidden="true">
          <path
            fill="#f44a30"
            d="M0 24L8 0 16 3 5 25ZM12 29L34 7 40 14 15 33ZM18 39L44 31 46 40 19 44Z"
          />
        </svg>
      </div>
      <p className="join-form-aside">
        A drawing game for friends, robots and people who can’t draw.
      </p>
    </>
  );
}
