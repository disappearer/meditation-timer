import type { TimerSettings } from "./schedule";

/** Overtime stops counting here and the ambient sound fades out. */
export const OVERTIME_CAP_MS = 30 * 60_000;

export type SessionTiming = Pick<TimerSettings, "warmupSec" | "durationSec">;

/** Phases in which time is running (or paused). */
export type ActivePhase = "warmup" | "running" | "overtime";

export type Phase =
  | ActivePhase
  /** Stopped early during the meditation; waiting for keep or discard. */
  | "confirmStop"
  /** Finished from overtime; asking whether to count the overtime. */
  | "summary"
  | "finished"
  | "cancelled";

export type SessionResult = {
  /** Meditated time within the planned duration. */
  meditatedMs: number;
  plannedMs: number;
  /** Counted overtime; 0 if there was none or the user chose not to count it. */
  overtimeMs: number;
  /** True when stopped early and kept (shown as e.g. "6:42 / 10:00"). */
  partial: boolean;
};

export type SessionState = {
  phase: Phase;
  timing: SessionTiming;
  /** Wall-clock ms when the session was started. */
  startedAt: number;
  /** Wall-clock ms when the current pause began, or null if not paused. */
  pausedAt: number | null;
  /** Total ms spent in pauses that have ended. */
  pausedMs: number;
  /** What to save, once the session is finished. */
  result: SessionResult | null;
};

export type SessionAction =
  | { type: "tick"; now: number }
  | { type: "pause"; now: number }
  | { type: "resume"; now: number }
  | { type: "stop"; now: number }
  | { type: "keep" }
  | { type: "discard" }
  | { type: "finish"; now: number }
  | { type: "confirm"; countOvertime: boolean };

export type SessionClock = {
  phase: Phase;
  paused: boolean;
  /** Active (unpaused) time since the session started, warm-up included. */
  elapsedMs: number;
  /** Time left in the warm-up or the meditation; 0 in overtime. */
  remainingMs: number;
  /** Time past the end of the meditation, up to the cap; 0 before it. */
  overtimeMs: number;
  /** True once overtime reached the cap: fade out the ambient sound. */
  overtimeCapped: boolean;
};

export function createSession(timing: SessionTiming, now: number): SessionState {
  return {
    phase: "warmup",
    timing,
    startedAt: now,
    pausedAt: null,
    pausedMs: 0,
    result: null,
  };
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case "tick": {
      if (!isActive(state.phase)) return state;
      const phase = phaseAt(state, elapsedMs(state, action.now));
      return phase === state.phase ? state : { ...state, phase };
    }
    case "pause":
      if (!isActive(state.phase) || state.pausedAt !== null) return state;
      return { ...state, pausedAt: action.now };
    case "resume": {
      // Also the way back from the stop dialog.
      const resumable = isActive(state.phase) || state.phase === "confirmStop";
      if (!resumable || state.pausedAt === null) return state;
      const resumed = {
        ...state,
        pausedAt: null,
        pausedMs: state.pausedMs + action.now - state.pausedAt,
      };
      return { ...resumed, phase: phaseAt(resumed, elapsedMs(resumed, action.now)) };
    }
    case "stop": {
      if (!isActive(state.phase)) return state;
      const phase = phaseAt(state, elapsedMs(state, action.now));
      if (phase === "warmup") return { ...state, phase: "cancelled" };
      if (phase === "overtime") return sessionReducer(state, { type: "finish", now: action.now });
      // Freeze the clock while the user decides.
      return { ...state, phase: "confirmStop", pausedAt: state.pausedAt ?? action.now };
    }
    case "keep": {
      if (state.phase !== "confirmStop" || state.pausedAt === null) return state;
      const meditatedMs = elapsedMs(state, state.pausedAt) - bounds(state.timing).warmupMs;
      return {
        ...state,
        phase: "finished",
        result: { meditatedMs, plannedMs: plannedMs(state), overtimeMs: 0, partial: true },
      };
    }
    case "finish": {
      if (!isActive(state.phase)) return state;
      if (phaseAt(state, elapsedMs(state, action.now)) !== "overtime") return state;
      // Freeze the overtime while the summary is open.
      return { ...state, phase: "summary", pausedAt: state.pausedAt ?? action.now };
    }
    case "confirm": {
      if (state.phase !== "summary" || state.pausedAt === null) return state;
      const overtimeMs = action.countOvertime ? overtimeAt(state, state.pausedAt) : 0;
      return {
        ...state,
        phase: "finished",
        result: { meditatedMs: plannedMs(state), plannedMs: plannedMs(state), overtimeMs, partial: false },
      };
    }
    case "discard":
      if (state.phase !== "confirmStop") return state;
      return { ...state, phase: "cancelled" };
  }
}

export function sessionClock(state: SessionState, now: number): SessionClock {
  const elapsed = elapsedMs(state, now);
  const timePhase = phaseAt(state, elapsed);
  const { warmupMs, endMs } = bounds(state.timing);
  const remainingMs =
    timePhase === "warmup" ? warmupMs - elapsed : timePhase === "running" ? endMs - elapsed : 0;
  return {
    phase: isActive(state.phase) ? timePhase : state.phase,
    paused: state.pausedAt !== null,
    elapsedMs: elapsed,
    remainingMs,
    overtimeMs: overtimeAt(state, now),
    overtimeCapped: overtimeAt(state, now) >= OVERTIME_CAP_MS,
  };
}

export function sessionResult(state: SessionState): SessionResult | null {
  return state.phase === "finished" ? state.result : null;
}

/**
 * What to have saved at this point, or null if nothing should be. A meditation that reached its
 * end is worth saving at once, so it survives the app being closed before Finish or Done;
 * overtime is added on the summary, counted until the user says otherwise.
 */
export function resultSoFar(state: SessionState, now: number): SessionResult | null {
  if (state.phase === "finished") return state.result;
  if (state.phase !== "overtime" && state.phase !== "summary") return null;
  return {
    meditatedMs: plannedMs(state),
    plannedMs: plannedMs(state),
    overtimeMs: state.phase === "summary" ? overtimeAt(state, now) : 0,
    partial: false,
  };
}

/** Active (unpaused) ms since the session started, warm-up included. */
function elapsedMs(state: SessionState, now: number): number {
  const until = state.pausedAt ?? now;
  return until - state.startedAt - state.pausedMs;
}

function overtimeAt(state: SessionState, now: number): number {
  const overtime = Math.max(0, elapsedMs(state, now) - bounds(state.timing).endMs);
  return Math.min(overtime, OVERTIME_CAP_MS);
}

function plannedMs(state: SessionState): number {
  return state.timing.durationSec * 1000;
}

function bounds(timing: SessionTiming) {
  const warmupMs = timing.warmupSec * 1000;
  return { warmupMs, endMs: warmupMs + timing.durationSec * 1000 };
}

function isActive(phase: Phase): phase is ActivePhase {
  return phase === "warmup" || phase === "running" || phase === "overtime";
}

function phaseAt(state: SessionState, elapsed: number): ActivePhase {
  const { warmupMs, endMs } = bounds(state.timing);
  if (elapsed < warmupMs) return "warmup";
  if (elapsed < endMs) return "running";
  return "overtime";
}
