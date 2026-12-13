import { dailyTotals, summarize, type SessionRecord } from "./stats";

const MIN = 60_000;
let id = 0;
const at = (y: number, m: number, d: number, h = 7, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const rec = (startedAt: number, over: Partial<SessionRecord> = {}): SessionRecord => ({
  id: ++id,
  startedAt,
  meditatedMs: 15 * MIN,
  plannedMs: 15 * MIN,
  overtimeMs: 0,
  partial: false,
  ...over,
});

describe("summarize", () => {
  it("is all zeros without sessions", () => {
    expect(summarize([], at(2026, 12, 13))).toEqual({
      totalMs: 0,
      count: 0,
      averageMs: 0,
      currentStreak: 0,
      longestStreak: 0,
    });
  });

  it("counts partial sessions and counted overtime in the total and the average", () => {
    const s = summarize(
      [
        rec(at(2026, 12, 12), { overtimeMs: 3 * MIN }),
        rec(at(2026, 12, 13), { meditatedMs: 6 * MIN, partial: true }),
      ],
      at(2026, 12, 13, 12),
    );
    expect(s).toMatchObject({ totalMs: 24 * MIN, count: 2, averageMs: 12 * MIN });
  });

  it("counts several sessions on one day as one day of a streak", () => {
    const s = summarize(
      [rec(at(2026, 12, 12)), rec(at(2026, 12, 13, 6)), rec(at(2026, 12, 13, 20))],
      at(2026, 12, 13, 21),
    );
    expect(s).toMatchObject({ currentStreak: 2, longestStreak: 2 });
  });

  it("keeps the current streak until a whole day has been missed", () => {
    const records = [rec(at(2026, 12, 11)), rec(at(2026, 12, 12))];
    expect(summarize(records, at(2026, 12, 13, 23, 59)).currentStreak).toBe(2);
    expect(summarize(records, at(2026, 12, 14, 0, 1)).currentStreak).toBe(0);
  });

  it("finds the longest streak in the past, across a month end and in any order", () => {
    const s = summarize(
      [rec(at(2026, 12, 13)), rec(at(2026, 11, 2)), rec(at(2026, 10, 31)), rec(at(2026, 11, 1))],
      at(2026, 12, 13, 12),
    );
    expect(s).toMatchObject({ currentStreak: 1, longestStreak: 3 });
  });

  it("splits days at midnight by when the session started", () => {
    const s = summarize([rec(at(2026, 12, 12, 23, 59)), rec(at(2026, 12, 13, 0, 1))], at(2026, 12, 13, 8));
    expect(s.currentStreak).toBe(2);
  });
});

describe("dailyTotals", () => {
  it("adds up each day, oldest first, ending today, with empty days at zero", () => {
    const days = dailyTotals(
      [
        rec(at(2026, 12, 13, 6)),
        rec(at(2026, 12, 13, 20), { overtimeMs: 5 * MIN }),
        rec(at(2026, 12, 7)),
        rec(at(2026, 12, 6)), // eight days ago, outside the week
      ],
      at(2026, 12, 13, 21),
      7,
    );
    expect(days.map((d) => d.totalMs / MIN)).toEqual([15, 0, 0, 0, 0, 0, 35]);
    expect([days[0].date.getMonth() + 1, days[0].date.getDate()]).toEqual([12, 7]);
    expect(days[6].date.getDate()).toBe(13);
  });

  it("has every day once across a clock change", () => {
    const dates = dailyTotals([], at(2026, 4, 2), 7).map((d) => d.date.getDate());
    expect(dates).toEqual([27, 28, 29, 30, 31, 1, 2]);
  });
});
