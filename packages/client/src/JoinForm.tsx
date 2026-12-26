import { AvatarFace } from "./AvatarFace";
import { Icon } from "./Icon";
import { AvatarPicker } from "./AvatarPicker";
import { useEffect, useState } from "react";
import { VisionFeedback } from "./VisionNotice";
import { usePlayStatus } from "./usePlayStatus";
import { JoinHeading } from "./JoinHeading";
import { PlayOptions } from "./PlayOptions";
import { modeInfo, randomName } from "./gameModes";
import type { JoinProps } from "./join.types";
import { useOnline } from "./useOnline";
import { preloadRoom } from "./RoomGate";

export function JoinForm(p: JoinProps) {
  const online = useOnline();
  const [editing, setEditing] = useState(false);
  const codeOpen = editing || !!p.roomError;
  const direct = p.invited || codeOpen;
  const status = usePlayStatus(!direct);
  const canPlay = online && !!p.draftName.trim();
  const game = modeInfo(p.draftMode);
  useEffect(() => {
    if (p.entryError) document.getElementById("player-name")?.focus();
    else if (codeOpen)
      document.querySelector<HTMLInputElement>("#room-code")?.focus();
  }, [codeOpen, p.entryError, p.roomError]);
  function changeCode() {
    if (!p.invited) p.setDraftRoom("");
    setEditing(true);
  }
  return (
    <form
      id="join-form"
      className="join-card"
      aria-labelledby="join-form-title"
      onSubmit={(event) => {
        event.preventDefault();
        if (!online || (codeOpen && !p.draftRoom.trim())) return;
        const button = (event.nativeEvent as SubmitEvent).submitter;
        const chosen =
          (button instanceof HTMLButtonElement && button.value) || p.draftMode;
        preloadRoom(chosen);
        p.doJoin(chosen);
      }}
    >
      <JoinHeading {...p} />
      <label htmlFor="player-name">Your name</label>
      <div className="join-input-row">
        <AvatarFace value={p.avatar} />
        <input
          id="player-name"
          name="name"
          autoComplete="nickname"
          maxLength={24}
          pattern=".*\S.*"
          title="Enter a name with at least one non-space character."
          value={p.draftName}
          onChange={(e) => p.setDraftName(e.target.value)}
          placeholder="Your nickname…"
          enterKeyHint="go"
          aria-describedby="entry-feedback"
          aria-invalid={!!p.entryError}
          required
        />
        <button
          type="button"
          aria-label="Random name"
          title="Let fate name you"
          onClick={() => p.setDraftName(randomName())}
        >
          <svg
            viewBox="0 0 24 24"
            width="23"
            height="23"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M3 7L18 3 22 18 7 22Z M8 10v.5m4.5 2v.5m4 1.7v.5" />
          </svg>
        </button>
      </div>
      <p
        id="entry-feedback"
        className="entry-feedback"
        hidden={!p.entryError}
        role={p.entryError ? "alert" : undefined}
      >
        {p.entryError ||
          (!p.draftName.trim()
            ? "Add your name to enter. Full legal identity unnecessary."
            : "Your name is shared with this room.")}
      </p>

      {codeOpen && (
        <div className="join-options">
          <label htmlFor="room-code">Room code</label>
          <div className="join-input-row">
            <input
              id="room-code"
              name="room"
              aria-invalid={Boolean(p.roomError)}
              aria-describedby="room-code-note"
              value={p.draftRoom}
              maxLength={32}
              required
              onChange={(e) => p.setDraftRoom(e.target.value)}
              placeholder="Enter a friend’s code"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
            <button
              type="button"
              aria-label="New room code"
              title="Generate a new room code"
              onClick={p.regenerateRoom}
            >
              <Icon name="restart" />
            </button>
          </div>
          <p
            className="join-options-note"
            id="room-code-note"
            role={p.roomError ? "alert" : undefined}
          >
            {p.roomError || "Codes are case-sensitive. The host sets the game."}
          </p>
        </div>
      )}
      {direct ? (
        <button
          className="join-submit"
          type="submit"
          disabled={!canPlay || !p.draftRoom.trim()}
          aria-describedby={!online ? "join-offline" : undefined}
          onFocus={() => {
            if (online) preloadRoom(p.draftMode);
          }}
          onPointerEnter={() => {
            if (online) preloadRoom(p.draftMode);
          }}
        >
          Join the room <Icon name="right" />
        </button>
      ) : (
        <PlayOptions
          canPlay={canPlay}
          vision={status.vision}
          mode={p.draftMode}
          online={online}
          onPick={p.setDraftMode}
        />
      )}
      {!online && (
        <p className="join-mode-note" id="join-offline" role="status">
          You’re offline. Reconnect to enter a room.
        </p>
      )}
      <div className="join-tools">
        {codeOpen ? (
          <button
            type="button"
            className="start-fresh"
            onClick={() => {
              setEditing(false);
              p.selectRoom();
            }}
          >
            <Icon name="left" />
            Back to new game
          </button>
        ) : (
          <button type="button" className="start-fresh" onClick={changeCode}>
            <Icon name="tag" />
            {p.invited ? "Change code" : "Join with code"}
          </button>
        )}
        <AvatarPicker value={p.avatar} onChange={p.setAvatar} />
      </div>
      {!direct && (
        <>
          <p className="join-mode-note">
            {game.value === "relay"
              ? "For 3–8 friends. Everyone plays at once."
              : game.value === "ai-drawer"
                ? "Curated doodles, drawn stroke by stroke. You guess."
                : game.blurb}
          </p>
          {online && game.vision && (
            <VisionFeedback status={status} onMode={p.setDraftMode} />
          )}
        </>
      )}
      {p.invited && !codeOpen && (
        <button
          className="start-fresh"
          type="button"
          onClick={() => p.selectRoom()}
        >
          Start a new room instead ↗
        </button>
      )}
      {p.stats.games > 0 && (
        <p className="join-stats">
          {p.stats.games} scored games · {p.stats.wins} wins · best streak{" "}
          {p.stats.bestStreak}
        </p>
      )}
      <p className="join-small-print">
        {!p.invited && "No account needed. "}Your name and drawings are shared
        with the room. AI guessing may send drawings to a vision provider. By
        playing, you agree to the Terms below.
      </p>
    </form>
  );
}
