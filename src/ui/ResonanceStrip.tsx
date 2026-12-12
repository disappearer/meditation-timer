import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { formatClock } from "@/core/format";
import { buildSchedule, type BellEvent, type TimerSettings } from "@/core/schedule";

import { color, type } from "./theme";

const HEIGHT = 56;
const BASELINE = 44;
/** Strike height by bell kind: the ending bell is the tallest, interval bells the smallest. */
const STRIKE = { start: 36, interval: 22, end: 44 } as const;
const INK = { start: color.bronze, interval: color.patina, end: color.ash } as const;
const TAIL_BARS = 9;
const TAIL_STEP = 5;
const EDGE = 4;
const MAX_LABELS = 6;

/**
 * The session drawn as the sound it will make: a dashed warm-up, then a baseline with every bell
 * as a strike that decays into a tail. Line weight and doubling tell the bells apart.
 */
export function ResonanceStrip({ timer }: { timer: TimerSettings }) {
  const [width, setWidth] = useState(0);
  const totalMs = (timer.warmupSec + timer.durationSec) * 1000;
  const warmupMs = timer.warmupSec * 1000;
  const events = buildSchedule(timer);
  const span = Math.max(0, width - EDGE * 2);
  const x = (ms: number) => EDGE + (totalMs > 0 ? (ms / totalMs) * span : 0);
  const warmupX = x(warmupMs);
  const endX = x(totalMs);
  const showLabels = events.length <= MAX_LABELS;

  return (
    <View
      style={styles.wrap}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={describe(timer, events)}
    >
      {width > 0 && (
        <>
          {timer.warmupSec > 0 && <Dashes from={EDGE} to={warmupX} />}
          <View style={[styles.baseline, { left: warmupX, width: Math.max(0, endX - warmupX) }]} />
          {!timer.endBell && <View style={[styles.cap, { left: endX - 1 }]} />}
          {events.map((event, i) => {
            const next = events[i + 1];
            const room = (next ? x(next.atMs) : endX) - x(event.atMs) - 6;
            return <Strike key={`${event.kind}-${event.atMs}`} event={event} left={x(event.atMs)} room={room} />;
          })}
        </>
      )}
      {width > 0 && showLabels && (
        <View style={styles.labels} importantForAccessibility="no-hide-descendants">
          {events.map((event) => (
            <Text
              key={`label-${event.kind}-${event.atMs}`}
              style={[type.labelSmall, styles.label, labelPosition(x(event.atMs), width)]}
            >
              {formatClock(event.atMs - warmupMs)}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

function Strike({ event, left, room }: { event: BellEvent; left: number; room: number }) {
  const h = STRIKE[event.kind];
  const ink = INK[event.kind];
  const bars = Math.max(0, Math.min(TAIL_BARS, Math.floor(room / TAIL_STEP)));
  return (
    <>
      {/* The ending bell is drawn doubled; the others as single lines of different weight. */}
      {event.kind === "end" ? (
        <>
          <View style={[styles.strike, { left: left - 4, height: h, width: 2, backgroundColor: ink }]} />
          <View style={[styles.strike, { left: left - 1, height: h, width: 2, backgroundColor: ink }]} />
        </>
      ) : (
        <View
          style={[
            styles.strike,
            { left: left - 1, height: h, width: event.kind === "start" ? 3 : 2, backgroundColor: ink },
          ]}
        />
      )}
      {Array.from({ length: bars }, (_, i) => {
        const tail = h * 0.62 * Math.pow(0.68, i + 1);
        return (
          <View
            key={i}
            style={[
              styles.strike,
              { left: left + (i + 1) * TAIL_STEP, height: Math.max(1, tail), width: 1.5, backgroundColor: ink },
              { opacity: 0.85 - i * 0.07 },
            ]}
          />
        );
      })}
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

function labelPosition(at: number, width: number) {
  const w = 44;
  const left = Math.min(Math.max(0, at - w / 2), width - w);
  return { left, width: w };
}

function describe(timer: TimerSettings, events: BellEvent[]): string {
  const warmupMs = timer.warmupSec * 1000;
  const at = (e: BellEvent) => formatClock(e.atMs - warmupMs);
  const parts = events.map((e) =>
    e.kind === "start" ? `starting bell at ${at(e)}` : e.kind === "end" ? `ending bell at ${at(e)}` : `interval bell at ${at(e)}`,
  );
  return parts.length ? `Session bells: ${parts.join(", ")}` : "No bells in this session";
}

const styles = StyleSheet.create({
  wrap: { height: HEIGHT + 20 },
  baseline: { position: "absolute", top: BASELINE, height: 1, backgroundColor: color.seam },
  cap: { position: "absolute", top: BASELINE - 8, width: 2, height: 9, backgroundColor: color.textDim },
  dash: { position: "absolute", top: BASELINE, width: 3, height: 1, backgroundColor: color.textDim },
  strike: { position: "absolute", bottom: HEIGHT + 20 - BASELINE - 1 },
  labels: { position: "absolute", left: 0, right: 0, top: BASELINE + 8 },
  label: { position: "absolute", color: color.textDim, textAlign: "center" },
});
