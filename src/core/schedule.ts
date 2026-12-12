export type SoundId = string;

export type IntervalBells =
  | { mode: "off" }
  | { mode: "count"; count: number }
  | { mode: "every"; everySec: number };

export type TimerSettings = {
  /** 0 turns the warm-up off. */
  warmupSec: number;
  durationSec: number;
  startBell: SoundId | null;
  endBell: SoundId | null;
  intervalBells: IntervalBells;
  intervalBell: SoundId | null;
};

export type BellEvent = {
  kind: "start" | "interval" | "end";
  /** Milliseconds of active (unpaused) time since the session started, warm-up included. */
  atMs: number;
  sound: SoundId;
};

/** The bells to play during a session, in time order. Bells set to none are left out. */
export function buildSchedule(settings: TimerSettings): BellEvent[] {
  const startMs = settings.warmupSec * 1000;
  const endMs = startMs + settings.durationSec * 1000;
  const events: BellEvent[] = [];
  if (settings.startBell) events.push({ kind: "start", atMs: startMs, sound: settings.startBell });
  if (settings.intervalBell) {
    for (const atMs of intervalTimes(settings.intervalBells, settings.durationSec * 1000)) {
      events.push({ kind: "interval", atMs: startMs + atMs, sound: settings.intervalBell });
    }
  }
  if (settings.endBell) events.push({ kind: "end", atMs: endMs, sound: settings.endBell });
  return events;
}

/** Interval bell times in ms from the start of the meditation, never at its end. */
function intervalTimes(bells: IntervalBells, durationMs: number): number[] {
  if (bells.mode === "count") {
    const gapMs = durationMs / (bells.count + 1);
    return Array.from({ length: bells.count }, (_, i) => Math.round(gapMs * (i + 1)));
  }
  if (bells.mode === "every" && bells.everySec > 0) {
    const gapMs = bells.everySec * 1000;
    const times: number[] = [];
    for (let atMs = gapMs; atMs < durationMs; atMs += gapMs) times.push(atMs);
    return times;
  }
  return [];
}
