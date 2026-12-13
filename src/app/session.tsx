import { Redirect, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useEffectEvent, useState } from "react";
import { BackHandler, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { SessionEngine } from "@/audio/engine";
import { currentSession, endSession, useSessionSnapshot } from "@/audio/session-store";
import { formatClock } from "@/core/format";
import type { SessionClock, SessionState } from "@/core/session";
import { Button } from "@/ui/controls";
import { Dialog } from "@/ui/overlays";
import { color, space, type } from "@/ui/theme";

function leave() {
  endSession();
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

export default function SessionScreen() {
  const engine = currentSession();
  // After a reload there is no session to show.
  if (!engine) return <Redirect href="/" />;
  return <Session engine={engine} />;
}

function Session({ engine }: { engine: SessionEngine }) {
  const insets = useSafeAreaInsets();
  const snap = useSessionSnapshot(engine);
  const phase = snap?.state.phase;

  // Android Back acts like Stop while the session runs; it never just drops the session.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      // The summary handles Back itself.
      if (phase === "summary" || phase === "finished") return false;
      if (phase === "warmup" || phase === "running" || phase === "overtime") engine.stop();
      return true;
    });
    return () => sub.remove();
  }, [engine, phase]);

  useEffect(() => {
    if (phase === "cancelled") leave();
  }, [phase]);

  if (!snap) return <View style={styles.screen} />;
  const { state, clock } = snap;

  if (phase === "summary" || phase === "finished") {
    return <Summary engine={engine} state={state} clock={clock} />;
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + space.md }]}>
      {/* The time alone: the white status bar icons would outshine it. */}
      <StatusBar hidden />
      <View style={styles.center}>
        <TimeDisplay clock={clock} />
      </View>

      <View style={[styles.controls, styles.sessionControls]}>
        {clock.phase === "overtime" ? (
          <Button label="Finish" icon="check" size="large" onPress={() => engine.finish()} />
        ) : (
          <View style={styles.controlRow}>
            <Button
              label={clock.paused ? "Resume" : "Pause"}
              icon={clock.paused ? "play" : "pause"}
              variant="quietTonal"
              onPress={() => (clock.paused ? engine.resume() : engine.pause())}
              style={styles.grow}
            />
            <Button label="Stop" icon="stop" variant="quietOutlined" onPress={() => engine.stop()} style={styles.grow} />
          </View>
        )}
      </View>

      <StopDialog engine={engine} state={state} clock={clock} />
    </View>
  );
}

/** The time alone: enormous and dim. Warm-up counts down its own seconds; overtime counts up. */
function TimeDisplay({ clock }: { clock: SessionClock }) {
  const overtime = clock.phase === "overtime";
  const note =
    clock.phase === "warmup" ? "warm-up" : overtime ? "overtime" : clock.paused || clock.phase === "confirmStop" ? "paused" : " ";
  return (
    <View accessible accessibilityLiveRegion="none" accessibilityLabel={`${note.trim()} ${formatClock(overtime ? clock.overtimeMs : clock.remainingMs)}`}>
      <Text
        style={[type.timeRunning, styles.time, overtime && styles.overtime, clock.phase === "warmup" && styles.warmup]}
        adjustsFontSizeToFit
        numberOfLines={1}
      >
        {overtime ? `+${formatClock(clock.overtimeMs)}` : formatClock(clock.remainingMs)}
      </Text>
      <Text style={[type.label, styles.note]}>{note}</Text>
    </View>
  );
}

function StopDialog({ engine, state, clock }: { engine: SessionEngine; state: SessionState; clock: SessionClock }) {
  const meditated = Math.max(0, clock.elapsedMs - state.timing.warmupSec * 1000);
  const planned = state.timing.durationSec * 1000;
  return (
    <Dialog
      visible={state.phase === "confirmStop"}
      onDismiss={() => engine.resume()}
      title="Stop the session?"
      body={`You've meditated ${formatClock(meditated)} of ${formatClock(planned)}. Keep it as a session, or discard it?`}
      actions={
        <>
          <Button label={`Keep ${formatClock(meditated)}`} onPress={() => engine.keep()} />
          <Button label="Continue meditating" variant="tonal" onPress={() => engine.resume()} />
          {/* Discard stands apart from the safe choices. */}
          <View style={styles.isolate} />
          <Button label="Discard" variant="outlined" onPress={() => engine.discard()} />
        </>
      }
    />
  );
}

function Summary({ engine, state, clock }: { engine: SessionEngine; state: SessionState; clock: SessionClock }) {
  const insets = useSafeAreaInsets();
  const [countOvertime, setCountOvertime] = useState(true);
  const askOvertime = clock.overtimeMs > 0;
  const result = state.result;
  const planned = state.timing.durationSec * 1000;
  const partial = result?.partial ?? false;
  // Until Done there is no result yet, and the total follows the overtime switch. Afterwards the
  // same total stays up while the screen fades out.
  const meditated = result ? result.meditatedMs + result.overtimeMs : planned + (countOvertime ? clock.overtimeMs : 0);

  const done = () => {
    if (state.phase === "summary") engine.confirm(askOvertime ? countOvertime : false);
    leave();
  };

  const onBack = useEffectEvent(() => {
    done();
    return true;
  });
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => onBack());
    return () => sub.remove();
  }, []);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.md }]}>
      <View style={styles.summaryBody}>
        <Text style={[type.headline, { color: color.text }]} accessibilityRole="header">
          {partial ? "Stopped early" : "Session complete"}
        </Text>
        <Text style={[type.timeSetup, styles.summaryTime]}>
          {formatClock(meditated)}
          {partial && <Text style={styles.summaryPlanned}>{` / ${formatClock(planned)}`}</Text>}
        </Text>
        <Text style={[type.bodySmall, { color: color.textDim }]}>meditated</Text>

        {askOvertime && (
          <View style={styles.overtimeRow}>
            <View style={styles.grow}>
              <Text style={[type.body, { color: color.text }]}>Count the overtime</Text>
              <Text style={[type.bodySmall, styles.overtimeValue]}>{`+${formatClock(clock.overtimeMs)}`}</Text>
            </View>
            <Switch
              value={countOvertime}
              onValueChange={setCountOvertime}
              trackColor={{ false: color.track, true: color.patinaContainer }}
              thumbColor={countOvertime ? color.patina : color.text}
              accessibilityLabel={`Count the overtime, ${formatClock(clock.overtimeMs)}`}
            />
          </View>
        )}
      </View>
      <View style={styles.controls}>
        <Button label="Done" size="large" onPress={done} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ground },
  center: { flex: 1, justifyContent: "center", paddingHorizontal: space.lg },
  time: { color: color.timeRunning, textAlign: "center" },
  warmup: { color: color.textDim },
  overtime: { color: color.patina },
  note: { color: color.textDim, textAlign: "center", marginTop: space.sm },
  controls: { paddingHorizontal: space.lg },
  // Finish is the tallest control: keeping its height in every phase keeps the time still.
  sessionControls: { minHeight: 64, justifyContent: "flex-end" },
  controlRow: { flexDirection: "row", gap: space.md },
  grow: { flex: 1 },
  isolate: { height: space.md },
  summaryBody: { flex: 1, paddingHorizontal: space.lg },
  summaryTime: { color: color.text, marginTop: space.xl },
  summaryPlanned: { color: color.textDim, fontSize: 32 },
  overtimeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    marginTop: space.xl,
    paddingVertical: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: color.seam,
  },
  overtimeValue: { color: color.patina, fontVariant: ["tabular-nums"] },
});
