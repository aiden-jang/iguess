import { ReactionSticker } from "./ReactionSticker";
import { useEffect, useRef, useState } from "react";
import type { DrawOp, Point } from "@iguess/shared";
import { ClubFace } from "./ClubFace";
import { DrawingCanvas } from "./DrawingCanvas";
import { Dots } from "./Dots";
import { RetryArrow } from "./RoomFeedbackArt";
import type { Brush } from "./useBrush";
import type { useBoardActions } from "./useBoardActions";
import "./drawing-board.css";

/** The live drawing surface of the socket, which is all the board needs from it. */
interface BoardSocket {
  subscribeDraw: (fn: (op: DrawOp | { kind: "reset" }) => void) => () => void;
  socketBacklog: () => number;
  sendCursor: (point: Point | null) => void;
  peerCursor: Point | null;
  reactions: { id: number; emoji: string; at: number }[];
}

interface GameBoardProps {
  scoreNote: string | null;
  board: ReturnType<typeof useBoardActions>;
  socket: BoardSocket;
  brush: Brush;
  canDraw: boolean;
  onCanvas: (el: HTMLCanvasElement | null) => void;
  /** Why the board is dead, or null when it is not. */
  hint: string | null;
  reconnecting: boolean;
  /** Trailing dots on the hint, for a wait that is going to end on its own. */
  waiting: boolean;
  phase: string;
  choosing: boolean;
}

export function GameBoard({
  scoreNote,
  board,
  socket,
  brush,
  canDraw,
  onCanvas,
  hint,
  reconnecting,
  waiting,
  phase,
  choosing,
}: GameBoardProps) {
  const [scribbled, setScribbled] = useState(false);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (
      canDraw &&
      phase === "playing" &&
      !document.activeElement?.matches("input, textarea")
    )
      canvas.current?.focus({ preventScroll: true });
  }, [canDraw, phase]);
  return (
    <div className="canvas-wrap" data-editable={canDraw}>
      <DrawingCanvas
        flushRef={board.flushRef}
        sendDraw={board.ink}
        subscribeDraw={socket.subscribeDraw}
        color={brush.color}
        width={brush.width}
        erasing={brush.erasing}
        filling={brush.filling}
        socketBacklog={socket.socketBacklog}
        onCursor={socket.sendCursor}
        peerCursor={socket.peerCursor}
        canDraw={canDraw && !board.pending}
        optimistic={phase === "playing"}
        onInkChange={phase === "lobby" ? setScribbled : undefined}
        onCanvas={(element) => {
          canvas.current = element;
          onCanvas(element);
        }}
      />
      {scoreNote && (
        <span className="score-note" role="status">
          {scoreNote}
        </span>
      )}
      {choosing && !hint && (
        <div className="choice-placeholder">
          <ClubFace />
          <span>Your canvas is warming up.</span>
        </div>
      )}
      {!hint && phase === "lobby" && (
        <span className="board-label" aria-hidden>
          Your warm-up canvas
        </span>
      )}
      {socket.reactions.map((r) => (
        <span
          key={r.id}
          aria-hidden
          className="reaction-float"
          style={{ left: `${8 + r.at * 84}%` }}
        >
          <ReactionSticker emoji={r.emoji} />
        </span>
      ))}
      {phase === "lobby" && canDraw && !scribbled && (
        <div className="board-watermark">
          <ClubFace />
          <span>
            A blank canvas.
            <br />
            Very on brand.
          </span>
          <small>Draw here while the room gets ready.</small>
        </div>
      )}
      {hint && (
        <div
          className="canvas-hint"
          role="status"
          data-reconnecting={reconnecting}
        >
          {reconnecting && <RetryArrow />}
          {hint}
          {waiting && <Dots />}
        </div>
      )}
    </div>
  );
}
