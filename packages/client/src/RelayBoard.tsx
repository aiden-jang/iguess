import { useCallback, useRef, useState, type ReactNode } from "react";
import type { DrawOp } from "@iguess/shared";
import { RELAY_BOARD_WIDTH } from "@iguess/shared/strokePath";
import { Icon } from "./Icon";
import { DrawingCanvas } from "./DrawingCanvas";
import { DrawToolbar } from "./DrawToolbar";
import { useBoardActions } from "./useBoardActions";
import { useBrush } from "./useBrush";
import { DEFAULT_INK } from "./brushStyle";
import { saveCanvasPng } from "./canvasExport";
import "./drawing-board.css";

const noop = () => {};
export function RelayBoard({
  ops,
  label,
  editing,
}: {
  ops: DrawOp[];
  label?: string;
  editing?: {
    room: string;
    connected: boolean;
    pending: boolean;
    progress: ReactNode;
    canRedo?: boolean;
    send: (op: DrawOp) => boolean | void;
    pass: () => void;
    backlog: () => number;
  };
}) {
  const brush = useBrush(DEFAULT_INK);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [ink, setInk] = useState(false);
  const subscribe = useCallback(
    (listener: (op: DrawOp | { kind: "reset" }) => void) => {
      listener({ kind: "reset" });
      for (const op of ops) listener(op);
      return noop;
    },
    [ops],
  );
  const canDraw = editing?.connected ?? false;
  const actions = useBoardActions(
    canDraw,
    editing?.send ?? noop,
    ops,
    !!editing?.canRedo,
  );
  const save = () =>
    canvas.current && saveCanvasPng(canvas.current, editing!.room);
  const board = (
    <div className="relay-board" data-editable={canDraw}>
      <DrawingCanvas
        label={label}
        sendDraw={actions.ink}
        flushRef={actions.flushRef}
        subscribeDraw={subscribe}
        boardWidth={RELAY_BOARD_WIDTH}
        onInkChange={editing ? setInk : undefined}
        color={brush.color}
        width={brush.width}
        erasing={brush.erasing}
        filling={brush.filling}
        canDraw={canDraw && !actions.pending}
        onCanvas={(element) => (canvas.current = element)}
        socketBacklog={editing?.backlog}
      />
      {editing && (
        <span className="board-label" aria-hidden>
          Draw the prompt
        </span>
      )}
    </div>
  );
  if (!editing) return board;
  return (
    <div className="relay-workspace" data-expanded={actions.toolbar.focusMode}>
      <div className="relay-drawing-tools">
        {board}
        {canDraw && (
          <DrawToolbar
            brush={brush}
            canDraw
            {...actions.toolbar}
            onSave={save}
          />
        )}
      </div>
      <aside className="relay-board-actions">
        {editing.progress}
        <button
          type="button"
          className="relay-primary"
          disabled={!canDraw || !ink || actions.pending}
          onClick={() => {
            if (actions.flush()) editing.pass();
          }}
        >
          {editing.pending ? "Passing…" : "Pass drawing"}
          <Icon name="arrow" />
        </button>
      </aside>
    </div>
  );
}
