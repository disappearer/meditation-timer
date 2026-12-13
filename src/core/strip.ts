import { formatClock } from "./format";
import { buildSchedule, type BellEvent, type TimerSettings } from "./schedule";

export type StripStrike = BellEvent & { x: number };
export type StripLabel = { kind: BellEvent["kind"]; text: string; left: number; width: number };
export type StripLayout = {
  /** Left end of the strip; the warm-up runs from here to warmupX. */
  startX: number;
  warmupX: number;
  endX: number;
  strikes: StripStrike[];
  labels: StripLabel[];
};

const EDGE = 4;
/** A warm-up is usually a sliver of the session; below this width it can't be seen. */
const MIN_WARMUP = 24;
/** With more interval bells than this, only the starting and ending bell get a label. */
const MAX_INTERVAL_LABELS = 4;
const LABEL_GAP = 6;
/** Generous width of a digit and a colon in the 12 sp label style. */
const DIGIT = 7.5;
const COLON = 4.5;

/** Places the session's bells and their time labels on a strip `width` dp wide. */
export function layoutStrip(timer: TimerSettings, width: number, fontScale: number): StripLayout {
  const warmupMs = timer.warmupSec * 1000;
  const durationMs = timer.durationSec * 1000;
  const startX = EDGE;
  const endX = Math.max(EDGE, width - EDGE);
  const toScale = (warmupMs / (warmupMs + durationMs)) * (endX - startX);
  const warmupX = startX + (warmupMs > 0 ? Math.max(MIN_WARMUP, toScale) : 0);

  const strikes = buildSchedule(timer).map((event) => ({
    ...event,
    x: warmupX + ((event.atMs - warmupMs) / durationMs) * (endX - warmupX),
  }));

  const label = ({ kind, atMs, x }: StripStrike): StripLabel => {
    const text = formatClock(atMs - warmupMs);
    const colons = text.split(":").length - 1;
    const w = Math.ceil((colons * COLON + (text.length - colons) * DIGIT) * fontScale);
    // The outer labels line up with their strikes; interval labels sit centred under theirs.
    const left = kind === "start" ? x - 1 : kind === "end" ? x + 1 - w : x - w / 2;
    return { kind, text, left, width: w };
  };

  const all = strikes.map(label);
  const last = all.find((l) => l.kind === "end");
  const intervals = all.filter((l) => l.kind === "interval").length;
  const labels: StripLabel[] = [];
  for (const l of all) {
    const previous = labels.at(-1);
    const clear =
      l.left >= 0 &&
      l.left + l.width <= width &&
      (!previous || l.left >= previous.left + previous.width + LABEL_GAP) &&
      (!last || l.left + l.width + LABEL_GAP <= last.left);
    if (l.kind !== "interval" || (intervals <= MAX_INTERVAL_LABELS && clear)) labels.push(l);
  }
  return { startX, warmupX, endX, strikes, labels };
}
