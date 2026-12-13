import { useSyncExternalStore } from "react";

import { resultSoFar, type Phase } from "@/core/session";
import { addSession, updateSession } from "@/data/sessions";

import { SessionEngine, type EngineSnapshot, type SessionSetup } from "./engine";

/** The one running session, shared between the setup and session screens. */
let engine: SessionEngine | null = null;

export function startSession(setup: SessionSetup): SessionEngine {
  engine?.dispose();
  const e = new SessionEngine(setup);
  engine = e;
  recordSession(e);
  e.start().catch((error) => console.warn("Session failed to start", error));
  return e;
}

/** Saves the session as soon as its meditation is complete, and again when the outcome changes. */
function recordSession(e: SessionEngine): void {
  let id: number | null = null;
  let recorded: Phase | null = null;
  e.subscribe(({ state }) => {
    if (state.phase === recorded) return;
    const result = resultSoFar(state, Date.now());
    if (!result) return;
    recorded = state.phase;
    try {
      if (id === null) id = addSession(state.startedAt, result);
      else updateSession(id, state.startedAt, result);
    } catch (error) {
      // A failed save must not stop the session; the next phase change tries again.
      console.warn("Session was not saved", error);
    }
  });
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
