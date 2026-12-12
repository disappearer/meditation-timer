/** "m:ss", or "h:mm:ss" from one hour up. Partial seconds round up, as a countdown should. */
export function formatClock(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/** Warm-up length for a label: "Off", "15 s", "1 min", "1 min 30 s". */
export function formatWarmup(sec: number): string {
  if (sec <= 0) return "Off";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s} s`;
  return s === 0 ? `${m} min` : `${m} min ${s} s`;
}
