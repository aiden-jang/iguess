import { ClubFace } from "./ClubFace";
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
          <p>You’re invited</p>
          <h2 id="join-form-title">
            {draftRoom.trim() ? (
              <bdi translate="no">{draftRoom}</bdi>
            ) : (
              "New room"
            )}
          </h2>
          <p className="invite-mode">
            {mode && <span>{mode.label}</span>}
            <span>The host sets the mode.</span>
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
          New room <bdi translate="no">{draftRoom}</bdi>
        </h2>
      </>
    );
  }
  return (
    <>
      <div className="join-card-heading">
        <h2 id="join-form-title">Get a room.</h2>
        <ClubFace />
      </div>
      <p className="join-form-aside">A name. That’s the paperwork.</p>
    </>
  );
}
