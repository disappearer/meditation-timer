import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";

import { localUri } from "./sounds";

/** How long an ambient preview plays before it stops by itself. */
const AMBIENT_PREVIEW_MS = 5_000;

let player: AudioPlayer | null = null;
let stopTimer: ReturnType<typeof setTimeout> | null = null;

/** Plays a sound once at the given volume (0 to 1), replacing any preview already playing. */
export async function previewSound(source: number, volume: number, opts?: { ambient?: boolean }) {
  await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: "doNotMix", shouldPlayInBackground: false });
  const uri = await localUri(source);
  if (stopTimer) clearTimeout(stopTimer);
  if (player) player.replace({ uri });
  else player = createAudioPlayer({ uri });
  player.volume = volume;
  void player.seekTo(0);
  player.play();
  // The screen is on while previewing, so a timer is fine here.
  if (opts?.ambient) stopTimer = setTimeout(stopPreview, AMBIENT_PREVIEW_MS);
}

export function stopPreview(): void {
  if (stopTimer) clearTimeout(stopTimer);
  stopTimer = null;
  player?.pause();
}

/** Applies a volume change to a preview that is still playing (while dragging a slider). */
export function setPreviewVolume(volume: number): void {
  if (player) player.volume = volume;
}
