import { useEffect } from "react";
import type { Brush } from "./useBrush";

export function useDrawingShortcuts(
  brush: Brush,
  canDraw: boolean,
  onUndo: () => void,
  onRedo: (() => void) | undefined,
) {
  useEffect(() => {
    if (!canDraw) return;
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        !(target instanceof HTMLElement) ||
        event.altKey ||
        event.defaultPrevented ||
        event.isComposing
      )
        return;
      if (target.matches("input, textarea, select") || target.isContentEditable)
        return;
      if (
        !target.closest(".draw-toolbar, .canvas-wrap, .relay-board") ||
        document.querySelector("dialog[open]")
      )
        return;
      const key = event.key.toLowerCase();
      if (event.ctrlKey || event.metaKey) {
        if (key === "z") {
          event.preventDefault();
          if (event.shiftKey) onRedo?.();
          else onUndo();
        } else if (event.ctrlKey && !event.shiftKey && key === "y") {
          event.preventDefault();
          onRedo?.();
        }
      } else {
        if (key === "b") brush.selectPen();
        else if (key === "e") brush.toggleErasing();
        else if (key === "f") brush.toggleFilling();
        else return;
        event.preventDefault();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [brush, canDraw, onUndo, onRedo]);
}
