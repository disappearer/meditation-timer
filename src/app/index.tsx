// TEMPORARY spike screen (README step 1): checks that audio and JS timers
// keep working with the screen locked. Replaced by the real setup screen in step 4.
import Slider from "@react-native-community/slider";
import { Asset } from "expo-asset";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import { useKeepAwake } from "expo-keep-awake";
import { useEffect, useRef, useState } from "react";
import { Button, ScrollView, StyleSheet, Text, View } from "react-native";
import { VolumeManager } from "react-native-volume-manager";

const ambientSource = require("../../assets/sounds/test-ambient.mp3");
const bellSource = require("../../assets/sounds/test-bell.mp3");
// Played instead of ambient sound set to none: keeps the audio clock and the service alive.
const silenceSource = require("../../assets/sounds/silence.mp3");

const BELL_DELAY_MS = 60_000;

function stamp() {
  return new Date().toLocaleTimeString();
}

export default function SpikeScreen() {
  useKeepAwake();

  // Status updates come from a native coroutine loop, which may keep running while locked.
  const ambient = useAudioPlayer(ambientSource, { updateInterval: 250 });
  const bell = useAudioPlayer(bellSource);

  const [ambientOn, setAmbientOn] = useState(false);
  const [silent, setSilent] = useState(false);
  const [deviceVolume, setDeviceVolume] = useState(0.5);
  const [log, setLog] = useState<string[]>([]);
  const bellTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const statusBell = useRef<{ remove: () => void } | null>(null);
  const clock = useRef({ updates: 0, lastAt: 0, lastKey: "", recoveries: 0 });
  // The source the loop should be playing, or null when stopped. Used to restart after an error.
  const loopUri = useRef<string | null>(null);
  // In a dev build, bundled sounds stream from the dev server, which drops while the phone is
  // locked. Copy them to the phone first so the test matches a release APK.
  const [local, setLocal] = useState<{ ambient: string; bell: string; silence: string } | null>(null);

  const addLog = (line: string) => setLog((l) => [`${stamp()}  ${line}`, ...l].slice(0, 30));

  // Spike only: this effect sets ambient.loop. The real engine (step 3) creates its players
  // outside React, so it won't need this.
  // eslint-disable-next-line react-hooks/immutability
  useEffect(() => {
    setAudioModeAsync({
      shouldPlayInBackground: true,
      interruptionMode: "doNotMix",
      playsInSilentMode: true,
    }).then(() => addLog("audio mode set"));

    VolumeManager.getVolume().then((r) => setDeviceVolume(r.volume));
    const sub = VolumeManager.addVolumeListener((r) => setDeviceVolume(r.volume));
    // expo-audio has no loop option on useAudioPlayer; setting the property is its documented API.
    // eslint-disable-next-line react-hooks/immutability
    ambient.loop = true;

    Asset.loadAsync([ambientSource, bellSource, silenceSource]).then(([a, b, s]) => {
      setLocal({ ambient: a.localUri!, bell: b.localUri!, silence: s.localUri! });
      bell.replace({ uri: b.localUri! });
      addLog("sounds copied to the phone");
    });

    // Diagnostics: count every status update and log whenever the player's state changes.
    const statusSub = ambient.addListener("playbackStatusUpdate", (st) => {
      clock.current.updates++;
      clock.current.lastAt = Date.now();
      const key = `playing=${st.playing} state=${st.playbackState} loop=${st.loop}${st.error ? ` error=${st.error}` : ""}`;
      if (key !== clock.current.lastKey) {
        clock.current.lastKey = key;
        addLog(`${key} at ${st.currentTime.toFixed(1)} s`);
      }
      if (st.error && loopUri.current) {
        clock.current.recoveries++;
        addLog(`restarting loop after error (#${clock.current.recoveries})`);
        ambient.replace({ uri: loopUri.current });
        ambient.play();
      }
    });
    return () => {
      sub.remove();
      statusSub.remove();
      if (bellTimer.current) clearTimeout(bellTimer.current);
      statusBell.current?.remove();
    };
  }, [ambient, bell]);

  const toggleAmbient = () => {
    if (ambientOn) {
      loopUri.current = null;
      ambient.pause();
      ambient.setActiveForLockScreen(false);
      addLog("ambient stopped");
    } else {
      if (!local) {
        addLog("sounds not copied yet, try again in a moment");
        return;
      }
      loopUri.current = silent ? local.silence : local.ambient;
      ambient.replace({ uri: loopUri.current });
      // Lock-screen controls start the media foreground service; without it
      // Android stops background audio after ~3 minutes.
      ambient.setActiveForLockScreen(true, { title: "Meditation", artist: "Spike test" });
      ambient.play();
      addLog(silent ? "silent loop started" : "ambient started");
    }
    setAmbientOn(!ambientOn);
  };

  const scheduleBell = () => {
    if (bellTimer.current) clearTimeout(bellTimer.current);
    const due = Date.now() + BELL_DELAY_MS;
    addLog(`bell scheduled for ${new Date(due).toLocaleTimeString()}`);
    bellTimer.current = setTimeout(() => {
      bell.seekTo(0);
      bell.play();
      addLog(`bell rang, ${Date.now() - due} ms late`);
    }, BELL_DELAY_MS);
  };

  // Same test, but checked on each ambient status update instead of a JS timer.
  const scheduleStatusBell = () => {
    if (!ambientOn) {
      addLog("start the loop first");
      return;
    }
    statusBell.current?.remove();
    const due = Date.now() + BELL_DELAY_MS;
    let updates = 0;
    addLog(`audio-clock bell scheduled for ${new Date(due).toLocaleTimeString()}`);
    statusBell.current = ambient.addListener("playbackStatusUpdate", () => {
      updates++;
      if (Date.now() < due) return;
      statusBell.current?.remove();
      statusBell.current = null;
      bell.seekTo(0);
      bell.play();
      addLog(`audio-clock bell rang, ${Date.now() - due} ms late (${updates} updates)`);
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Background audio spike</Text>

      <Button
        title={silent ? "Loop: silent (tap to switch)" : "Loop: ambient noise (tap to switch)"}
        disabled={ambientOn}
        onPress={() => setSilent(!silent)}
      />
      <View style={styles.gap} />
      <Button title={ambientOn ? "Stop loop" : "Start loop"} onPress={toggleAmbient} />
      <View style={styles.gap} />
      <Button title="Ring bell in 60 s (JS timer)" onPress={scheduleBell} />
      <View style={styles.gap} />
      <Button title="Ring bell in 60 s (audio clock)" onPress={scheduleStatusBell} />

      <View style={styles.gap} />
      <Button
        title="Log clock status"
        onPress={() => {
          const { updates, lastAt, recoveries } = clock.current;
          const ago = lastAt ? `${((Date.now() - lastAt) / 1000).toFixed(1)} s ago` : "never";
          addLog(`${updates} status updates so far, last ${ago}, ${recoveries} restarts`);
        }}
      />

      <Text style={styles.label}>Device volume: {Math.round(deviceVolume * 100)}%</Text>
      <Slider
        value={deviceVolume}
        onSlidingComplete={(v) => VolumeManager.setVolume(v, { type: "music" })}
        minimumValue={0}
        maximumValue={1}
      />

      <Text style={styles.label}>Log</Text>
      {log.map((line, i) => (
        <Text key={i} style={styles.log}>
          {line}
        </Text>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 48 },
  title: { fontSize: 22, fontWeight: "600", marginBottom: 24 },
  gap: { height: 12 },
  label: { marginTop: 24, marginBottom: 8, fontWeight: "600" },
  log: { fontFamily: "monospace", fontSize: 12 },
});
