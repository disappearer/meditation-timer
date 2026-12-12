// TEMPORARY session test screen (README step 3): drives the audio engine with a fixed short
// setup so it can be checked on the phone. Replaced by the real screens in step 4.
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useEffect, useRef, useState } from "react";
import { Button, ScrollView, StyleSheet, Text, View } from "react-native";

import { SessionEngine, type EngineSnapshot, type SessionSetup } from "@/audio/engine";

const KEEP_AWAKE_TAG = "session-test";

// 10 s warm-up, 3 min meditation, an interval bell every minute.
function testSetup(withAmbient: boolean): SessionSetup {
  return {
    timer: {
      warmupSec: 10,
      durationSec: 180,
      startBell: "test-bell",
      intervalBells: { mode: "every", everySec: 60 },
      intervalBell: "test-bell",
      endBell: "test-bell",
    },
    ambient: withAmbient ? "test-ambient" : null,
    gains: { start: 1, interval: 0.6, ambient: 0.5, end: 1 },
  };
}

function formatMs(ms: number): string {
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export default function SessionTestScreen() {
  const [withAmbient, setWithAmbient] = useState(true);
  const [snap, setSnap] = useState<EngineSnapshot | null>(null);
  const engine = useRef<SessionEngine | null>(null);

  useEffect(() => {
    // Keep the screen on while the app is open. Deactivating can fail if the activity is
    // already gone (seen when swiping the app away); that's harmless.
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
      engine.current?.dispose();
    };
  }, []);

  const start = async () => {
    engine.current?.dispose();
    const e = new SessionEngine(testSetup(withAmbient));
    engine.current = e;
    e.subscribe(setSnap);
    await e.start();
  };

  const e = engine.current;
  const phase = snap?.state.phase;
  const clock = snap?.clock;
  const result = snap?.state.result;
  const idle = !phase || phase === "finished" || phase === "cancelled";

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Session test</Text>
      <Text style={styles.note}>10 s warm-up, 3 min, a bell every minute</Text>

      <Text style={styles.phase}>
        {phase ?? "not started"}
        {clock?.paused ? " (paused)" : ""}
      </Text>
      {clock && (
        <Text style={styles.clock}>
          {clock.overtimeMs > 0 ? `+${formatMs(clock.overtimeMs)}` : formatMs(clock.remainingMs)}
        </Text>
      )}

      {idle && (
        <>
          <Button
            title={withAmbient ? "Ambient: test noise (tap to switch)" : "Ambient: none (tap to switch)"}
            onPress={() => setWithAmbient(!withAmbient)}
          />
          <View style={styles.gap} />
          <Button title="Start session" onPress={start} />
        </>
      )}

      {(phase === "warmup" || phase === "running" || phase === "overtime") && (
        <>
          <Button
            title={clock?.paused ? "Resume" : "Pause"}
            onPress={() => (clock?.paused ? e?.resume() : e?.pause())}
          />
          <View style={styles.gap} />
          {phase === "overtime" ? (
            <Button title="Finish" onPress={() => e?.finish()} />
          ) : (
            <Button title="Stop" onPress={() => e?.stop()} />
          )}
        </>
      )}

      {phase === "confirmStop" && (
        <>
          <Text style={styles.note}>Keep the time meditated so far?</Text>
          <Button title="Keep" onPress={() => e?.keep()} />
          <View style={styles.gap} />
          <Button title="Discard" onPress={() => e?.discard()} />
          <View style={styles.gap} />
          <Button title="Back to session" onPress={() => e?.resume()} />
        </>
      )}

      {phase === "summary" && (
        <>
          <Text style={styles.note}>Count the overtime?</Text>
          <Button title="Yes" onPress={() => e?.confirm(true)} />
          <View style={styles.gap} />
          <Button title="No" onPress={() => e?.confirm(false)} />
        </>
      )}

      {phase === "finished" && result && (
        <Text style={styles.result}>
          Saved: {formatMs(result.meditatedMs)} / {formatMs(result.plannedMs)}
          {result.partial ? " (partial)" : ""}
          {result.overtimeMs > 0 ? `, overtime +${formatMs(result.overtimeMs)}` : ""}
        </Text>
      )}
      {phase === "cancelled" && <Text style={styles.result}>Nothing saved</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 48 },
  title: { fontSize: 22, fontWeight: "600" },
  note: { marginVertical: 12, color: "#555" },
  phase: { marginTop: 24, fontSize: 16, fontWeight: "600" },
  clock: { fontSize: 56, fontVariant: ["tabular-nums"], marginVertical: 16 },
  gap: { height: 12 },
  result: { marginTop: 24, fontSize: 16 },
});
