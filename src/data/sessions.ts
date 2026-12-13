import type { SessionResult } from "@/core/session";
import type { SessionRecord } from "@/core/stats";

import { cachedList } from "./cached";
import { database } from "./db";

type Row = {
  id: number;
  started_at: number;
  planned_ms: number;
  meditated_ms: number;
  overtime_ms: number;
  partial: number;
};

const list = cachedList<SessionRecord>(() =>
  database()
    .getAllSync<Row>("SELECT * FROM sessions ORDER BY started_at DESC, id DESC")
    .map((row) => ({
      id: row.id,
      startedAt: row.started_at,
      plannedMs: row.planned_ms,
      meditatedMs: row.meditated_ms,
      overtimeMs: row.overtime_ms,
      partial: row.partial === 1,
    })),
);

/** All saved sessions, newest first. */
export const useSessions = list.use;

/** Saves a session and returns its id. */
export function addSession(startedAt: number, result: SessionResult): number {
  const { lastInsertRowId } = database().runSync(
    "INSERT INTO sessions (started_at, planned_ms, meditated_ms, overtime_ms, partial) VALUES (?, ?, ?, ?, ?)",
    ...values(startedAt, result),
  );
  list.changed();
  return lastInsertRowId;
}

export function updateSession(id: number, startedAt: number, result: SessionResult): void {
  database().runSync(
    "UPDATE sessions SET started_at = ?, planned_ms = ?, meditated_ms = ?, overtime_ms = ?, partial = ? WHERE id = ?",
    ...values(startedAt, result),
    id,
  );
  list.changed();
}

export function deleteSession(id: number): void {
  database().runSync("DELETE FROM sessions WHERE id = ?", id);
  list.changed();
}

function values(startedAt: number, r: SessionResult): number[] {
  return [startedAt, r.plannedMs, r.meditatedMs, r.overtimeMs].map(Math.round).concat(r.partial ? 1 : 0);
}
