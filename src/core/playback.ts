import type { BellEvent } from "./schedule";
import { OVERTIME_CAP_MS, type SessionTiming } from "./session";

/** How long the ambient sound takes to fade out once overtime reaches the cap. */
export const CAP_FADE_MS = 10_000;

/**
 * The bell to ring now, if any. `played` counts the schedule's bells already handled;
 * pass back the returned value next time. If the clock fell behind and several bells came
 * due at once, only the latest rings and the others are skipped.
 */
export function takeDueBell(
  schedule: BellEvent[],
  played: number,
  elapsedMs: number,
): { bell: BellEvent | null; played: number } {
  let next = played;
  while (next < schedule.length && schedule[next].atMs <= elapsedMs) next++;
  return { bell: next > played ? schedule[next - 1] : null, played: next };
}

/**
 * Ambient volume factor (0 to 1) at a given elapsed time: full until overtime reaches the
 * cap, then a linear fade to silence. Computed from time, so it works while locked.
 */
export function ambientLevel(timing: SessionTiming, elapsedMs: number): number {
  const capAt = (timing.warmupSec + timing.durationSec) * 1000 + OVERTIME_CAP_MS;
  const intoFade = elapsedMs - capAt;
  if (intoFade < 0) return 1;
  return Math.max(0, 1 - intoFade / CAP_FADE_MS);
}
