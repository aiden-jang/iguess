import type { CSSProperties } from "react";
import type { Point } from "@iguess/shared";

export function peerCursorStyle(point: Point): CSSProperties {
  return {
    position: "absolute",
    left: `${point.x * 100}%`,
    top: `${point.y * 100}%`,
    width: 10,
    height: 10,
    marginLeft: -5,
    marginTop: -5,
    borderRadius: "50%",
    border: "2px solid var(--accent)",
    background: "var(--accent-2)",
    pointerEvents: "none",
    transition: "left .07s linear, top .07s linear",
    zIndex: 2,
  };
}

// Real hex codes, not theme variables. A drawing must look the same to everyone, whichever
// theme each person happens to be using.
export const DEFAULT_INK = "#21324b";
export const QUICK_INKS = [
  DEFAULT_INK,
  "#ec8c8f",
  "#f97316",
  "#f1bd68",
  "#73aa97",
  "#5464df",
  "#7c3aed",
  "#ffffff",
] as const;

export const COLORS = [
  "#111111",
  "#6b7280",
  "#ffffff",
  "#e11d48",
  "#f97316",
  "#f59e0b",
  "#16a34a",
  "#0891b2",
  "#2563eb",
  "#7c3aed",
  "#db2777",
  "#92400e",
] as const;

type Ink = (typeof QUICK_INKS)[number] | (typeof COLORS)[number];
export const COLOR_NAMES: Record<Ink, string> = {
  [DEFAULT_INK]: "Navy",
  "#5464df": "Indigo",
  "#ec8c8f": "Coral",
  "#f1bd68": "Amber",
  "#73aa97": "Sage",
  "#111111": "Black",
  "#6b7280": "Gray",
  "#ffffff": "White",
  "#e11d48": "Red",
  "#f97316": "Orange",
  "#f59e0b": "Yellow",
  "#16a34a": "Green",
  "#0891b2": "Teal",
  "#2563eb": "Blue",
  "#7c3aed": "Purple",
  "#db2777": "Pink",
  "#92400e": "Brown",
};

/** The dot that previews the brush size next to the slider. */
export function widthDot(w: number, c: string, on: boolean): CSSProperties {
  return {
    width: Math.max(6, Math.min(28, w)),
    height: Math.max(6, Math.min(28, w)),
    borderRadius: "50%",
    background: c === "#ffffff" ? "#ffffff" : c,
    border: c === "#ffffff" ? "1px solid #44495a" : "none",
    opacity: on ? 1 : 0.35,
    flexShrink: 0,
  };
}

export function canvasStyle(
  canDraw: boolean,
  width: number,
  color: string,
  erasing: boolean,
): CSSProperties {
  return {
    width: "100%",
    height: "100%",
    border: "1px solid #d6d1c2",
    borderRadius: 12,
    touchAction: canDraw ? "none" : "auto",
    cursor: canDraw ? brushCursor(width, color, erasing) : "default",
    background: "white",
  };
}

export function brushCursor(width: number, color: string, erasing: boolean) {
  const d = Math.max(6, Math.min(width, 48));
  const s = d + 4;
  const half = s / 2;
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}'>` +
    `<circle cx='${half}' cy='${half}' r='${d / 2}' fill='${erasing ? "#ffffff" : color}' ` +
    `fill-opacity='${erasing ? 0.15 : 0.35}' ` +
    `stroke='black' stroke-opacity='0.55' stroke-width='1.5'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${half} ${half}, crosshair`;
}
