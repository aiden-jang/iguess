const paths = {
  tag: "M3 3h9l10 10-9 9L3 12ZM8 8h.1",
  right: "M4 12h16m-7-7 7 7-7 7",
  left: "M20 12H4m7-7-7 7 7 7",
  lock: "M5 10H19V21H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
  pen: "m4 16-1 5 5-1L21 7l-4-4L4 16Zm10-10 4 4",
  erase: "m3 14 9-10 9 8-8 9H9l-6-7Zm4-4 9 8M13 21h9",
  fill: "m5 3 12 12-7 7-9-9L11 3M3 11h12m5 4s-3 4-3 5a3 3 0 0 0 6 0c0-1-3-5-3-5Z",
  undo: "M8 4 2 10l6 6M3 10h12a5.5 5.5 0 0 1 0 11H9",
  redo: "m16 4 6 6-6 6m5-6H9a5.5 5.5 0 0 0 0 11h6",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  shrink: "M9 3v6H3m12-6v6h6m0 6h-6v6M9 21v-6H3",
  copy: "M9 9h12v13H9zM6 16H3V2h12v4",
  save: "M12 2v13m-5-5 5 5 5-5M3 17v5h18v-5",
  trash: "M3 6h18M9 6V3h6v3m-9 0 1 15h10l1-15m-8 4v7m4-7v7",
  send: "M2 10 22 2l-8 20-3-9-9-3Zm9 3L22 2",
  arrow: "M5 19 19 5M5 5h14v14",
  close: "m5 5 14 14M19 5 5 19",
  chevron: "m6 9 6 6 6-6",
  play: "m7 3 14 9L7 21V3Z",
  pause: "M7 4v16M17 4v16",
  restart: "M4 9a9 9 0 1 1 0 7M4 3v6h6",
  sound: "m3 9 5 0 5-5v16l-5-5H3V9Zm14-2a7 7 0 0 1 0 10m3-13a11 11 0 0 1 0 16",
  muted: "m3 9 5 0 5-5v16l-5-5H3V9Zm14-1 6 8m0-8-6 8",
  check: "m4 12 5 5L21 5",
  more: "M5 12h.1M12 12h.1M19 12h.1",
  timer: "M9 2h6m-3 7v4m5-6 2-2m1 8a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      className="ui-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
