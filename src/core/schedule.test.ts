import { buildSchedule, type TimerSettings } from "./schedule";

const base: TimerSettings = {
  warmupSec: 15,
  durationSec: 10 * 60,
  startBell: "bowl",
  endBell: "gong",
  intervalBells: { mode: "off" },
  intervalBell: "bell",
};

describe("buildSchedule", () => {
  it("rings the ending bell when the warm-up and the meditation are over", () => {
    const events = buildSchedule(base);
    expect(events.filter((e) => e.kind === "end")).toEqual([
      { kind: "end", atMs: 615_000, sound: "gong" },
    ]);
  });

  it("rings the starting bell when the warm-up ends, or right away with no warm-up", () => {
    expect(buildSchedule(base)[0]).toEqual({ kind: "start", atMs: 15_000, sound: "bowl" });
    expect(buildSchedule({ ...base, warmupSec: 0 })[0]).toEqual({
      kind: "start",
      atMs: 0,
      sound: "bowl",
    });
  });

  it("splits the meditation evenly for a set number of interval bells", () => {
    const events = buildSchedule({
      ...base,
      durationSec: 20 * 60,
      intervalBells: { mode: "count", count: 3 },
    });
    expect(events.filter((e) => e.kind === "interval")).toEqual([
      { kind: "interval", atMs: 15_000 + 5 * 60_000, sound: "bell" },
      { kind: "interval", atMs: 15_000 + 10 * 60_000, sound: "bell" },
      { kind: "interval", atMs: 15_000 + 15 * 60_000, sound: "bell" },
    ]);
  });

  it("rings every N minutes, leaving the end to the ending bell", () => {
    const events = buildSchedule({
      ...base,
      warmupSec: 0,
      durationSec: 15 * 60,
      intervalBells: { mode: "every", everySec: 5 * 60 },
    });
    expect(events).toEqual([
      { kind: "start", atMs: 0, sound: "bowl" },
      { kind: "interval", atMs: 5 * 60_000, sound: "bell" },
      { kind: "interval", atMs: 10 * 60_000, sound: "bell" },
      { kind: "end", atMs: 15 * 60_000, sound: "gong" },
    ]);
  });

  it("leaves out starting and ending bells set to none", () => {
    expect(buildSchedule({ ...base, startBell: null, endBell: null })).toEqual([]);
  });
});
