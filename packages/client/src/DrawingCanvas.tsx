import { useCanvasPointer } from "./useCanvasPointer";
import { useLayoutEffect, useRef, useImperativeHandle } from "react";
import type { RefObject, CSSProperties } from "react";
import type { DrawOp, Point } from "@iguess/shared";
import { dropStroke } from "@iguess/shared/strokeLog";
import { BOARD_WIDTH, BOARD_HEIGHT } from "@iguess/shared/strokePath";
import { hasVisibleInk } from "./canvasExport";
import type { SendInk } from "./inkStroke";
import { canvasStyle, peerCursorStyle } from "./brushStyle";
import { paintOp, newStrokeStates } from "./paint";

interface Props {
  sendDraw: SendInk;
  flushRef?: RefObject<(() => boolean) | null>;
  subscribeDraw: (fn: (op: DrawOp | { kind: "reset" }) => void) => () => void;
  color: string;
  width: number;
  erasing: boolean;
  filling: boolean;
  onCursor?: (p: Point | null) => void;
  peerCursor?: Point | null;
  boardWidth?: number;
  optimistic?: boolean;
  onInkChange?: (hasInk: boolean) => void;
  socketBacklog?: () => number;
  label?: string;
  canDraw: boolean;
  onCanvas?: (el: HTMLCanvasElement | null) => void;
}

export function DrawingCanvas({
  sendDraw,
  flushRef,
  subscribeDraw,
  color,
  width,
  erasing,
  filling,
  onCursor,
  peerCursor,
  boardWidth = BOARD_WIDTH,
  optimistic = true,
  onInkChange,
  socketBacklog,
  label,
  canDraw,
  onCanvas,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const strokes = useRef(newStrokeStates());
  const inkFrame = useRef(0);
  const inkListener = useRef(onInkChange);
  inkListener.current = onInkChange;
  const opLog = useRef<DrawOp[]>([]);

  function render(op: DrawOp | { kind: "reset" }) {
    const ctx = ctxRef.current;
    if (!ctx) return;
    paintOp(ctx, op, strokes.current, boardWidth, BOARD_HEIGHT);
  }

  function restore() {
    render({ kind: "reset" });
    for (const op of opLog.current) render(op);
  }
  function applyOp(op: DrawOp | { kind: "reset" }) {
    if (op.kind === "redo") return;
    if (op.kind === "reset" || op.kind === "clear") {
      pointer.cancel();
      opLog.current = [];
    } else if (op.kind === "undo") {
      if (!op.strokeId) return;
      pointer.cancel(op.strokeId);
      opLog.current = dropStroke(opLog.current, op.strokeId);
      restore();
    } else {
      opLog.current.push(op);
    }
    if (op.kind !== "undo") render(op);
    if (
      inkListener.current &&
      !inkFrame.current &&
      op.kind !== "start" &&
      op.kind !== "move"
    )
      inkFrame.current = requestAnimationFrame(() => {
        inkFrame.current = 0;
        if (ctxRef.current)
          inkListener.current?.(
            hasVisibleInk(ctxRef.current, boardWidth, BOARD_HEIGHT),
          );
      });
  }

  const pointer = useCanvasPointer({
    canvas: canvasRef,
    canDraw,
    brush: { color, width, erasing, filling },
    preview: optimistic ? render : undefined,
    restore: optimistic ? restore : undefined,
    send(op) {
      if (sendDraw(op) === false) {
        if (optimistic && "strokeId" in op && op.strokeId)
          applyOp({ kind: "undo", strokeId: op.strokeId });
        return false;
      }
      if (optimistic) {
        // Samples were already painted. Keep only the transmitted batches for replay.
        if (op.kind === "move") opLog.current.push(op);
        else applyOp(op);
      }
      return true;
    },
    cursor: onCursor,
    backlog: socketBacklog,
  });
  useImperativeHandle(flushRef, () => pointer.finish);

  useLayoutEffect(() => {
    const canvas = canvasRef.current!;
    ctxRef.current = canvas.getContext("2d", { willReadFrequently: true });
    onCanvas?.(canvas);
    const unsub = subscribeDraw(applyOp);
    return () => {
      pointer.cancel();
      unsub();
      cancelAnimationFrame(inkFrame.current);
      inkFrame.current = 0;
      onCanvas?.(null);
    };
  }, [subscribeDraw, boardWidth]);

  return (
    <div
      className="drawing-surface"
      style={{ "--board-ratio": boardWidth / BOARD_HEIGHT } as CSSProperties}
    >
      {peerCursor && !canDraw && (
        <span aria-hidden style={peerCursorStyle(peerCursor)} />
      )}
      <canvas
        role="img"
        aria-label={
          label ??
          (canDraw
            ? "Drawing canvas. Use the drawing tools to sketch."
            : "Live drawing to guess")
        }
        ref={canvasRef}
        width={boardWidth}
        height={BOARD_HEIGHT}
        {...pointer.handlers}
        tabIndex={canDraw ? 0 : -1}
        style={canvasStyle(canDraw, width, color, erasing)}
      />
    </div>
  );
}
