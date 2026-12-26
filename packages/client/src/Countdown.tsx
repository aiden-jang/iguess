import { useEffect, useMemo, useRef, useState } from "react";
import { blip, buzz, MUTE_KEY } from "./feedback";
import { COUNTDOWN_KEY, preference } from "./usePreference";
import { Icon } from "./Icon";

export function Countdown({
  endsAt,
  durationMs,
  serverNow,
}: {
  endsAt: number | null;
  durationMs: number;
  serverNow?: number;
}) {
  const deadline = useMemo(
    () =>
      endsAt
        ? performance.now() + Math.max(0, endsAt - (serverNow ?? Date.now()))
        : null,
    [endsAt, serverNow],
  );
  const [now, setNow] = useState(() => performance.now());
  const buzzedAt = useRef<number | null>(null);
  const ticked = useRef("");
  const msLeft = deadline === null ? 0 : Math.max(0, deadline - now);
  const secs = Math.ceil(msLeft / 1000);
  useEffect(() => {
    const key = endsAt + "/" + secs;
    if (secs > 3 || secs < 1 || ticked.current === key) return;
    ticked.current = key;
    if (!document.hidden && preference(COUNTDOWN_KEY, false))
      blip([640], preference(MUTE_KEY, false));
  }, [endsAt, secs]);
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => setNow(performance.now()), 120);
    return () => clearInterval(id);
  }, [endsAt]);
  useEffect(() => {
    if (!endsAt || buzzedAt.current === endsAt) return;
    if (deadline !== null && deadline - now <= 5_000) {
      buzzedAt.current = endsAt;
      buzz([40, 80, 40]);
    }
  }, [deadline, endsAt, now]);
  if (deadline === null) return null;
  const frac = timerFraction(msLeft, durationMs);
  const low = secs <= 10;
  return (
    <span
      className="round-timer"
      role="timer"
      aria-label={`${secs} seconds remaining`}
      data-urgent={low}
      data-final={secs <= 3}
    >
      <span className="sr-only" role="status">
        {secs === 0
          ? "Time’s up."
          : secs <= 3
            ? "Final three seconds."
            : low
              ? "Ten seconds or less remaining."
              : ""}
      </span>
      <span className="timer-track" style={{ transform: `scaleX(${frac})` }} />
      <span className="timer-value">
        <Icon name="timer" />
        {`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`}
      </span>
    </span>
  );
}

export function timerFraction(msLeft: number, durationMs: number): number {
  return durationMs > 0 ? Math.max(0, Math.min(1, msLeft / durationMs)) : 0;
}
