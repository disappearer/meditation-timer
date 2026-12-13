import { formatClock, formatDuration, formatWarmup } from "./format";

describe("formatClock", () => {
  it("shows minutes and seconds, rounding partial seconds up while counting down", () => {
    expect(formatClock(20 * 60_000)).toBe("20:00");
    expect(formatClock(402_000)).toBe("6:42");
    expect(formatClock(59_001)).toBe("1:00");
    expect(formatClock(0)).toBe("0:00");
  });

  it("adds hours from one hour up", () => {
    expect(formatClock(65 * 60_000)).toBe("1:05:00");
  });
});

describe("formatWarmup", () => {
  it("says Off for no warm-up, and seconds or minutes otherwise", () => {
    expect(formatWarmup(0)).toBe("Off");
    expect(formatWarmup(15)).toBe("15 s");
    expect(formatWarmup(60)).toBe("1 min");
    expect(formatWarmup(90)).toBe("1 min 30 s");
  });
});

describe("formatDuration", () => {
  it("uses the units that matter and rounds down", () => {
    expect(formatDuration(0)).toBe("0 min");
    expect(formatDuration(42_900)).toBe("42 s");
    expect(formatDuration(25 * 60_000 + 59_000)).toBe("25 min");
    expect(formatDuration(65 * 60_000)).toBe("1 h 5 min");
    expect(formatDuration(120 * 60_000)).toBe("2 h");
  });
});
