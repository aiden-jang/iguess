import { COLORS, COLOR_NAMES, QUICK_INKS } from "./brushStyle";
import { useDismissibleDetails } from "./useDismissibleDetails";
import { Icon } from "./Icon";

export function PalettePicker({
  color,
  onChange,
}: {
  color: string;
  onChange: (color: string) => void;
}) {
  const disclosure = useDismissibleDetails();
  const name = COLOR_NAMES[color as keyof typeof COLOR_NAMES] ?? "Custom";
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
          onClick={() => onChange(ink)}
        >
          <span style={{ background: ink }} aria-hidden />
        </button>
      ))}
      <details className="ink-control" {...disclosure}>
        <summary aria-label={`Ink color: ${name}`} title="More ink colors">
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
              onClick={() => {
                onChange(ink);
                if (disclosure.ref.current) {
                  disclosure.ref.current.open = false;
                  disclosure.ref.current.querySelector("summary")?.focus();
                }
              }}
            >
              <span style={{ background: ink }} aria-hidden>
                {color === ink ? "✓" : ""}
              </span>
              <small>{COLOR_NAMES[ink]}</small>
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}
