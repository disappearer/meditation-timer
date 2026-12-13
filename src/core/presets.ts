type Named = { id: number; name: string };

/** The preset with this name, ignoring case and outer spaces. `except` skips the one being renamed. */
export function findByName<P extends Named>(presets: P[], name: string, except?: number): P | undefined {
  const wanted = name.trim().toLowerCase();
  return presets.find((p) => p.id !== except && p.name.toLowerCase() === wanted);
}

/** The preset whose setup is exactly the current one, if any. */
export function matchingPreset<P extends Named & { setup: unknown }>(presets: P[], setup: unknown): P | undefined {
  return presets.find((p) => sameValue(p.setup, setup));
}

/** Deep equality for plain JSON data, whatever the order of the keys. */
function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((key) => key in y && sameValue(x[key], y[key]));
}
