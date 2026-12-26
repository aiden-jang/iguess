import { COLORS, COLOR_NAMES, QUICK_INKS } from "./brushStyle";
import { useDismissibleDetails } from "./useDismissibleDetails";
import type { Brush } from "./useBrush";
import { Icon } from "./Icon";

export function PalettePicker({
  brush: { color, recent, pickColor },
  leftHanded,
  onHandChange,
}: {
  brush: Brush;
  leftHanded: boolean;
  onHandChange: (next: boolean) => void;
}) {
  const disclosure = useDismissibleDetails();
  const name = COLOR_NAMES[color];
  const choose = (ink: Brush["color"]) => {
    pickColor(ink);
    const details = disclosure.ref.current;
    if (details) {
      details.open = false;
      details.querySelector("summary")?.focus({ preventScroll: true });
    }
  };
  const inTray = QUICK_INKS.some((ink) => ink === color);
  return (
    <div className="quick-palette">
      {QUICK_INKS.map((ink) => (
        <button
          key={ink}
          type="button"
          className="tool-button quick-ink"
          aria-label={`Use ${COLOR_NAMES[ink]} ink`}
          title={COLOR_NAMES[ink]}
          aria-pressed={color === ink}
          onClick={() => pickColor(ink)}
        >
          <span style={{ background: ink }} aria-hidden />
        </button>
      ))}
      <details
        className="ink-control"
        ref={disclosure.ref}
        onKeyDown={(event) => {
          if (event.key === "Escape" && event.currentTarget.open) {
            event.stopPropagation();
            disclosure.onKeyDown(event);
          }
        }}
      >
        <summary
          aria-label={`Ink color: ${name}`}
          title="More ink colors and layout"
        >
          {!inTray && (
            <span
              className="ink-preview"
              style={{ background: color }}
              aria-hidden
            />
          )}
          <Icon name="more" />
        </summary>
        <div className="palette-popover" role="group" aria-label="Ink colors">
          {COLORS.map((ink) => (
            <button
              key={ink}
              type="button"
              className="ink-choice"
              aria-label={`Color ${COLOR_NAMES[ink]}`}
              aria-pressed={color === ink}
              onClick={() => choose(ink)}
            >
              <span style={{ background: ink }} aria-hidden>
                {color === ink ? "✓" : ""}
              </span>
              <small>{COLOR_NAMES[ink]}</small>
            </button>
          ))}
          <div className="palette-options">
            {recent.length > 0 && <span>Recent</span>}
            {recent.map((ink) => (
              <button
                key={ink}
                type="button"
                className="recent-ink"
                aria-label={`Recent ${COLOR_NAMES[ink]} ink`}
                title={`Recent ${COLOR_NAMES[ink]} ink`}
                onClick={() => choose(ink)}
              >
                <span style={{ background: ink }} />
              </button>
            ))}
            <label title="Mirror the drawing toolbar">
              <input
                type="checkbox"
                checked={leftHanded}
                aria-label="Left-handed layout"
                onChange={(event) => onHandChange(event.target.checked)}
              />
              Left-handed
            </label>
          </div>
        </div>
      </details>
    </div>
  );
}
