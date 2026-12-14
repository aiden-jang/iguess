import "./room-header.css";
import "./room-invite.css";
import type { PlayerInfo } from "@iguess/shared";
import { AvatarFace } from "./AvatarFace";
import { isAI } from "./roomView";
import { useRef, type ReactNode } from "react";
import {
  InvitePlane,
  InviteCheck,
  InviteEnvelope,
  RetryArrow,
  OfflineSignal,
} from "./RoomFeedbackArt";
import { useDismissibleDetails } from "./useDismissibleDetails";
import { connectionLabel, inviteLabel, type InviteResult } from "./labels";
import { FeedbackSettings } from "./FeedbackSettings";
import { ScoreReadout } from "./ScoreReadout";
import { Icon } from "./Icon";
import { ResourceLinks } from "./ResourceDialog";
import { ClubFace } from "./ClubFace";
import { ConfirmButton } from "./ConfirmButton";

interface Props {
  room: string;
  players: PlayerInfo[];
  points?: number;
  showScores?: boolean;
  modeLabel: string;
  connected: boolean;
  online: boolean;
  everConnected: boolean;
  inviteResult: InviteResult;
  inviteUrl: string;
  onInvite: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onLeave: () => void;
  children: ReactNode;
}

export function RoomHeader(p: Props) {
  const roster = useDismissibleDetails();
  const inviteButton = useRef<HTMLButtonElement>(null);
  const delivered = p.inviteResult === "copied" || p.inviteResult === "shared";
  const active = p.players.filter(
    (player) => !player.spectator && player.connected !== false,
  );
  const scores = p.showScores !== false;
  const rosterLabel = scores ? "Players & scores" : "Players";
  return (
    <header className="room-header" aria-label="Room controls">
      <a className="room-skip" href="#room-main">
        Skip to the game
      </a>
      <div className="room-identity">
        <span className="room-wordmark room-brand">
          iguess
          <ClubFace />
        </span>
        <div className="room-context">
          <span title={p.room} className="room-code" translate="no">
            #{p.room}
          </span>
          <span className="room-mode">{p.modeLabel}</span>
        </div>
      </div>
      <div
        className="room-connection"
        data-connected={p.connected}
        data-offline={!p.online}
      >
        {p.online ? <span aria-hidden /> : <OfflineSignal />}
        {p.online ? connectionLabel(p.connected, p.everConnected) : "Offline"}
      </div>
      <div className="room-actions">
        <details {...roster} className="room-roster">
          <summary>
            <span className="avatar-stack" aria-hidden="true">
              {active.slice(0, 3).map((player) => (
                <AvatarFace
                  key={player.id}
                  value={isAI(player.id) ? "👽" : (player.avatar ?? "🐶")}
                />
              ))}
            </span>
            <span>
              {active.length} {active.length === 1 ? "player" : "players"}
            </span>
            {scores && <span className="sr-only">and scores</span>}
            {scores && p.points !== undefined && (
              <ScoreReadout points={p.points} />
            )}
            <Icon name="chevron" />
          </summary>
          <div className="roster-popover">
            <div className="roster-heading">
              <h2>{rosterLabel}</h2>
            </div>
            {p.children}
            <FeedbackSettings />
          </div>
        </details>
        <button
          ref={inviteButton}
          type="button"
          className="room-invite"
          data-result={p.inviteResult}
          onClick={p.onInvite}
          disabled={p.inviteResult === "sharing"}
          aria-label={inviteLabel(p.inviteResult)}
        >
          {delivered ? (
            <>
              <InvitePlane />
              <strong>
                {p.inviteResult === "copied" ? (
                  <>
                    <span className="invite-full">Link copied</span>
                    <span className="invite-short">Copied</span>
                  </>
                ) : (
                  "Shared"
                )}
              </strong>
              <InviteCheck />
            </>
          ) : (
            <>
              <span className="invite-full" aria-hidden>
                {inviteLabel(p.inviteResult)}
              </span>
              <span className="invite-short" aria-hidden>
                {p.inviteResult === "sharing" ? "Sharing…" : "Invite"}
              </span>
              {p.inviteResult === "failed" ? (
                <InvitePlane />
              ) : (
                !p.inviteResult && <Icon name="copy" />
              )}
            </>
          )}
        </button>
        <button
          type="button"
          className="room-sound"
          aria-pressed={!p.muted}
          onClick={p.onToggleMute}
        >
          <Icon name={p.muted ? "muted" : "sound"} />
          <span className="sr-only">{p.muted ? "Sound off" : "Sound on"}</span>
        </button>
        <ConfirmButton
          className="room-leave"
          title="Leave this room?"
          description="You’ll return to the join screen. Save any drawings you want to keep first."
          confirmLabel="Leave room"
          onConfirm={p.onLeave}
        >
          <span className="sr-only">← </span>Leave
        </ConfirmButton>
        <ResourceLinks />
      </div>
      {p.inviteResult === "failed" && (
        <div className="invite-recovery">
          <InviteEnvelope />
          <div className="invite-caption">
            <label htmlFor="invite-link">Copy the room link</label>
            <small id="invite-error" role="alert">
              Sharing failed. Select and copy the link.
            </small>
          </div>
          <textarea
            id="invite-link"
            aria-describedby="invite-error"
            value={p.inviteUrl}
            readOnly
            rows={1}
            spellCheck={false}
            onFocus={(event) => event.currentTarget.select()}
            onMouseDown={(event) => {
              if (event.button === 0) event.preventDefault();
            }}
            onClick={(event) => {
              const link = event.currentTarget;
              link.focus({ preventScroll: true });
              link.setSelectionRange(0, link.value.length);
            }}
          />
          <button
            type="button"
            onClick={() => {
              // The retry button disappears while the share sheet is open.
              inviteButton.current?.focus({ preventScroll: true });
              p.onInvite();
            }}
          >
            <RetryArrow />
            Try again
          </button>
        </div>
      )}
    </header>
  );
}
