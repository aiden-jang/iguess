import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import type { DrawOp } from "@iguess/shared";
import { BOARD_WIDTH, BOARD_HEIGHT } from "@iguess/shared/strokePath";
import { replayPlayer } from "./replayPlayer";
import { Icon } from "./Icon";
import { MOTION_KEY, usePreference } from "./usePreference";
import "./replay.css";

export function Replay({
  ops,
  showProgress = false,
  aspectRatio = BOARD_WIDTH / BOARD_HEIGHT,
}: {
  ops: DrawOp[];
  size?: number;
  showProgress?: boolean;
  aspectRatio?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pauseRef = useRef<HTMLButtonElement>(null);
  const player = useRef<ReturnType<typeof replayPlayer>>(undefined);
  const position = useRef(0);
  const [motion] = usePreference(MOTION_KEY, true);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const percent = Math.floor(progress);
  const [speed, setSpeed] = useState(1);
  const [error, setError] = useState(false);
  const width = Math.round(BOARD_HEIGHT * aspectRatio);

  function seek(value: number) {
    const next = Math.min(1, Math.max(0, value));
    player.current?.seek(next);
    position.current = next;
    setProgress(Math.floor(next * 1000 + 1e-8) / 10);
  }
  function scrub(value: number) {
    setPlaying(false);
    seek(value);
  }
  function restart() {
    seek(0);
    setPlaying(true);
  }
  function toggle() {
    if (position.current === 1) restart();
    else setPlaying(!playing);
  }

  useLayoutEffect(() => {
    if (!canvasRef.current) return;
    player.current = replayPlayer(canvasRef.current, ops);
    if (!player.current) {
      setError(true);
      return;
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const start =
      motion && !reduced.matches && !document.hidden && ops.length > 0;
    seek(start ? 0 : 1);
    setPlaying(start);
    pauseRef.current?.focus({ preventScroll: true });
    const showStill = () => {
      if (reduced.matches) scrub(1);
    };
    const pause = () => {
      if (document.hidden) setPlaying(false);
    };
    reduced.addEventListener("change", showStill);
    document.addEventListener("visibilitychange", pause);
    return () => {
      reduced.removeEventListener("change", showStill);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [ops, width]);

  useLayoutEffect(() => {
    if (!motion) scrub(1);
  }, [motion]);

  useLayoutEffect(() => {
    const duration = player.current?.duration;
    if (!playing || !duration) return;
    const rate = speed / duration;
    let previous = performance.now();
    let frame = requestAnimationFrame(tick);
    function tick(now: number) {
      seek(position.current + Math.max(0, now - previous) * rate);
      previous = now;
      if (position.current === 1) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(frame);
  }, [playing, ops, speed, width]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.target instanceof HTMLSelectElement
    )
      return;
    const key = event.key;
    if (key === " " && event.target instanceof HTMLInputElement) toggle();
    else if (key === "ArrowLeft" || key === "ArrowRight")
      scrub((percent + (key === "ArrowLeft" ? -5 : 5)) / 100);
    else if (key === "Home" || key === "End") scrub(key === "Home" ? 0 : 1);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <div className="drawing-replay">
      {error ? (
        <p role="alert">Replay is unavailable. Return to the still image.</p>
      ) : (
        <>
          <canvas
            ref={canvasRef}
            width={width}
            height={BOARD_HEIGHT}
            role="img"
            aria-label="Animated replay of the drawing"
          />
          <div
            className="replay-controls"
            role="group"
            aria-label="Replay controls"
            onKeyDown={onKeyDown}
          >
            <button
              ref={pauseRef}
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause" : "Play"}
              title={playing ? "Pause" : "Play"}
              disabled={!ops.length}
            >
              <Icon name={playing ? "pause" : "play"} />
            </button>
            <input
              type="range"
              min={0}
              max={100}
              step="any"
              value={progress}
              aria-label="Replay position"
              aria-valuetext={percent + "% complete"}
              aria-keyshortcuts="Space ArrowLeft ArrowRight Home End"
              style={{ "--position": progress + "%" } as CSSProperties}
              onPointerDown={() => setPlaying(false)}
              onChange={(event) =>
                scrub(event.currentTarget.valueAsNumber / 100)
              }
            />
            {showProgress && (
              <span className="replay-progress" aria-hidden="true">
                {percent}%
              </span>
            )}
            <select
              aria-label="Replay speed"
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
            >
              {[0.5, 1, 2, 4, 8].map((rate) => (
                <option key={rate} value={rate}>
                  {rate}×
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={restart}
              aria-label="Restart replay"
              title="Restart replay"
              disabled={!ops.length}
            >
              <Icon name="restart" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
