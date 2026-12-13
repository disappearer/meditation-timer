import { useSyncExternalStore } from "react";

/** A list read from the database once, and again after every change to it. */
export function cachedList<T>(read: () => T[]) {
  let items: T[] | null = null;
  const listeners = new Set<() => void>();
  const get = () => (items ??= read());
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return {
    /** Call after writing to the table. */
    changed() {
      items = null;
      for (const listener of listeners) listener();
    },
    use: () => useSyncExternalStore(subscribe, get),
  };
}
