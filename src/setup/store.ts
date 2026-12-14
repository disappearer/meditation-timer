import { useSyncExternalStore } from "react";
import { Storage } from "expo-sqlite/kv-store";

import type { SessionSetup } from "@/audio/engine";
import { AMBIENT_SOUNDS, BELL_SOUNDS, DEFAULT_AMBIENT, DEFAULT_BELL } from "@/audio/sounds";

const KEY = "setup.v1";

export const DEFAULT_SETUP: SessionSetup = {
  timer: {
    warmupSec: 15,
    durationSec: 20 * 60,
    startBell: DEFAULT_BELL,
    intervalBells: { mode: "off" },
    intervalBell: DEFAULT_BELL,
    endBell: DEFAULT_BELL,
  },
  ambient: null,
  gains: { start: 1, interval: 0.7, ambient: 0.5, end: 1 },
};

/** Fills in what a saved setup lacks, and swaps sounds that no longer exist for the default ones. */
export function sanitizeSetup(saved: Partial<SessionSetup>): SessionSetup {
  const setup: SessionSetup = {
    timer: { ...DEFAULT_SETUP.timer, ...saved.timer },
    ambient: saved.ambient === undefined ? DEFAULT_SETUP.ambient : saved.ambient,
    gains: { ...DEFAULT_SETUP.gains, ...saved.gains },
  };
  const bell = (id: string | null) => (id && BELL_SOUNDS[id] ? id : id === null ? null : DEFAULT_BELL);
  return {
    ...setup,
    timer: {
      ...setup.timer,
      startBell: bell(setup.timer.startBell),
      intervalBell: bell(setup.timer.intervalBell),
      endBell: bell(setup.timer.endBell),
    },
    ambient: setup.ambient === null || AMBIENT_SOUNDS[setup.ambient] ? setup.ambient : DEFAULT_AMBIENT,
  };
}

function load(): SessionSetup {
  try {
    const raw = Storage.getItemSync(KEY);
    if (!raw) return DEFAULT_SETUP;
    return sanitizeSetup(JSON.parse(raw));
  } catch {
    return DEFAULT_SETUP;
  }
}

let setup: SessionSetup | null = null;
const listeners = new Set<() => void>();

export function getSetup(): SessionSetup {
  setup ??= load();
  return setup;
}

/** Changes the current setup and saves it, so the next launch starts from it. */
export function updateSetup(change: (current: SessionSetup) => SessionSetup): void {
  setup = change(getSetup());
  Storage.setItemSync(KEY, JSON.stringify(setup));
  for (const listener of listeners) listener();
}

/** Switches to another setup as a whole, e.g. a preset. */
export function replaceSetup(next: SessionSetup): void {
  updateSetup(() => next);
}

export function useSetup(): SessionSetup {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSetup,
  );
}
