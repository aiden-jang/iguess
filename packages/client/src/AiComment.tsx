import { useEffect, useState, type RefObject } from "react";
import { ComicRobot } from "./ComicArt";
import type { DrawFeed } from "./drawFeed";
import { robotMood, type InkPhase, type conversation } from "./guessFeedback";

export interface AiTake {
  won: boolean;
  finished: boolean;
  subscribeDraw: DrawFeed["subscribe"];
  canvas: RefObject<HTMLCanvasElement | null>;
}

const lines = {
  waiting: "Ready when you are.",
  observing: "Watching…",
  thinking: "I have a theory…",
  erased: "There goes my theory.",
  correct: "I got it!",
  defeated: "You got me.",
  unavailable: "I can’t see the canvas.",
};

const faces = {
  waiting: "M103 75v13m75-13v13M126 119q15 9 30 0",
  observing:
    "M82 82a23 23 0 1 0 46 0a23 23 0 1 0-46 0m69-2a23 23 0 1 0 46 0a23 23 0 1 0-46 0M98 78v9m68-11v9M130 126h20",
  thinking: "M85 84h25m53 0h25M82 61l25 7m59-4q12-12 31-7M126 122q17-11 31-2",
  erased:
    "M81 68l31 16-30 12m116-28-31 16 30 12M125 119a14 13 0 1 0 28 0a14 13 0 1 0-28 0",
  confused:
    "M96 84v9m72-12v4M81 59q10-10 27-1m38 21a25 25 0 1 0 50 1a25 25 0 1 0-50-1M128 129l28-9",
  correct: "M78 87l25-23 19 22m35 0 23-22 20 22M109 111Q142 167 178 109Z",
  defeated: "M81 83q14 13 32 0m46 0q16 13 32 0M117 130q19-23 43 0",
  unavailable: "M82 64l31 31m0-31L82 95m84-31 31 31m0-31-31 31M122 126h34",
};

interface Props extends AiTake {
  drawing: boolean;
  feedback: ReturnType<typeof conversation>;
}

function useInkPhase({
  canvas,
  subscribeDraw,
  drawing,
  finished,
  won,
  feedback,
}: Props) {
  const [ink, setInk] = useState<InkPhase>("waiting");
  const inactive = finished || won || feedback.unavailable || !!feedback.count;
  useEffect(() => {
    if (inactive) return;
    let timer: number | undefined;
    let settle: number | undefined;
    let nextQuip = 0;
    function observe() {
      if (timer !== undefined) return;
      clearTimeout(settle);
      setInk("observing");
      timer = window.setTimeout(() => setInk("thinking"), 3200);
    }
    // Optimistic strokes aren't echoed to their drawer.
    const board = drawing ? canvas.current : null;
    board?.addEventListener("pointerdown", observe);
    const off = subscribeDraw(({ kind }) => {
      if (kind === "start" || kind === "fill") observe();
      if (kind === "clear" || kind === "reset") {
        const quip =
          kind === "clear" && timer !== undefined && Date.now() >= nextQuip;
        clearTimeout(timer);
        clearTimeout(settle);
        timer = undefined;
        if (quip) {
          nextQuip = Date.now() + 8000;
          setInk("erased");
          settle = window.setTimeout(() => setInk("waiting"), 2200);
        } else setInk("waiting");
      }
    });
    return () => {
      clearTimeout(timer);
      clearTimeout(settle);
      board?.removeEventListener("pointerdown", observe);
      off();
    };
  }, [canvas, drawing, subscribeDraw, inactive]);
  return ink;
}

export function AiComment(props: Props) {
  const { feedback } = props;
  const ink = useInkPhase(props);
  const mood = robotMood(props, feedback, ink);
  const saying =
    mood === "guessing" || mood === "confused" ? feedback.guess : lines[mood];
  const face =
    mood === "guessing" ? undefined : (
      <g strokeWidth="10">
        <path d={faces[mood]} />
        {mood !== "unavailable" && (
          <path stroke="#f44a30" d="M79 111h13m93 0h13" />
        )}
      </g>
    );
  return (
    <div className="ai-comment" data-mood={mood}>
      <svg
        key={mood}
        viewBox="-28 -72 310 326"
        stroke="var(--print)"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
        aria-hidden="true"
      >
        <ComicRobot face={face} />
      </svg>
      <strong>{feedback.simulated ? "Mock AI" : "AI Guesser"}</strong>
      <span
        className="ai-bubble"
        data-long={(saying?.length ?? 0) > 23}
        title={saying}
      >
        <span>{saying}</span>
      </span>
    </div>
  );
}
