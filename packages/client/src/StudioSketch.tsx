import "./studio-art.css";

export function StudioSketch() {
  return (
    <svg
      className="studio-sketch"
      viewBox="0 0 160 120"
      fill="none"
      aria-hidden="true"
    >
      <g
        stroke="var(--ink)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m21 35 74-8 9 75-74 8Z" fill="var(--sticker)" />
        <path d="m29 25 73 6-6 74-73-6Z" fill="var(--panel)" />
        <path d="m38 46 44 5m-45 9 29 3m-29 15 34 3" stroke="var(--line)" />
        <path
          d="M114 33h27m-27 55h27m-23-54c0 16 9 16 9 27s-9 11-9 26m19-53c0 16-10 16-10 27s10 11 10 26"
          fill="var(--panel)"
        />
        <path d="m119 82 8-13 9 13Z" fill="var(--sticker)" />
      </g>
    </svg>
  );
}
