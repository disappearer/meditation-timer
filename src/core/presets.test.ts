import { findByName, matchingPreset } from "./presets";

const setup = (count: number) => ({ timer: { durationSec: 900, intervalBells: { mode: "count", count } }, ambient: null });
const presets = [
  { id: 1, name: "Morning", setup: setup(2) },
  { id: 2, name: "Evening", setup: setup(3) },
];

describe("findByName", () => {
  it("ignores case and outer spaces", () => {
    expect(findByName(presets, " morning ")?.id).toBe(1);
    expect(findByName(presets, "Noon")).toBeUndefined();
  });

  it("lets a preset keep its own name when renaming", () => {
    expect(findByName(presets, "MORNING", 1)).toBeUndefined();
    expect(findByName(presets, "evening", 1)?.id).toBe(2);
  });
});

describe("matchingPreset", () => {
  it("finds the preset that equals the current setup, whatever the key order", () => {
    const current = { ambient: null, timer: { intervalBells: { count: 3, mode: "count" }, durationSec: 900 } };
    expect(matchingPreset(presets, current)?.name).toBe("Evening");
  });

  it("finds nothing once a nested value has changed", () => {
    expect(matchingPreset(presets, setup(4))).toBeUndefined();
  });
});
