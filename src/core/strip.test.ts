import { layoutStrip } from "./strip";
import type { TimerSettings } from "./schedule";

const timer = (over: Partial<TimerSettings> = {}): TimerSettings => ({
  warmupSec: 0,
  durationSec: 15 * 60,
  startBell: "bell",
  endBell: "bell",
  intervalBells: { mode: "off" },
  intervalBell: "bell",
  ...over,
});
const texts = (t: TimerSettings, width = 360, fontScale = 1) => layoutStrip(t, width, fontScale).labels.map((l) => l.text);

describe("layoutStrip", () => {
  it("keeps a short warm-up wide enough to see", () => {
    const s = layoutStrip(timer({ warmupSec: 15 }), 360, 1);
    expect(s.warmupX - s.startX).toBe(24);
    expect(s.strikes.map((k) => k.kind)).toEqual(["start", "end"]);
    expect(s.strikes[0].x).toBe(s.warmupX);
    expect(s.strikes[1].x).toBe(s.endX);
  });

  it("draws a long warm-up to scale", () => {
    // 60 s of 120 s: half of the 352 dp between the edges.
    const s = layoutStrip(timer({ warmupSec: 60, durationSec: 60 }), 360, 1);
    expect(s.warmupX - s.startX).toBe(176);
  });

  it("has no warm-up segment when the warm-up is off", () => {
    const s = layoutStrip(timer(), 360, 1);
    expect(s.warmupX).toBe(s.startX);
  });

  it("drops an interval label that would touch the ending label", () => {
    expect(texts(timer({ durationSec: 16 * 60, intervalBells: { mode: "every", everySec: 300 } }))).toEqual([
      "0:00",
      "5:00",
      "10:00",
      "16:00",
    ]);
  });

  it("labels only the starting and ending bell when there are many interval bells", () => {
    expect(texts(timer({ intervalBells: { mode: "count", count: 12 } }))).toEqual(["0:00", "15:00"]);
  });

  it("never lets labels overlap at a large font size", () => {
    const { labels } = layoutStrip(
      timer({ durationSec: 3600, intervalBells: { mode: "count", count: 3 } }),
      360,
      2,
    );
    labels.slice(1).forEach((l, i) => expect(l.left).toBeGreaterThan(labels[i].left + labels[i].width));
  });
});
