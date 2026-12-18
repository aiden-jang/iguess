import type { GamePhase, PlayerInfo, PublicGameState } from "@iguess/shared";

/** The server seats the AI as a virtual player, and its ids carry this prefix. */
export const isAI = (id?: string | null): boolean =>
  !!id && id.startsWith("ai-");

export function playerName(players: PlayerInfo[], id: string) {
  return players.find((p) => p.id === id)?.name ?? "Someone";
}

interface RoomView {
  phase: GamePhase | "lobby";
  isDrawer: boolean;
  youAreHost: boolean;
  humans: PlayerInfo[];
  watching: PlayerInfo[];
  youAreWatching: boolean;
  readyCount: number;
  youAreReady: boolean;
  canDraw: boolean;
  drawingNow: boolean;
  inGame: boolean;
  ranked: PlayerInfo[];
  resultRanked: PlayerInfo[];
  hasAI: boolean;
  aiGuessedRight: boolean;
  soloWaiting: boolean;
}

export function roomView(
  game: PublicGameState | null,
  players: PlayerInfo[],
  you: PlayerInfo | null,
): RoomView {
  const phase = game?.phase ?? "lobby";
  const isDrawer = !!game && game.drawerId === you?.id;
  const humans = players.filter(
    (p) => !isAI(p.id) && !p.spectator && p.connected !== false,
  );
  const watching = players.filter((p) => p.spectator);
  const youAreWatching = watching.some((p) => p.id === you?.id);
  const hasAI = players.some((p) => isAI(p.id));
  const byScore = (a: PlayerInfo, b: PlayerInfo) =>
    (game?.scores[b.id] ?? 0) - (game?.scores[a.id] ?? 0);
  const ranked = [...players].sort(byScore);
  // Results use the final roster, even after someone leaves or a spectator joins.
  const resultRanked =
    game?.resultPlayers
      ?.map((player) => {
        const live = players.find((p) => p.id === player.id);
        return {
          ...player,
          avatar: player.avatar ?? live?.avatar,
          connected: !!live && live.connected !== false,
        };
      })
      .sort(byScore) ?? ranked;
  return {
    phase,
    isDrawer,
    youAreHost: players.some((p) => p.id === you?.id && p.isHost),
    humans,
    watching,
    youAreWatching,
    readyCount: humans.filter((p) => p.ready).length,
    youAreReady: humans.some((p) => p.id === you?.id && p.ready),
    canDraw:
      (phase === "playing" && isDrawer) ||
      ((phase === "lobby" || phase === "ended") && !youAreWatching),
    // Lobby scribbling does not suppress chat; only the active drawer must stay silent.
    drawingNow: phase === "playing" && isDrawer,
    inGame: phase === "playing" || phase === "intermission",
    ranked,
    resultRanked,
    hasAI,
    aiGuessedRight: hasAI && (game?.guessedIds ?? []).some((id) => isAI(id)),
    soloWaiting: !hasAI && humans.length <= 1,
  };
}
