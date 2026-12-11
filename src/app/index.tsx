// TEMPORARY spike screen (README step 1): checks that audio and JS timers
// keep working with the screen locked. Replaced by the real setup screen in step 4.
import Slider from "@react-native-community/slider";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import { useKeepAwake } from "expo-keep-awake";
import { useEffect, useRef, useState } from "react";
import { Button, ScrollView, StyleSheet, Text, View } from "react-native";
import { VolumeManager } from "react-native-volume-manager";

const ambientSource = require("../../assets/sounds/test-ambient.mp3");
const bellSource = require("../../assets/sounds/test-bell.mp3");

const BELL_DELAY_MS = 60_000;

function stamp() {
  return new Date().toLocaleTimeString();
}

export default function SpikeScreen() {
  useKeepAwake();

  const ambient = useAudioPlayer(ambientSource);
  const bell = useAudioPlayer(bellSource);

  const [ambientOn, setAmbientOn] = useState(false);
  const [deviceVolume, setDeviceVolume] = useState(0.5);
  const [log, setLog] = useState<string[]>([]);
  const bellTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const addLog = (line: string) => setLog((l) => [`${stamp()}  ${line}`, ...l].slice(0, 30));

  useEffect(() => {
    setAudioModeAsync({
      shouldPlayInBackground: true,
      interruptionMode: "doNotMix",
      playsInSilentMode: true,
    }).then(() => addLog("audio mode set"));

    VolumeManager.getVolume().then((r) => setDeviceVolume(r.volume));
    const sub = VolumeManager.addVolumeListener((r) => setDeviceVolume(r.volume));
    return () => {
      sub.remove();
      if (bellTimer.current) clearTimeout(bellTimer.current);
    };
  }, []);

  const toggleAmbient = () => {
    if (ambientOn) {
      ambient.pause();
      ambient.setActiveForLockScreen(false);
      addLog("ambient stopped");
    } else {
      // expo-audio has no loop option on useAudioPlayer; setting the property is its documented API.
      // eslint-disable-next-line react-hooks/immutability
      ambient.loop = true;
      // Lock-screen controls start the media foreground service; without it
      // Android stops background audio after ~3 minutes.
      ambient.setActiveForLockScreen(true, { title: "Meditation", artist: "Spike test" });
      ambient.play();
      addLog("ambient started");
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

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Background audio spike</Text>

      <Button title={ambientOn ? "Stop ambient loop" : "Start ambient loop"} onPress={toggleAmbient} />
      <View style={styles.gap} />
      <Button title="Ring bell in 60 s" onPress={scheduleBell} />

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
