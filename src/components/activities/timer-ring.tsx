import { useEffect, useRef, useState } from "react";

/** Countdown ring. Announces time left at sensible moments for screen readers. */
export function TimerRing({
  seconds,
  running = true,
  onDone,
  size = 120,
}: {
  seconds: number;
  running?: boolean;
  onDone?: () => void;
  size?: number;
}) {
  const [left, setLeft] = useState(seconds);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => setLeft(seconds), [seconds]);
  useEffect(() => {
    if (!running || left <= 0) return;
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [running, left]);
  useEffect(() => {
    if (left === 0) doneRef.current?.();
  }, [left]);

  const r = 44,
    c = 2 * Math.PI * r;
  const frac = seconds > 0 ? left / seconds : 0;
  const mm = Math.floor(left / 60),
    ss = left % 60;
  const text = `${mm}:${String(ss).padStart(2, "0")}`;
  const announce =
    left === 0 ? "Time is up" : left % 30 === 0 || left === 10 ? `${left} seconds left` : "";

  return (
    <div
      className="inline-grid place-items-center"
      role="timer"
      aria-label={`Time left: ${mm} minutes ${ss} seconds`}
    >
      <svg width={size} height={size} viewBox="0 0 100 100" className="-rotate-90" aria-hidden>
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="text-muted"
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          className="text-primary transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span
        className="col-start-1 row-start-1 font-display text-2xl font-semibold tabular-nums"
        aria-hidden
      >
        {text}
      </span>
      <span className="sr-only" aria-live="polite">
        {announce}
      </span>
    </div>
  );
}
