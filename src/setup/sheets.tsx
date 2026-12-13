import Slider from "@react-native-community/slider";
import { useEffect, useState, type ComponentProps } from "react";
import { StyleSheet, Text, View } from "react-native";
import { VolumeManager } from "react-native-volume-manager";

import type { Gains } from "@/audio/engine";
import { previewSound, setPreviewVolume, stopPreview } from "@/audio/preview";
import { AMBIENT_SOUNDS, BELL_SOUNDS, ambientSource, bellSource } from "@/audio/sounds";
import { formatWarmup } from "@/core/format";
import { buildSchedule, type IntervalBells, type SoundId } from "@/core/schedule";
import { Chip, IconButton, RadioRow, SectionLabel, Stepper } from "@/ui/controls";
import { Sheet } from "@/ui/overlays";
import { color, space, type } from "@/ui/theme";

import { updateSetup, useSetup } from "./store";

type SheetProps = { visible: boolean; onClose: () => void };

const DURATIONS_MIN = [5, 10, 15, 20, 25, 30, 40, 45, 60];
const WARMUPS_SEC = [0, 5, 10, 15, 30, 60];

export function soundLabel(catalog: Record<SoundId, { label: string }>, id: SoundId | null): string {
  return id ? (catalog[id]?.label ?? "Unknown") : "None";
}

export function intervalLabel(bells: IntervalBells, sound: SoundId | null): string {
  if (bells.mode === "off" || !sound) return "Off";
  const name = soundLabel(BELL_SOUNDS, sound);
  if (bells.mode === "count") return `${bells.count} ${bells.count === 1 ? "bell" : "bells"} · ${name}`;
  return `Every ${Math.round(bells.everySec / 60)} min · ${name}`;
}

export function DurationSheet({ visible, onClose }: SheetProps) {
  const { timer } = useSetup();
  const minutes = Math.round(timer.durationSec / 60);
  const set = (m: number) => updateSetup((s) => ({ ...s, timer: { ...s.timer, durationSec: m * 60 } }));
  return (
    <Sheet visible={visible} onClose={onClose} title="Meditation">
      <Stepper label="minutes" value={minutes} min={1} max={180} onChange={set} format={(m) => `${m} min`} />
      <View style={styles.chips}>
        {DURATIONS_MIN.map((m) => (
          <Chip key={m} label={`${m}`} selected={m === minutes} onPress={() => set(m)} />
        ))}
      </View>
    </Sheet>
  );
}

export function WarmupSheet({ visible, onClose }: SheetProps) {
  const { timer } = useSetup();
  const set = (sec: number) => updateSetup((s) => ({ ...s, timer: { ...s.timer, warmupSec: sec } }));
  return (
    <Sheet visible={visible} onClose={onClose} title="Warm-up">
      <Text style={[type.bodySmall, styles.help]}>Time to settle before the starting bell. It never counts as meditation.</Text>
      <View style={styles.chips}>
        {WARMUPS_SEC.map((sec) => (
          <Chip key={sec} label={formatWarmup(sec)} selected={sec === timer.warmupSec} onPress={() => set(sec)} />
        ))}
      </View>
    </Sheet>
  );
}

export function AmbientSheet({ visible, onClose }: SheetProps) {
  const { ambient, gains } = useSetup();
  const choose = (id: SoundId | null) => {
    updateSetup((s) => ({ ...s, ambient: id }));
    if (id) void previewSound(ambientSource(id), gains.ambient, { ambient: true });
    else stopPreview();
  };
  return (
    <Sheet visible={visible} onClose={closeAndStop(onClose)} title="Ambient sound">
      <RadioRow label="None" selected={ambient === null} onPress={() => choose(null)} />
      {Object.entries(AMBIENT_SOUNDS).map(([id, sound]) => (
        <RadioRow key={id} label={sound.label} selected={ambient === id} onPress={() => choose(id)} />
      ))}
    </Sheet>
  );
}

export function IntervalSheet({ visible, onClose }: SheetProps) {
  const { timer, gains } = useSetup();
  const bells = timer.intervalBells;
  const setBells = (b: IntervalBells) => updateSetup((s) => ({ ...s, timer: { ...s.timer, intervalBells: b } }));
  const setSound = (id: SoundId) => {
    updateSetup((s) => ({ ...s, timer: { ...s.timer, intervalBell: id } }));
    void previewSound(bellSource(id), gains.interval);
  };
  const fitting = buildSchedule(timer).filter((e) => e.kind === "interval").length;

  return (
    <Sheet visible={visible} onClose={onClose} title="Interval bells">
      <View style={styles.chips}>
        <Chip label="Off" selected={bells.mode === "off"} onPress={() => setBells({ mode: "off" })} />
        <Chip
          label="By number"
          selected={bells.mode === "count"}
          onPress={() => setBells({ mode: "count", count: bells.mode === "count" ? bells.count : 2 })}
        />
        <Chip
          label="By time"
          selected={bells.mode === "every"}
          onPress={() => setBells({ mode: "every", everySec: bells.mode === "every" ? bells.everySec : 300 })}
        />
      </View>
      {bells.mode === "count" && (
        <Stepper
          label="interval bells"
          value={bells.count}
          min={1}
          max={12}
          onChange={(count) => setBells({ mode: "count", count })}
          format={(n) => `${n} ${n === 1 ? "bell" : "bells"}`}
        />
      )}
      {bells.mode === "every" && (
        <>
          <Stepper
            label="minutes between bells"
            value={Math.round(bells.everySec / 60)}
            min={1}
            max={60}
            onChange={(m) => setBells({ mode: "every", everySec: m * 60 })}
            format={(m) => `every ${m} min`}
          />
          {fitting === 0 && (
            <Text style={[type.bodySmall, styles.help]}>No interval bell fits before the end of this session.</Text>
          )}
        </>
      )}
      {bells.mode !== "off" && (
        <>
          <SectionLabel>Sound</SectionLabel>
          {Object.entries(BELL_SOUNDS).map(([id, sound]) => (
            <RadioRow key={id} label={sound.label} selected={timer.intervalBell === id} onPress={() => setSound(id)} />
          ))}
        </>
      )}
    </Sheet>
  );
}

export function BellsSheet({ visible, onClose }: SheetProps) {
  const { timer, gains } = useSetup();
  const set = (key: "startBell" | "endBell", id: SoundId | null) => {
    updateSetup((s) => ({ ...s, timer: { ...s.timer, [key]: id } }));
    if (id) void previewSound(bellSource(id), key === "startBell" ? gains.start : gains.end);
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Starting and ending bell">
      {(["startBell", "endBell"] as const).map((key) => (
        <View key={key}>
          <SectionLabel>{key === "startBell" ? "Starting bell" : "Ending bell"}</SectionLabel>
          <RadioRow label="None" selected={timer[key] === null} onPress={() => set(key, null)} />
          {Object.entries(BELL_SOUNDS).map(([id, sound]) => (
            <RadioRow key={id} label={sound.label} selected={timer[key] === id} onPress={() => set(key, id)} />
          ))}
        </View>
      ))}
    </Sheet>
  );
}

type GainKey = keyof Gains;

export function VolumeSheet({ visible, onClose }: SheetProps) {
  const setup = useSetup();
  const [device, setDevice] = useState(0.5);

  useEffect(() => {
    if (!visible) return;
    VolumeManager.getVolume().then((r) => setDevice(r.volume));
    const sub = VolumeManager.addVolumeListener((r) => setDevice(r.volume));
    return () => sub.remove();
  }, [visible]);

  // The listener only reports changes made outside the app, and the phone rounds to its own
  // volume steps, so read the result back.
  const changeDevice = async (value: number) => {
    setDevice(value);
    await VolumeManager.setVolume(value, { type: "music" });
    setDevice((await VolumeManager.getVolume()).volume);
  };

  const sources: Record<GainKey, number | null> = {
    start: setup.timer.startBell ? bellSource(setup.timer.startBell) : null,
    interval: setup.timer.intervalBells.mode !== "off" && setup.timer.intervalBell ? bellSource(setup.timer.intervalBell) : null,
    ambient: setup.ambient ? ambientSource(setup.ambient) : null,
    end: setup.timer.endBell ? bellSource(setup.timer.endBell) : null,
  };
  const labels: Record<GainKey, string> = {
    start: "Starting bell",
    interval: "Interval bells",
    ambient: "Ambient sound",
    end: "Ending bell",
  };
  const setGain = (key: GainKey, value: number) => {
    updateSetup((s) => ({ ...s, gains: { ...s.gains, [key]: value } }));
    setPreviewVolume(value);
  };

  return (
    <Sheet visible={visible} onClose={closeAndStop(onClose)} title="Volume">
      <SectionLabel>{`Device volume · ${Math.round(device * 100)}%`}</SectionLabel>
      <View style={styles.sliderRow}>
        <VolumeSlider
          value={device}
          minimumValue={0}
          maximumValue={1}
          onSlidingComplete={(v) => void changeDevice(v)}
          accessibilityLabel="Device volume"
        />
      </View>
      <Text style={[type.bodySmall, styles.help]}>Each sound below is relative to the device volume.</Text>
      {(Object.keys(labels) as GainKey[]).map((key) => {
        const source = sources[key];
        return (
          <View key={key} style={!source && styles.disabled}>
            <SectionLabel>{source ? `${labels[key]} · ${Math.round(setup.gains[key] * 100)}%` : `${labels[key]} · off`}</SectionLabel>
            <View style={styles.sliderRow}>
              <VolumeSlider
                value={setup.gains[key]}
                disabled={!source}
                minimumValue={0}
                maximumValue={1}
                onValueChange={(v) => setPreviewVolume(v)}
                onSlidingComplete={(v) => setGain(key, v)}
                accessibilityLabel={`${labels[key]} volume`}
              />
              {source && (
                <IconButton
                  icon="play-circle-outline"
                  label={`Preview ${labels[key]}`}
                  tint={color.onPatinaContainer}
                  onPress={() => void previewSound(source, setup.gains[key], { ambient: key === "ambient" })}
                />
              )}
            </View>
          </View>
        );
      })}
    </Sheet>
  );
}

/**
 * Android draws the unfilled track at about a quarter opacity whatever its tint, which is
 * nearly invisible on a sheet, so it is drawn here behind a transparent one.
 */
function VolumeSlider(props: ComponentProps<typeof Slider>) {
  return (
    <View style={styles.slider}>
      <View style={styles.track} pointerEvents="none" />
      <Slider
        {...props}
        style={styles.sliderInput}
        minimumTrackTintColor={color.patina}
        maximumTrackTintColor="transparent"
        thumbTintColor={color.patina}
      />
    </View>
  );
}

function closeAndStop(onClose: () => void) {
  return () => {
    stopPreview();
    onClose();
  };
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md },
  help: { color: color.textDim, paddingHorizontal: space.lg, paddingBottom: space.sm },
  sliderRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: space.md, minHeight: 48 },
  slider: { flex: 1, height: 48, justifyContent: "center" },
  sliderInput: { height: 48 },
  // 16dp is the native slider's own inset for its thumb.
  track: { position: "absolute", left: 16, right: 16, height: 2, backgroundColor: color.track },
  disabled: { opacity: 0.5 },
});
