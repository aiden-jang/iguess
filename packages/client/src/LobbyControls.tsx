import type { LobbyReadyProps, RoomBannerProps } from "./roomBanner.types";
import { VisionNotice } from "./VisionNotice";
import { gameLengthLabel, lobbyStatus } from "./labels";
import { HostSettings } from "./HostSettings";
import { Icon } from "./Icon";
import { isAI } from "./roomView";

export function LobbyControls(p: RoomBannerProps) {
  const needsFriend = p.soloWaiting && !p.isAIMode;
  const teamBattle = p.effectiveMode === "team-battle";
  const curated = p.effectiveMode === "ai-drawer";
  const hasAI = p.players.some((player) => isAI(player.id));
  return (
    <>
      <div className="lobby-welcome">
        <h1 tabIndex={-1}>Warm up. Or don’t.</h1>
        <p className="lobby-status" role="status">
          {p.youAreWatching || needsFriend ? (
            lobbyStatus({
              youAreWatching: p.youAreWatching,
              soloWaiting: p.soloWaiting,
              isAIMode: p.isAIMode,
              readyCount: p.readyCount,
              humanCount: p.humans.length,
              watchingCount: p.watching.length,
            })
          ) : curated && p.humans.length === 1 ? (
            "The AI draws. You guess."
          ) : (
            <>
              {p.readyCount} of {p.humans.length}{" "}
              {p.humans.length === 1 ? "human" : "humans"} ready.
              {hasAI && " The AI is always ready."}
              {p.watching.length > 0 && ` · ${p.watching.length} watching`}
            </>
          )}
        </p>
        <p className="lobby-rules sr-only">
          {p.settings.turnSeconds}s turns ·{" "}
          {gameLengthLabel(p.settings, teamBattle)} ·{" "}
          {curated
            ? "Curated doodles"
            : p.settings.packs.length
              ? `${p.settings.packs.length} word packs`
              : "All word packs"}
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
            ? "Invite friends, or play solo with the AI."
            : "Invite friends. Start when you’re ready."
          : "Ready tells the host you’re here. The host starts the game."}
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
