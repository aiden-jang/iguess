import type { LobbyReadyProps, RoomBannerProps } from "./roomBanner.types";
import { VisionNotice } from "./VisionNotice";
import { gameLengthLabel } from "./labels";
import { HostSettings } from "./HostSettings";
import { Icon } from "./Icon";
import { isAI } from "./roomView";
import { currentPreset, wordSummary } from "./lobbyPresets";

function roomStatus(p: RoomBannerProps) {
  if (!p.connected)
    return p.youId ? "Reconnecting to the room…" : "Joining the room…";
  if (p.youAreWatching) return "Watching until a seat opens.";
  const away = p.players.filter(
    (player) =>
      !isAI(player.id) && !player.spectator && player.connected === false,
  ).length;
  if (p.soloWaiting && !p.isAIMode)
    return away
      ? "Waiting for a player to reconnect."
      : "Invite one more player to start.";
  if (!away && p.soloWaiting && p.watching.length === 0)
    return p.effectiveMode === "ai-drawer"
      ? "The AI draws. You guess."
      : "Play solo or invite friends.";
  return [
    p.readyCount + " of " + p.humans.length + " ready",
    away && away + " reconnecting",
    p.watching.length && p.watching.length + " watching",
  ]
    .filter(Boolean)
    .join(" · ");
}

export function LobbyControls(p: RoomBannerProps) {
  const needsFriend = p.soloWaiting && !p.isAIMode;
  const host = p.players.find((player) => player.isHost);
  const { settings, effectiveMode } = p;
  return (
    <>
      <div className="lobby-welcome">
        <h1 tabIndex={-1}>
          {p.youAreHost ? (
            "You’re hosting"
          ) : host ? (
            <>
              Host · <bdi>{host.name}</bdi>
            </>
          ) : (
            "Game lobby"
          )}
        </h1>
        <p className="lobby-status" role="status">
          {roomStatus(p)}
        </p>
        <p className="lobby-rules">
          <strong>{currentPreset(settings, effectiveMode)}</strong>
          {" · "}
          {settings.turnSeconds}s ·{" "}
          {gameLengthLabel(settings, effectiveMode === "team-battle")}
          <span> · {wordSummary(settings, effectiveMode)}</span>
        </p>
      </div>
      <div className="lobby-actions">
        <HostSettings
          settings={p.settings}
          youAreHost={p.youAreHost}
          connected={p.connected}
          mode={p.effectiveMode}
          onChange={p.updateSettings}
        />
        <button
          type="button"
          className="lobby-start"
          onClick={p.startGame}
          disabled={!p.youAreHost || !p.connected || needsFriend}
          title={
            !p.connected
              ? "Reconnect to start"
              : !p.youAreHost
                ? "Only the host can start"
                : needsFriend
                  ? "Classic needs another player"
                  : undefined
          }
        >
          {p.youAreHost ? (
            <>
              Start game
              <Icon name="arrow" />
            </>
          ) : (
            "Waiting for the host"
          )}
        </button>
      </div>
      <VisionNotice mode={p.effectiveMode} />
    </>
  );
}

export function LobbyReady(p: LobbyReadyProps) {
  return (
    <div className="lobby-bottom">
      <span role="status" data-ready={p.youAreReady}>
        {p.youAreReady ? "You’re ready." : "Not ready yet."}
      </span>
      <p>
        {p.youAreHost
          ? p.isAIMode
            ? "You can start even if nobody marks ready."
            : "Start with two or more players. Ready is optional."
          : "Mark yourself ready to let the host know. They start the game."}
      </p>
      <button
        type="button"
        disabled={!p.connected}
        onClick={() => p.setReady(!p.youAreReady)}
      >
        {p.youAreReady ? "I’m not ready" : "I’m ready"}
      </button>
    </div>
  );
}
