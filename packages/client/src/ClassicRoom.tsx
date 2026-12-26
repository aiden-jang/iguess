import { useRoomConnection } from "./useRoomConnection";
import { useRoomSharing } from "./useRoomSharing";
import { useRoundGallery } from "./useRoundGallery";
import { useGameFeedback } from "./useGameFeedback";
import { RoomBanner } from "./RoomBanner";
import { useEffect, useMemo, useRef } from "react";
import type { RoomScreenProps } from "./Room";
import { isAI, playerName, roomView } from "./roomView";
import { useWakeLock } from "./useWakeLock";
import { useAppBadge } from "./useAppBadge";
import { awardsFor } from "@iguess/shared/awards";
import { RoomHeader } from "./RoomHeader";
import { Scoreboard } from "./Scoreboard";
import { LobbyReady } from "./LobbyControls";
import { LobbyRoster } from "./LobbyRoster";
import { ChatPanel } from "./ChatPanel";
import { useToast } from "./useToast";
import { useMuted } from "./useMuted";
import { saveCanvasPng } from "./canvasExport";
import { DEFAULT_INK } from "./brushStyle";
import { useBrush } from "./useBrush";
import { DrawToolbar } from "./DrawToolbar";
import { useBoardActions } from "./useBoardActions";
import { EndScreen } from "./EndScreen";
import { boardHint } from "./labels";
import { GameBoard } from "./GameBoard";
import { MODES } from "./gameModes";
import { Confetti } from "./Confetti";
export function ClassicRoom({
  room,
  onLeave,
  socket,
  requestedMode,
}: RoomScreenProps & { requestedMode: string }) {
  const { you, players, game, settings, setReady } = socket;
  const { online, connected, everConnected, reconnecting } = useRoomConnection(
    socket.connected,
  );
  const effectiveMode = socket.serverMode ?? requestedMode;
  const isAIMode = effectiveMode !== "classic";
  const brush = useBrush(DEFAULT_INK);
  const { toast, showToast, hideToast } = useToast();
  const { muted, toggleMuted } = useMuted();
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);

  const {
    phase,
    isDrawer,
    youAreHost,
    humans,
    watching,
    youAreWatching,
    readyCount,
    youAreReady,
    canDraw,
    drawingNow,
    inGame,
    ranked,
    resultRanked,
    hasAI,
    aiGuessedRight,
    soloWaiting,
  } = roomView(game, players, you);
  const canUseCanvas = connected && canDraw;
  const board = useBoardActions(
    canUseCanvas,
    socket.sendDraw,
    socket.history,
    socket.history.canRedo,
  );
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!you || (phase === "playing" && isDrawer)) return;
    const heading = main.current?.querySelector<HTMLElement>("h1");
    (heading?.offsetParent ? heading : main.current)?.focus({
      preventScroll: true,
    });
  }, [!!you, phase, isDrawer]);
  const { gallery, blankRounds, ready: galleryReady } = useRoundGallery(socket);
  const resultPlayers = game?.resultPlayers ?? players;
  const canGuess = phase === "playing" && !youAreWatching && !isDrawer;
  const guessed = !!you && !!game?.guessedIds.includes(you.id);
  const { burstKey, winConfetti, scoreNote } = useGameFeedback({
    canDraw: canUseCanvas,
    game,
    phase,
    mode: effectiveMode,
    ranked: resultRanked,
    you,
    muted,
    showToast,
  });
  useWakeLock(connected && (inGame || phase === "choosing"));
  useAppBadge(
    connected && isDrawer && (phase === "playing" || phase === "choosing")
      ? 1
      : 0,
  );
  const hint = boardHint({
    canDraw,
    youAreWatching,
    phase,
    isDrawer,
    drawerName: playerName(players, game?.drawerId ?? ""),
    drawerIsAI: isAI(game?.drawerId),
  });

  const wordLetters = isDrawer
    ? (socket.myWord ?? "").split("")
    : game?.hint
      ? game.hint.split("").map((ch) => (ch === "_" ? "" : ch))
      : Array.from({ length: game?.wordLength ?? 0 }, () => "");

  const modeMeta = MODES.find((m) => m.value === effectiveMode);
  const awards = useMemo(
    () =>
      galleryReady && socket.galleryStatus === "complete"
        ? awardsFor(gallery, resultPlayers)
        : [],
    [galleryReady, socket.galleryStatus, gallery, resultPlayers],
  );
  const sharing = useRoomSharing({
    room,
    ended: phase === "ended",
    effectiveMode,
    modeLabel: modeMeta?.label ?? effectiveMode,
    standings: {
      ranked: resultRanked,
      scores: game?.scores ?? {},
      youId: you?.id ?? null,
      teamScore: game?.teamScore,
    },
    gallery,
    awards,
    players: resultPlayers,
    showToast,
  });

  return (
    <div
      className="app-layout"
      data-phase={phase}
      data-drawing={drawingNow}
      data-expanded={board.toolbar.focusMode}
    >
      <Confetti go={phase === "ended" && winConfetti > 0} count={winConfetti} />
      {burstKey > 0 && <Confetti key={burstKey} go count={10} />}
      <RoomHeader
        room={room}
        players={players}
        points={game ? (game.scores[you?.id ?? ""] ?? 0) : undefined}
        modeLabel={modeMeta?.label ?? effectiveMode}
        connected={connected}
        everConnected={everConnected}
        online={online}
        inviteResult={sharing.inviteResult}
        inviteUrl={sharing.inviteUrl}
        onInvite={sharing.handleInvite}
        muted={muted}
        onToggleMute={toggleMuted}
        onLeave={onLeave}
      >
        <Scoreboard
          livePlayers={phase === "ended" ? players : undefined}
          ranked={phase === "ended" ? resultRanked : ranked}
          game={game}
          youId={you?.id ?? null}
          youAreHost={youAreHost}
          onKick={socket.kick}
        />
      </RoomHeader>

      <main
        ref={main}
        id="room-main"
        tabIndex={-1}
        aria-label={phase === "ended" ? "Game results" : "Drawing board"}
        className="pane-canvas"
      >
        <RoomBanner
          {...{
            phase,
            turnEnd: socket.turnEnd,
            connected,
            youAreWatching,
            soloWaiting,
            isAIMode,
            effectiveMode,
            readyCount,
            humans,
            watching,
            settings,
            youAreHost,
            updateSettings: socket.updateSettings,
            startGame: socket.startGame,
            copyResults: sharing.copyResults,
            resultsCopied: sharing.resultsCopied,
            resultsFallback: sharing.resultsFallback,
            resultSummary: sharing.resultSummary,
            game,
            isDrawer,
            wordChoices: socket.wordChoices,
            chooseWord: socket.chooseWord,
            skipWord: socket.skipWord,
            players,
            wordLetters,
            resultRanked,
            awards,
            youAreReady,
            setReady,
            youId: you?.id,
          }}
        />

        <DrawToolbar
          guessing={connected && canGuess && !guessed}
          brush={brush}
          canDraw={canUseCanvas}
          {...board.toolbar}
          onSave={() =>
            canvasElRef.current && saveCanvasPng(canvasElRef.current, room)
          }
        />

        <GameBoard
          scoreNote={inGame && connected ? scoreNote : null}
          socket={socket}
          board={board}
          choosing={phase === "choosing" && isDrawer}
          brush={brush}
          canDraw={canUseCanvas}
          onCanvas={(el) => (canvasElRef.current = el)}
          hint={
            connected
              ? (youAreWatching && hint) || null
              : reconnecting
                ? "Reconnecting…"
                : "Connecting…"
          }
          reconnecting={reconnecting}
          waiting={connected && inGame}
          phase={phase}
        />

        {phase === "lobby" && !youAreWatching && (
          <LobbyReady
            {...{ connected, youAreReady, setReady, youAreHost, isAIMode }}
          />
        )}
        {phase === "ended" && (
          <EndScreen
            gallery={gallery}
            blankRounds={blankRounds}
            players={resultPlayers}
            status={galleryReady ? socket.galleryStatus : "loading"}
            prepare={sharing.prepareEvidence}
          />
        )}
      </main>

      <ChatPanel
        players={players}
        aiTake={
          connected && hasAI && inGame && !isAI(game?.drawerId)
            ? {
                won: aiGuessedRight,
                finished: phase === "intermission",
                subscribeDraw: socket.subscribeDraw,
                canvas: canvasElRef,
              }
            : null
        }
        ended={phase === "ended"}
        guessed={guessed}
        notice={toast}
        onDismissNotice={hideToast}
        reconnecting={reconnecting}
        online={online}
        room={room}
        lobbyRoster={
          phase === "lobby" && <LobbyRoster players={players} youId={you?.id} />
        }
        connected={connected}
        log={socket.log}
        drawingNow={drawingNow}
        inGame={phase === "playing"}
        canGuess={canGuess}
        guessTurn={game?.turnId ?? String(game?.turnEndsAt ?? "")}
        onReact={socket.react}
        onSend={socket.sendChat}
        chatAck={socket.chatAck}
        onSendFailed={() =>
          showToast("Not sent. Reconnecting—your message is still here.")
        }
      />
    </div>
  );
}
