import type { SessionSetup } from "@/audio/engine";
import { sanitizeSetup } from "@/setup/store";

import { cachedList } from "./cached";
import { database } from "./db";

export type Preset = { id: number; name: string; setup: SessionSetup };

const list = cachedList<Preset>(() =>
  database()
    .getAllSync<{ id: number; name: string; setup: string }>("SELECT * FROM presets ORDER BY name")
    .map((row) => ({ id: row.id, name: row.name, setup: sanitizeSetup(JSON.parse(row.setup)) })),
);

/** All presets, by name. */
export const usePresets = list.use;

/** Saves a setup as a new preset, or over the preset with id `replace`. */
export function savePreset(name: string, setup: SessionSetup, replace?: number): void {
  const json = JSON.stringify(setup);
  if (replace === undefined) database().runSync("INSERT INTO presets (name, setup) VALUES (?, ?)", name, json);
  else database().runSync("UPDATE presets SET name = ?, setup = ? WHERE id = ?", name, json, replace);
  list.changed();
}

/** Fails if another preset already has the name. */
export function renamePreset(id: number, name: string): void {
  database().runSync("UPDATE presets SET name = ? WHERE id = ?", name, id);
  list.changed();
}

export function deletePreset(id: number): void {
  database().runSync("DELETE FROM presets WHERE id = ?", id);
  list.changed();
}
