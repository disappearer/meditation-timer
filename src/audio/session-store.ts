import { useSyncExternalStore } from "react";

import { SessionEngine, type EngineSnapshot, type SessionSetup } from "./engine";

/** The one running session, shared between the setup and session screens. */
let engine: SessionEngine | null = null;

export function startSession(setup: SessionSetup): SessionEngine {
  engine?.dispose();
  const e = new SessionEngine(setup);
  engine = e;
  e.start().catch((error) => console.warn("Session failed to start", error));
  return e;
}

export function currentSession(): SessionEngine | null {
  return engine;
}

export function endSession(): void {
  engine?.dispose();
  engine = null;
}

const noop = () => () => {};

export function useSessionSnapshot(e: SessionEngine | null): EngineSnapshot | null {
  return useSyncExternalStore(
    e ? (listener) => e.subscribe(listener) : noop,
    () => e?.current() ?? null,
  );
}
