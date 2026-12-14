import { useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from "react-native";

import { formatDuration } from "@/core/format";
import type { DayTotal } from "@/core/stats";
import { color, space, type } from "@/ui/theme";

import { formatDay, formatDayShort, formatWeekday } from "./dates";

const HEIGHT = 120;
/** Any meditation at all leaves a visible mark. */
const MIN_BAR = 3;
const MAX_BAR_WIDTH = 12;
const BAR_GAP = 2;
const LABEL_WIDTH = 56;

/** Time meditated per day, one bar a day. Touching or sliding over it picks the day named above it. */
export function DailyChart({ days }: { days: DayTotal[] }) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(days.length - 1);
  const { fontScale } = useWindowDimensions();
  const max = Math.max(...days.map((d) => d.totalMs));
  const day = days[selected];
  const column = width / days.length;

  const pick = (e: GestureResponderEvent) => {
    if (column === 0) return;
    setSelected(clamp(Math.floor(e.nativeEvent.locationX / column), 0, days.length - 1));
  };
  // A week names every day; longer ranges name one day a week, counted back from today.
  const weekly = days.length > 7;
  const labelled = days.map((d, i) => ({ ...d, i })).filter(({ i }) => !weekly || (days.length - 1 - i) % 7 === 0);
  const labelWidth = weekly ? LABEL_WIDTH * fontScale : column;

  return (
    <View>
      <View style={styles.reading} importantForAccessibility="no-hide-descendants">
        <Text style={[type.bodySmall, styles.dim]}>{formatDay(day.date)}</Text>
        <Text style={[type.body, styles.value]}>{formatDuration(day.totalMs)}</Text>
      </View>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={pick}
        onResponderMove={pick}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`Time per day, last ${days.length} days`}
        accessibilityValue={{ text: `${formatDay(day.date)}, ${formatDuration(day.totalMs)}` }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => {
          const step = e.nativeEvent.actionName === "increment" ? 1 : -1;
          setSelected((i) => clamp(i + step, 0, days.length - 1));
        }}
      >
        <View pointerEvents="none">
          <View style={styles.plot}>
            {days.map((d, i) => (
              <View key={d.date.getTime()} style={styles.column}>
                {d.totalMs > 0 && (
                  <View
                    style={[
                      styles.bar,
                      { width: Math.min(MAX_BAR_WIDTH, column - BAR_GAP), height: Math.max(MIN_BAR, (d.totalMs / max) * HEIGHT) },
                      i === selected && styles.barSelected,
                    ]}
                  />
                )}
              </View>
            ))}
          </View>
          <View style={{ height: 20 * fontScale }}>
            {width > 0 &&
              labelled.map(({ date, i }) => (
                <Text
                  key={date.getTime()}
                  numberOfLines={1}
                  style={[
                    type.labelSmall,
                    styles.label,
                    { width: labelWidth, left: clamp((i + 0.5) * column - labelWidth / 2, 0, width - labelWidth) },
                    // The outer labels are held inside the edges, so they line up with their bars there.
                    weekly && (i + 0.5) * column < labelWidth / 2 && { textAlign: "left" },
                    weekly && i === days.length - 1 && { textAlign: "right" },
                    i === selected && styles.labelSelected,
                  ]}
                >
                  {weekly ? formatDayShort(date) : formatWeekday(date)}
                </Text>
              ))}
          </View>
        </View>
      </View>
    </View>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

const styles = StyleSheet.create({
  reading: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: space.md },
  dim: { color: color.textDim },
  value: { color: color.text, fontVariant: ["tabular-nums"] },
  plot: { height: HEIGHT + 1, flexDirection: "row", borderBottomWidth: 1, borderBottomColor: color.seam },
  column: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  bar: { backgroundColor: color.patina, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  barSelected: { backgroundColor: color.onPatinaContainer },
  label: { position: "absolute", top: space.sm - 2, color: color.textDim, textAlign: "center" },
  labelSelected: { color: color.text },
});
