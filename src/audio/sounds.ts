import { Asset } from "expo-asset";

import type { SoundId } from "@/core/schedule";

type Sound = { label: string; source: number };

// Placeholder test sounds; the real CC0 sounds come in step 6.
export const BELL_SOUNDS: Record<SoundId, Sound> = {
  "test-bell": { label: "Test bell", source: require("../../assets/sounds/test-bell.mp3") },
};

export const AMBIENT_SOUNDS: Record<SoundId, Sound> = {
  "test-ambient": { label: "Test noise", source: require("../../assets/sounds/test-ambient.mp3") },
};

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
