import { useState } from "react";
import type { COLOR_NAMES } from "./brushStyle";

type Ink = keyof typeof COLOR_NAMES;

export interface Brush {
  color: Ink;
  recent: Ink[];
  width: number;
  erasing: boolean;
  filling: boolean;
  pickColor: (color: Ink) => void;
  selectPen: () => void;
  setWidth: (width: number) => void;
  toggleErasing: () => void;
  toggleFilling: () => void;
}

// Erasing, filling and painting are one choice, not three toggles: picking any of them cancels
// the others, or you get an eraser that fills.
export function useBrush(initialColor: Ink): Brush {
  const [color, setColor] = useState(initialColor);
  const [recent, setRecent] = useState<Ink[]>([]);
  const [width, setWidth] = useState(4);
  const [erasing, setErasing] = useState(false);
  const [filling, setFilling] = useState(false);

  return {
    color,
    recent,
    width,
    erasing,
    filling,
    setWidth,
    selectPen: () => {
      setErasing(false);
      setFilling(false);
    },
    pickColor: (next) => {
      if (next !== color)
        setRecent((inks) =>
          [color, ...inks.filter((ink) => ink !== next)].slice(0, 4),
        );
      setColor(next);
      setErasing(false);
    },
    toggleErasing: () => {
      setErasing((on) => !on);
      setFilling(false);
    },
    toggleFilling: () => {
      setFilling((on) => !on);
      setErasing(false);
    },
  };
}
