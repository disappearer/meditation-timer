import type { SessionResult } from "./session";

/** A saved session. */
export type SessionRecord = SessionResult & {
  id: number;
  /** Wall-clock ms when the session was started; decides which day it belongs to. */
  startedAt: number;
};

export type Summary = {
  totalMs: number;
  count: number;
  averageMs: number;
  /** Days in a row up to today, or up to yesterday while today has no session yet. */
  currentStreak: number;
  longestStreak: number;
};

export type DayTotal = { date: Date; totalMs: number };

const DAY_MS = 86_400_000;

/** Everything that counts: the meditation itself plus any counted overtime. */
export function countedMs(result: SessionResult): number {
  return result.meditatedMs + result.overtimeMs;
}

export function summarize(records: SessionRecord[], now: number): Summary {
  const totalMs = records.reduce((sum, r) => sum + countedMs(r), 0);
  const days = [...new Set(records.map((r) => dayNumber(r.startedAt)))].sort((a, b) => a - b);

  let run = 0;
  let longestStreak = 0;
  days.forEach((day, i) => {
    run = i > 0 && day === days[i - 1] + 1 ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
  });
  // `run` is now the streak that ends on the last day with a session.
  const alive = days.length > 0 && dayNumber(now) - days[days.length - 1] <= 1;

  return {
    totalMs,
    count: records.length,
    averageMs: records.length ? totalMs / records.length : 0,
    currentStreak: alive ? run : 0,
    longestStreak,
  };
}

/** Counted time per local day for the last `days` days, oldest first, today last. */
export function dailyTotals(records: SessionRecord[], now: number, days: number): DayTotal[] {
  const totals = new Map<number, number>();
  for (const r of records) {
    const day = dayNumber(r.startedAt);
    totals.set(day, (totals.get(day) ?? 0) + countedMs(r));
  }
  const today = new Date(now);
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - i));
    return { date, totalMs: totals.get(dayNumber(date.getTime())) ?? 0 };
  });
}

/** Consecutive number of a local calendar day; unaffected by 23 and 25 hour days. */
function dayNumber(ms: number): number {
  const d = new Date(ms);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS;
}
