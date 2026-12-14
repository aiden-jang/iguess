import { ReactionSticker } from "./ReactionSticker";
import { useEffect, useRef, useState } from "react";
import type { DrawOp, Point } from "@iguess/shared";
import { ClubFace } from "./ClubFace";
import { DrawingCanvas } from "./DrawingCanvas";
import { Dots } from "./Dots";
import { RetryArrow } from "./RoomFeedbackArt";
import type { Brush } from "./useBrush";
import { AvatarFace } from "./AvatarFace";
import "./drawing-board.css";

/** The live drawing surface of the socket, which is all the board needs from it. */
interface BoardSocket {
  sendDraw: (op: DrawOp) => void;
  subscribeDraw: (fn: (op: DrawOp | { kind: "reset" }) => void) => () => void;
  socketBacklog: () => number;
  sendCursor: (point: Point | null) => void;
  peerCursor: Point | null;
  reactions: { id: number; emoji: string; at: number }[];
}

/** What the bot has to say about the drawing, or null when it is not in this round. */
interface AiTake {
  won: boolean;
  guess: string | null;
}

interface GameBoardProps {
  socket: BoardSocket;
  brush: Brush;
  canDraw: boolean;
  onCanvas: (el: HTMLCanvasElement | null) => void;
  /** Why the board is dead, or null when it is not. */
  hint: string | null;
  reconnecting: boolean;
  /** Trailing dots on the hint, for a wait that is going to end on its own. */
  waiting: boolean;
  aiTake: AiTake | null;
  phase: string;
  choosing: boolean;
}

export function GameBoard({
  socket,
  brush,
  canDraw,
  onCanvas,
  hint,
  reconnecting,
  waiting,
  aiTake,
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
        sendDraw={socket.sendDraw}
        subscribeDraw={socket.subscribeDraw}
        color={brush.color}
        width={brush.width}
        erasing={brush.erasing}
        filling={brush.filling}
        socketBacklog={socket.socketBacklog}
        onCursor={socket.sendCursor}
        peerCursor={socket.peerCursor}
        canDraw={canDraw}
        optimistic={phase === "playing"}
        onInkChange={phase === "lobby" ? setScribbled : undefined}
        onCanvas={(element) => {
          canvas.current = element;
          onCanvas(element);
        }}
      />
      {choosing && !hint && (
        <div className="choice-placeholder">
          <ClubFace />
          <span>Your canvas is warming up.</span>
        </div>
      )}
      {!hint && (phase === "lobby" || phase === "playing") && (
        <span className="board-label" aria-hidden>
          {phase === "lobby"
            ? "Your warm-up canvas"
            : canDraw
              ? "Your canvas"
              : "Live drawing"}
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
      {aiTake && (
        <div className="canvas-comment">
          <AvatarFace value="👽" />
          <span>
            {aiTake.won ? (
              "The AI got it. Naturally."
            ) : aiTake.guess ? (
              <>The AI thinks it’s {aiTake.guess.replace(/[.?!]+$/, "")}.</>
            ) : (
              <>
                The AI is thinking
                <Dots />
              </>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
