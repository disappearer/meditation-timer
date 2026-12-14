import { Asset } from "expo-asset";

import type { SoundId } from "@/core/schedule";

type Sound = { label: string; source: number };

// Sources and licences: assets/sounds/CREDITS.md. An id is also the file's name, and Android
// finds the notification sound by it, so a new bell must be added to app.json as well.
export const BELL_SOUNDS: Record<SoundId, Sound> = {
  singing_bowl: { label: "Singing bowl", source: require("../../assets/sounds/singing_bowl.mp3") },
  large_gong: { label: "Large gong", source: require("../../assets/sounds/large_gong.mp3") },
  deep_gong: { label: "Deep gong", source: require("../../assets/sounds/deep_gong.mp3") },
  soft_gong: { label: "Soft gong", source: require("../../assets/sounds/soft_gong.mp3") },
  temple_bell: { label: "Temple bell", source: require("../../assets/sounds/temple_bell.mp3") },
  small_bell: { label: "Small bell", source: require("../../assets/sounds/small_bell.mp3") },
};

export const AMBIENT_SOUNDS: Record<SoundId, Sound> = {
  sea_waves: { label: "Sea waves", source: require("../../assets/sounds/sea_waves.mp3") },
  brooklet: { label: "Brooklet", source: require("../../assets/sounds/brooklet.mp3") },
  small_stream: { label: "Small stream", source: require("../../assets/sounds/small_stream.mp3") },
  mountain_stream_1: { label: "Mountain stream 1", source: require("../../assets/sounds/mountain_stream_1.mp3") },
  mountain_stream_2: { label: "Mountain stream 2", source: require("../../assets/sounds/mountain_stream_2.mp3") },
  waterfall: { label: "Waterfall", source: require("../../assets/sounds/waterfall.mp3") },
  small_dam: { label: "Small dam", source: require("../../assets/sounds/small_dam.mp3") },
  wind: { label: "Wind", source: require("../../assets/sounds/wind.mp3") },
};

export const DEFAULT_BELL: SoundId = "singing_bowl";
export const DEFAULT_AMBIENT: SoundId = "sea_waves";

/**
 * Inaudible loop (brown noise at about -74 dB) played when the ambient sound is set to none.
 * It keeps the session clock and the media service running; pure silence failed on a Pixel.
 * See docs/background-audio.md.
 */
export const SILENT_LOOP: number = require("../../assets/sounds/silence.mp3");

/**
 * A local file URI for a bundled sound. In a dev build, bundled sounds stream from the dev
 * server, which drops while the phone is locked, so always play from a local copy.
 */
export async function localUri(source: number): Promise<string> {
  const [asset] = await Asset.loadAsync(source);
  if (!asset.localUri) throw new Error(`Could not load sound ${asset.name}`);
  return asset.localUri;
}

export function bellSource(id: SoundId): number {
  const sound = BELL_SOUNDS[id];
  if (!sound) throw new Error(`Unknown bell sound: ${id}`);
  return sound.source;
}

export function ambientSource(id: SoundId | null): number {
  if (id === null) return SILENT_LOOP;
  const sound = AMBIENT_SOUNDS[id];
  if (!sound) throw new Error(`Unknown ambient sound: ${id}`);
  return sound.source;
}
