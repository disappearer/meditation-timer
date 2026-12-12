import { ambientLevel, CAP_FADE_MS, takeDueBell } from "./playback";
import { OVERTIME_CAP_MS } from "./session";
import type { BellEvent } from "./schedule";

const schedule: BellEvent[] = [
  { kind: "start", atMs: 15_000, sound: "bowl" },
  { kind: "interval", atMs: 315_000, sound: "bell" },
  { kind: "interval", atMs: 615_000, sound: "bell" },
  { kind: "end", atMs: 915_000, sound: "gong" },
];

describe("takeDueBell", () => {
  it("returns nothing before the next bell is due", () => {
    expect(takeDueBell(schedule, 0, 14_999)).toEqual({ bell: null, played: 0 });
  });

  it("returns the bell once its time has come, and moves past it", () => {
    expect(takeDueBell(schedule, 0, 15_100)).toEqual({ bell: schedule[0], played: 1 });
    expect(takeDueBell(schedule, 1, 15_350)).toEqual({ bell: null, played: 1 });
  });

  it("rings only the latest when several bells came due at once", () => {
    expect(takeDueBell(schedule, 1, 700_000)).toEqual({ bell: schedule[2], played: 3 });
  });
});

describe("ambientLevel", () => {
  const timing = { warmupSec: 15, durationSec: 600 };
  const capAt = 615_000 + OVERTIME_CAP_MS;

  it("stays at full volume through the meditation and overtime until the cap", () => {
    expect(ambientLevel(timing, 0)).toBe(1);
    expect(ambientLevel(timing, capAt - 1)).toBe(1);
  });

  it("fades out evenly once overtime reaches the cap, then stays silent", () => {
    expect(ambientLevel(timing, capAt + CAP_FADE_MS / 2)).toBeCloseTo(0.5);
    expect(ambientLevel(timing, capAt + CAP_FADE_MS)).toBe(0);
    expect(ambientLevel(timing, capAt + 60_000)).toBe(0);
  });
});
