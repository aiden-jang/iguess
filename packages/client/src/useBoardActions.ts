import { useEffect, useRef, useState } from "react";
import type { DrawOp } from "@iguess/shared";
import "./expanded-board.css";

export function useBoardActions(
  enabled: boolean,
  send: (op: DrawOp) => boolean | void,
  history: object,
  canRedo: boolean,
) {
  const flushRef = useRef<(() => boolean) | null>(null);
  const [waiting, setWaiting] = useState<object>();
  const [branched, setBranched] = useState<object>();
  const [expanded, setExpanded] = useState(false);
  const pending = waiting === history;
  const focusMode = expanded && enabled;
  useEffect(() => {
    if (!enabled) {
      setExpanded(false);
      setWaiting(undefined);
    }
  }, [enabled]);
  useEffect(() => {
    if (!focusMode) return;
    const escape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.querySelector("dialog[open], .draw-toolbar details[open]")
      )
        setExpanded(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [focusMode]);

  // Queue the tail of the current stroke before a history action or a Relay pass.
  // Don't let a late authoritative replacement paint over the next local stroke.
  const flush = () => enabled && !pending && flushRef.current?.() !== false;
  const edit = (kind: "undo" | "redo" | "clear") => {
    if (flush() && send({ kind }) !== false) setWaiting(history);
  };
  const ink = (op: DrawOp) => {
    if (canRedo && (op.kind === "start" || op.kind === "fill"))
      setBranched(history);
    return send(op);
  };
  return {
    flushRef,
    flush,
    ink,
    pending,
    toolbar: {
      focusMode,
      onToggleFocus: () => setExpanded((value) => !value),
      canRedo: canRedo && !pending && branched !== history,
      onUndo: () => edit("undo"),
      onRedo: () => edit("redo"),
      onClear: () => edit("clear"),
    },
  };
}
