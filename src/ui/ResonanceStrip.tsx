import { useState } from "react";
import { PixelRatio, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { formatClock } from "@/core/format";
import { buildSchedule, type BellEvent, type TimerSettings } from "@/core/schedule";
import { layoutStrip, type StripStrike } from "@/core/strip";

import { color, type } from "./theme";

const BASELINE = 44;
const LABEL_TOP = BASELINE + 8;
/** Strike height by bell kind: the ending bell is the tallest, interval bells the smallest. */
const STRIKE = { start: 36, interval: 22, end: 44 } as const;
const INK = { start: color.bronze, interval: color.patina, end: color.ash } as const;
const TAIL_LENGTH = { start: 110, interval: 80, end: 0 } as const;
/** Space left between a tail and the next strike. */
const TAIL_GAP = 6;
/** The curve is drawn in columns of whole pixels, so that they join without seams. */
const COLUMN = 3 / PixelRatio.get();
const LINE = 1.25;

/**
 * The session drawn as the sound it will make: a dashed warm-up, then a baseline with every bell
 * as a strike that decays into a curved tail. Line weight and doubling tell the bells apart.
 */
export function ResonanceStrip({ timer }: { timer: TimerSettings }) {
  const [width, setWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const { startX, warmupX, endX, strikes, labels } = layoutStrip(timer, width, fontScale);

  return (
    <View
      style={{ height: LABEL_TOP + 20 * fontScale }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={describe(timer)}
    >
      {width > 0 && (
        <>
          <Dashes from={startX} to={warmupX} />
          <View style={[styles.baseline, { left: warmupX, width: endX - warmupX }]} />
          {!timer.endBell && <View style={[styles.cap, { left: endX - 1 }]} />}
          {strikes.map((strike, i) => (
            <Strike
              key={`${strike.kind}-${strike.atMs}`}
              strike={strike}
              room={(strikes[i + 1]?.x ?? endX) - strike.x - TAIL_GAP}
            />
          ))}
          {labels.map((label) => (
            <Text
              key={`label-${label.kind}-${label.text}`}
              numberOfLines={1}
              style={[
                type.labelSmall,
                styles.label,
                label.kind === "end"
                  ? { right: width - label.left - label.width, textAlign: "right" }
                  : label.kind === "start"
                    ? { left: label.left }
                    : { left: label.left, width: label.width, textAlign: "center" },
              ]}
            >
              {label.text}
            </Text>
          ))}
        </>
      )}
    </View>
  );
}

function Strike({ strike, room }: { strike: StripStrike; room: number }) {
  const { kind, x } = strike;
  const h = STRIKE[kind];
  const top = BASELINE + 1 - h;
  const ink = { backgroundColor: INK[kind] };
  return (
    <>
      <Tail left={x} height={h} length={Math.min(TAIL_LENGTH[kind], room)} ink={INK[kind]} />
      {/* The ending bell is drawn doubled; the others as single lines of different weight. */}
      {kind === "end" ? (
        <>
          <View style={[styles.strike, ink, { left: x - 4, top, height: h, width: 2 }]} />
          <View style={[styles.strike, ink, { left: x - 1, top, height: h, width: 2 }]} />
        </>
      ) : (
        <View style={[styles.strike, ink, { left: x - 1, top, height: h, width: kind === "start" ? 3 : 2 }]} />
      )}
    </>
  );
}

/** One thin line falling from the top of the strike to the baseline, like a bell dying away. */
function Tail({ left, height, length, ink }: { left: number; height: number; length: number; ink: string }) {
  const columns = Math.max(0, Math.floor(length / COLUMN));
  const y = (i: number) => {
    const t = i / columns;
    return height * Math.exp(-4 * t) * (1 - t);
  };
  return (
    <>
      {Array.from({ length: columns }, (_, i) => (
        <View
          key={i}
          style={[
            styles.tail,
            {
              left: left + i * COLUMN,
              top: BASELINE + 1 - y(i),
              height: Math.max(LINE, y(i) - y(i + 1) + LINE / 2),
              backgroundColor: ink,
            },
          ]}
        />
      ))}
    </>
  );
}

function Dashes({ from, to }: { from: number; to: number }) {
  const count = Math.max(0, Math.floor((to - from) / 6));
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.dash, { left: from + i * 6 }]} />
      ))}
    </>
  );
}

function describe(timer: TimerSettings): string {
  const warmupMs = timer.warmupSec * 1000;
  const at = (e: BellEvent) => formatClock(e.atMs - warmupMs);
  const names = { start: "starting bell", interval: "interval bell", end: "ending bell" };
  const parts = buildSchedule(timer).map((e) => `${names[e.kind]} at ${at(e)}`);
  return parts.length ? `Session bells: ${parts.join(", ")}` : "No bells in this session";
}

const styles = StyleSheet.create({
  baseline: { position: "absolute", top: BASELINE, height: 1, backgroundColor: color.seam },
  cap: { position: "absolute", top: BASELINE - 8, width: 2, height: 9, backgroundColor: color.textDim },
  dash: { position: "absolute", top: BASELINE, width: 3, height: 1, backgroundColor: color.textDim },
  strike: { position: "absolute" },
  tail: { position: "absolute", width: COLUMN },
  label: { position: "absolute", top: LABEL_TOP, color: color.textDim },
});
