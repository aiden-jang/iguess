import { useEffect, useState } from "react";
import { widthDot } from "./brushStyle";
import type { Brush } from "./useBrush";
import { usePreference } from "./usePreference";
import { useDrawingShortcuts } from "./useDrawingShortcuts";
import { PalettePicker } from "./PalettePicker";
import { ConfirmButton } from "./ConfirmButton";
import { Icon } from "./Icon";
import { modifierKey } from "./keyboardLabel";
import "./draw-toolbar.css";

interface Props {
  brush: Brush;
  canDraw: boolean;
  guessing?: boolean;
  onUndo: () => void;
  onRedo: () => void;
  canRedo?: boolean;
  focusMode?: boolean;
  onToggleFocus?: () => void;
  onSave: () => unknown;
  onClear: () => void;
}
export function DrawToolbar({
  brush,
  canDraw,
  guessing,
  onUndo,
  onRedo,
  canRedo = true,
  focusMode = false,
  onToggleFocus,
  onSave,
  onClear,
}: Props) {
  const [saveFeedback, setSaveFeedback] = useState("");
  const [leftHanded, setLeftHanded] = usePreference(
    "iguess_left_handed",
    false,
  );
  const focusLabel = focusMode
    ? "Exit expanded drawing"
    : "Expand drawing area";
  useDrawingShortcuts(brush, canDraw, onUndo, canRedo ? onRedo : undefined);
  useEffect(() => {
    if (!saveFeedback) return;
    const timer = setTimeout(() => setSaveFeedback(""), 3000);
    return () => clearTimeout(timer);
  }, [saveFeedback]);
  const save = () => {
    try {
      const result = onSave();
      setSaveFeedback(
        result === false || result === null
          ? "Couldn’t prepare the image. Try again."
          : "Download started.",
      );
    } catch {
      setSaveFeedback("Couldn’t prepare the image. Try again.");
    }
  };
  const saveButton = (
    <button
      className="tool-button save-drawing"
      onClick={save}
      title="save the masterpiece"
    >
      <Icon name="save" />
      <span className="sr-only">Save</span>
    </button>
  );
  return (
    <div
      role="group"
      aria-label="Drawing tools"
      className="draw-toolbar"
      data-editable={canDraw}
      onKeyDown={(event) => {
        if (
          event.key === "Escape" &&
          event.target instanceof Element &&
          event.target.closest("dialog[open]")
        )
          event.stopPropagation();
      }}
    >
      {canDraw && (
        <div className="tool-tray" data-left-handed={leftHanded}>
          <div className="pen-controls">
            <button
              className="tool-button"
              aria-pressed={!brush.erasing && !brush.filling}
              aria-keyshortcuts="B"
              onClick={brush.selectPen}
              title="Pen (B)"
            >
              <Icon name="pen" />
              <span className="sr-only">Pen</span>
            </button>
            <button
              className="tool-button"
              aria-pressed={brush.erasing}
              aria-keyshortcuts="E"
              onClick={brush.toggleErasing}
              title="eraser"
            >
              <Icon name="erase" />
              <span className="sr-only">Erase</span>
            </button>
            <button
              className="tool-button"
              aria-pressed={brush.filling}
              aria-keyshortcuts="F"
              onClick={brush.toggleFilling}
              title="fill an area with the current colour"
            >
              <Icon name="fill" />
              <span className="sr-only">Fill</span>
            </button>
          </div>
          <label className="brush-size" title={`Brush size: ${brush.width} px`}>
            <span className="sr-only">Brush size</span>
            <span className="brush-preview" aria-hidden>
              <span
                style={widthDot(
                  brush.width,
                  brush.erasing ? "#ffffff" : brush.color,
                  canDraw,
                )}
              />
            </span>
            <input
              type="range"
              aria-valuetext={`${brush.width} px`}
              min={1}
              max={32}
              value={brush.width}
              onChange={(event) => brush.setWidth(Number(event.target.value))}
            />
            <span className="size-value" aria-hidden>
              {brush.width}
            </span>
          </label>
          <PalettePicker
            brush={brush}
            leftHanded={leftHanded}
            onHandChange={setLeftHanded}
          />
          <div className="tool-history">
            <button
              className="tool-button tool-undo"
              onClick={onUndo}
              title="undo the last stroke"
              aria-keyshortcuts="Control+Z Meta+Z"
            >
              <Icon name="undo" />
              <span className="sr-only">Undo</span>
            </button>
            <button
              className="tool-button tool-redo"
              onClick={onRedo}
              title="redo the last stroke"
              aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
              disabled={!canRedo}
            >
              <Icon name="redo" />
              <span className="sr-only">Redo</span>
            </button>
          </div>
          <ConfirmButton
            className="tool-button tool-clear"
            title="Clear this drawing?"
            description="This removes every stroke from the current board. It cannot be undone."
            confirmLabel="Clear drawing"
            onConfirm={onClear}
          >
            <Icon name="trash" />
            <span className="sr-only">Clear</span>
          </ConfirmButton>
          {saveButton}
          {onToggleFocus && (
            <button
              type="button"
              className="tool-button tool-focus"
              aria-label={focusLabel}
              title={focusLabel}
              onClick={onToggleFocus}
            >
              <Icon name={focusMode ? "shrink" : "expand"} />
            </button>
          )}
          <span className="tool-shortcuts">
            B Pen · E Erase · F Fill · {modifierKey()} Z Undo · {modifierKey()}{" "}
            Shift Z Redo
          </span>
        </div>
      )}
      {guessing && (
        <div className="viewer-note">
          Type your guess before the clock runs out.
        </div>
      )}
      {!canDraw && saveButton}
      {saveFeedback && (
        <span className="tool-feedback" role="status">
          {saveFeedback}
        </span>
      )}
    </div>
  );
}
