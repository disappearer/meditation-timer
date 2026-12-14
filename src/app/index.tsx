import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { startSession } from "@/audio/session-store";
import { AMBIENT_SOUNDS, BELL_SOUNDS } from "@/audio/sounds";
import { formatClock, formatWarmup } from "@/core/format";
import { matchingPreset } from "@/core/presets";
import { usePresets } from "@/data/presets";
import { InterruptionNotice } from "@/setup/InterruptionNotice";
import { PresetsSheet } from "@/setup/presets";
import {
  AmbientSheet,
  BellsSheet,
  DurationSheet,
  IntervalSheet,
  VolumeSheet,
  WarmupSheet,
  intervalLabel,
  soundLabel,
} from "@/setup/sheets";
import { useSetup } from "@/setup/store";
import { Button, IconButton, ListRow } from "@/ui/controls";
import { ResonanceStrip } from "@/ui/ResonanceStrip";
import { color, space, type } from "@/ui/theme";

type SheetName = "duration" | "warmup" | "ambient" | "interval" | "bells" | "volume" | "presets";

/** Keeps a name in one piece, so that a row value wraps between names rather than inside one. */
const unbroken = (name: string) => name.replaceAll(" ", "\u00A0");

export default function SetupScreen() {
  const insets = useSafeAreaInsets();
  const setup = useSetup();
  const { timer } = setup;
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const preset = matchingPreset(usePresets(), setup);
  const close = () => setSheet(null);

  const start = () => {
    startSession(setup);
    router.push("/session");
  };

  const bells = `${soundLabel(BELL_SOUNDS, timer.startBell)} / ${unbroken(soundLabel(BELL_SOUNDS, timer.endBell))}`;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.appBar}>
        <Text style={[type.title, styles.appTitle]} accessibilityRole="header" numberOfLines={1}>
          {preset?.name ?? "Meditation"}
        </Text>
        <IconButton icon="bookmark-outline" label="Presets" onPress={() => setSheet("presets")} />
        <IconButton icon="chart-bar" label="Statistics" onPress={() => router.push("/stats")} />
        <IconButton icon="volume-high" label="Volume" onPress={() => setSheet("volume")} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          onPress={() => setSheet("duration")}
          accessibilityRole="button"
          accessibilityLabel={`Meditation length ${Math.round(timer.durationSec / 60)} minutes`}
          accessibilityHint="Opens a sheet to change it"
          style={styles.timeBlock}
        >
          <Text style={[type.timeSetup, styles.time]}>{formatClock(timer.durationSec * 1000)}</Text>
          <Text style={[type.bodySmall, styles.timeNote]}>
            {timer.warmupSec > 0 ? `after a ${formatWarmup(timer.warmupSec)} warm-up` : "no warm-up"}
          </Text>
        </Pressable>

        <View style={styles.strip}>
          <ResonanceStrip timer={timer} />
        </View>

        <View style={styles.rows}>
          <ListRow label="Meditation" value={`${Math.round(timer.durationSec / 60)} min`} onPress={() => setSheet("duration")} />
          <ListRow label="Warm-up" value={formatWarmup(timer.warmupSec)} onPress={() => setSheet("warmup")} />
          <ListRow label="Ambient sound" value={soundLabel(AMBIENT_SOUNDS, setup.ambient)} onPress={() => setSheet("ambient")} />
          <ListRow
            label="Interval bells"
            value={intervalLabel(timer.intervalBells, timer.intervalBell)}
            onPress={() => setSheet("interval")}
          />
          <ListRow label="Starting / ending bell" value={bells} onPress={() => setSheet("bells")} />
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>
        <InterruptionNotice />
        <Button label="Start" icon="play" size="large" onPress={start} />
      </View>

      <DurationSheet visible={sheet === "duration"} onClose={close} />
      <WarmupSheet visible={sheet === "warmup"} onClose={close} />
      <AmbientSheet visible={sheet === "ambient"} onClose={close} />
      <IntervalSheet visible={sheet === "interval"} onClose={close} />
      <BellsSheet visible={sheet === "bells"} onClose={close} />
      <PresetsSheet visible={sheet === "presets"} onClose={close} />
      <VolumeSheet visible={sheet === "volume"} onClose={close} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ground },
  appBar: { height: 64, flexDirection: "row", alignItems: "center", paddingLeft: space.lg, paddingRight: space.xs },
  appTitle: { color: color.text, flex: 1 },
  content: { paddingBottom: space.xl },
  timeBlock: { paddingHorizontal: space.lg, paddingTop: space.lg },
  time: { color: color.text },
  timeNote: { color: color.textDim },
  strip: { paddingHorizontal: space.lg, marginTop: space.xl },
  rows: { marginTop: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.seam },
  footer: { paddingHorizontal: space.lg, paddingTop: space.sm, backgroundColor: color.ground },
});
