import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { formatClock, formatDuration } from "@/core/format";
import { dailyTotals, summarize, type SessionRecord } from "@/core/stats";
import { deleteSession, useSessions } from "@/data/sessions";
import { DailyChart } from "@/stats/DailyChart";
import { formatDay, formatTime } from "@/stats/dates";
import { Button, Chip, IconButton, SectionLabel } from "@/ui/controls";
import { Sheet } from "@/ui/overlays";
import { color, space, type } from "@/ui/theme";

const RANGES = [7, 30];

export default function StatsScreen() {
  const insets = useSafeAreaInsets();
  const sessions = useSessions();
  const [opened, setOpened] = useState<SessionRecord | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const close = () => setSheetVisible(false);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.appBar}>
        <IconButton icon="arrow-left" label="Back" onPress={() => router.back()} />
        <Text style={[type.title, styles.text]} accessibilityRole="header">
          Statistics
        </Text>
      </View>

      <FlatList
        data={sessions}
        keyExtractor={(s) => String(s.id)}
        renderItem={({ item }) => (
          <SessionRow
            session={item}
            onPress={() => {
              setOpened(item);
              setSheetVisible(true);
            }}
          />
        )}
        ListHeaderComponent={sessions.length > 0 ? <Overview sessions={sessions} /> : undefined}
        ListEmptyComponent={
          <Text style={[type.body, styles.empty]}>
            No sessions yet. Every session you finish, or stop early and keep, is listed here.
          </Text>
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + space.xl }}
      />

      <Sheet visible={sheetVisible} onClose={close} title={opened ? formatDay(new Date(opened.startedAt)) : ""}>
        {opened && (
          <>
            <Fact label="Started" value={formatTime(new Date(opened.startedAt))} />
            <Fact
              label={opened.partial ? "Meditated, stopped early" : "Meditated"}
              value={opened.partial ? `${formatClock(opened.meditatedMs)} / ${formatClock(opened.plannedMs)}` : formatClock(opened.meditatedMs)}
            />
            {opened.overtimeMs > 0 && <Fact label="Overtime" value={`+${formatClock(opened.overtimeMs)}`} />}
            <View style={styles.delete}>
              <Button
                label="Delete session"
                icon="delete-outline"
                variant="outlined"
                onPress={() => {
                  deleteSession(opened.id);
                  close();
                }}
              />
            </View>
          </>
        )}
      </Sheet>
    </View>
  );
}

function Overview({ sessions }: { sessions: SessionRecord[] }) {
  const [now] = useState(() => Date.now());
  const [range, setRange] = useState(RANGES[0]);
  const stats = summarize(sessions, now);

  return (
    <>
      <View style={styles.chart}>
        <View style={styles.ranges}>
          {RANGES.map((days) => (
            <Chip key={days} label={`${days} days`} selected={days === range} onPress={() => setRange(days)} />
          ))}
        </View>
        {/* A new range starts with today selected again. */}
        <DailyChart key={range} days={dailyTotals(sessions, now, range)} />
      </View>

      <View style={styles.facts}>
        <Fact label="Total time" value={formatDuration(stats.totalMs)} />
        <Fact label="Sessions" value={String(stats.count)} />
        <Fact label="Average session" value={formatDuration(stats.averageMs)} />
        <Fact label="Current streak" value={days(stats.currentStreak)} />
        <Fact label="Longest streak" value={days(stats.longestStreak)} />
      </View>

      <SectionLabel>History</SectionLabel>
    </>
  );
}

/** A row that only states something; unlike a ListRow it can't be pressed. */
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[type.bodySmall, styles.dim]}>{label}</Text>
      <Text style={[type.body, styles.value]}>{value}</Text>
    </View>
  );
}

function SessionRow({ session, onPress }: { session: SessionRecord; onPress: () => void }) {
  const started = new Date(session.startedAt);
  const { partial, overtimeMs } = session;
  const meditated = formatClock(session.meditatedMs);
  const spoken = [
    `${formatDay(started)}, ${formatTime(started)}`,
    partial ? `${meditated} of ${formatClock(session.plannedMs)}, stopped early` : meditated,
    overtimeMs > 0 ? `plus ${formatClock(overtimeMs)} overtime` : null,
  ];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken.filter(Boolean).join(", ")}
      accessibilityHint="Opens the session, where it can be deleted"
      onPress={onPress}
      android_ripple={{ color: "#ffffff14" }}
      style={styles.session}
    >
      <View>
        <Text style={[type.body, styles.text]}>{formatDay(started)}</Text>
        <Text style={[type.bodySmall, styles.dim]}>{formatTime(started)}</Text>
      </View>
      <Text style={[type.body, styles.value]}>
        {meditated}
        {partial && <Text style={styles.dim}>{` / ${formatClock(session.plannedMs)}`}</Text>}
        {overtimeMs > 0 && <Text style={styles.overtime}>{`  +${formatClock(overtimeMs)}`}</Text>}
      </Text>
    </Pressable>
  );
}

function days(n: number): string {
  return `${n} ${n === 1 ? "day" : "days"}`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ground },
  appBar: { height: 64, flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.xs },
  text: { color: color.text },
  dim: { color: color.textDim },
  value: { color: color.text, fontVariant: ["tabular-nums"], flexShrink: 1, textAlign: "right" },
  overtime: { color: color.patina },
  empty: { color: color.textDim, lineHeight: 24, paddingHorizontal: space.lg, paddingTop: space.lg },
  chart: { paddingHorizontal: space.lg, paddingTop: space.sm },
  ranges: { flexDirection: "row", gap: space.sm, marginBottom: space.lg },
  facts: { marginTop: space.lg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.seam },
  fact: {
    minHeight: 48,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.seam,
  },
  session: {
    minHeight: 64,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.seam,
  },
  delete: { paddingHorizontal: space.lg, paddingTop: space.lg },
});
