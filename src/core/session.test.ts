import { createSession, resultSoFar, sessionClock, sessionReducer, sessionResult, type SessionState } from "./session";

const T0 = 1_000_000; // wall-clock ms when the user pressed start
const sec = (s: number) => s * 1000;
const min = (m: number) => m * 60_000;

// 15 s warm-up, 10 min meditation
const start = () => createSession({ warmupSec: 15, durationSec: 600 }, T0);

function run(state: SessionState, ...actions: Parameters<typeof sessionReducer>[1][]) {
  return actions.reduce(sessionReducer, state);
}

describe("session", () => {
  it("counts down the warm-up, then the meditation", () => {
    let s = start();
    expect(s.phase).toBe("warmup");
    expect(sessionClock(s, T0 + sec(5))).toMatchObject({ phase: "warmup", remainingMs: sec(10) });

    s = run(s, { type: "tick", now: T0 + sec(16) });
    expect(s.phase).toBe("running");
    expect(sessionClock(s, T0 + sec(16))).toMatchObject({ phase: "running", remainingMs: sec(599) });
  });

  it("does not count paused time", () => {
    let s = run(start(), { type: "pause", now: T0 + min(1) });
    // 1 min in: 15 s warm-up done, 45 s meditated, 9:15 left
    expect(sessionClock(s, T0 + min(2))).toMatchObject({ paused: true, remainingMs: sec(555) });

    s = run(s, { type: "resume", now: T0 + min(3) });
    expect(sessionClock(s, T0 + min(4))).toMatchObject({ paused: false, remainingMs: sec(495) });
  });

  it("reports active time elapsed since start, warm-up included and pauses left out", () => {
    const s = run(start(), { type: "pause", now: T0 + min(1) }, { type: "resume", now: T0 + min(3) });
    expect(sessionClock(s, T0 + min(4)).elapsedMs).toBe(min(2));
  });

  it("cancels without asking when stopped during the warm-up", () => {
    const s = run(start(), { type: "stop", now: T0 + sec(10) });
    expect(s.phase).toBe("cancelled");
    expect(sessionResult(s)).toBeNull();
  });

  describe("stopping during the meditation", () => {
    // 15 s warm-up + 6:42 meditated
    const stopped = () => run(start(), { type: "stop", now: T0 + sec(15 + 402) });

    it("freezes the clock and asks whether to keep the time", () => {
      const s = stopped();
      expect(s.phase).toBe("confirmStop");
      expect(sessionClock(s, T0 + min(30))).toMatchObject({ remainingMs: sec(600 - 402) });
    });

    it("saves a partial session when kept", () => {
      const s = run(stopped(), { type: "keep" });
      expect(s.phase).toBe("finished");
      expect(sessionResult(s)).toEqual({
        meditatedMs: sec(402),
        plannedMs: sec(600),
        overtimeMs: 0,
        partial: true,
      });
    });

    it("carries on, not counting the time in the dialog, when the user resumes instead", () => {
      const s = run(stopped(), { type: "resume", now: T0 + sec(15 + 402 + 30) });
      expect(s.phase).toBe("running");
      expect(sessionClock(s, T0 + sec(15 + 402 + 30))).toMatchObject({
        paused: false,
        remainingMs: sec(600 - 402),
      });
    });

    it("saves nothing when discarded", () => {
      const s = run(stopped(), { type: "discard" });
      expect(s.phase).toBe("cancelled");
      expect(sessionResult(s)).toBeNull();
    });
  });

  describe("overtime", () => {
    // Main time ends at 15 s + 10 min; finish 2:37 later.
    const endAt = T0 + sec(615);
    const finished = () =>
      run(start(), { type: "tick", now: endAt + 1 }, { type: "finish", now: endAt + sec(157) });

    it("counts up once the main time is over", () => {
      const s = run(start(), { type: "tick", now: endAt + 1 });
      expect(s.phase).toBe("overtime");
      expect(sessionClock(s, endAt + sec(157))).toMatchObject({
        phase: "overtime",
        remainingMs: 0,
        overtimeMs: sec(157),
      });
    });

    it("opens a summary with the overtime frozen when finished", () => {
      const s = finished();
      expect(s.phase).toBe("summary");
      expect(sessionClock(s, endAt + min(20))).toMatchObject({ overtimeMs: sec(157) });
    });

    it("counts the overtime unless the user says no", () => {
      expect(sessionResult(run(finished(), { type: "confirm", countOvertime: true }))).toEqual({
        meditatedMs: sec(600),
        plannedMs: sec(600),
        overtimeMs: sec(157),
        partial: false,
      });
      expect(
        sessionResult(run(finished(), { type: "confirm", countOvertime: false }))?.overtimeMs,
      ).toBe(0);
    });

    it("treats stop in overtime as finish", () => {
      const s = run(start(), { type: "tick", now: endAt + 1 }, { type: "stop", now: endAt + sec(60) });
      expect(s.phase).toBe("summary");
    });

    it("stops counting overtime after 30 minutes and signals the fade-out", () => {
      const s = run(start(), { type: "tick", now: endAt + 1 });
      expect(sessionClock(s, endAt + min(29))).toMatchObject({ overtimeCapped: false });
      expect(sessionClock(s, endAt + min(45))).toMatchObject({
        overtimeMs: min(30),
        overtimeCapped: true,
      });

      const done = run(s, { type: "finish", now: endAt + min(45) }, { type: "confirm", countOvertime: true });
      expect(sessionResult(done)?.overtimeMs).toBe(min(30));
    });
  });
});

describe("resultSoFar", () => {
  const overtime = () => run(start(), { type: "tick", now: T0 + sec(15) + min(12) });

  it("has nothing to save before the ending bell, or while asking about an early stop", () => {
    const running = run(start(), { type: "tick", now: T0 + min(5) });
    expect(resultSoFar(running, T0 + min(5))).toBeNull();
    expect(resultSoFar(run(running, { type: "stop", now: T0 + min(5) }), T0 + min(6))).toBeNull();
  });

  it("saves the planned time once the meditation is complete", () => {
    expect(resultSoFar(overtime(), T0 + min(13))).toEqual({
      meditatedMs: min(10),
      plannedMs: min(10),
      overtimeMs: 0,
      partial: false,
    });
  });

  it("adds the overtime on the summary until the user decides", () => {
    const summary = run(overtime(), { type: "finish", now: T0 + sec(15) + min(12) });
    expect(resultSoFar(summary, T0 + min(30))?.overtimeMs).toBe(min(2));
    expect(resultSoFar(run(summary, { type: "confirm", countOvertime: false }), T0 + min(30))?.overtimeMs).toBe(0);
  });

  it("saves nothing for a discarded session", () => {
    const s = run(start(), { type: "stop", now: T0 + min(5) }, { type: "discard" });
    expect(resultSoFar(s, T0 + min(6))).toBeNull();
  });
});
