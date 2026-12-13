import { openDatabaseSync, type SQLiteDatabase } from "expo-sqlite";

/** One entry per schema version, in order. Never edit a released entry; add a new one. */
const MIGRATIONS = [
  `CREATE TABLE sessions (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     started_at INTEGER NOT NULL,
     planned_ms INTEGER NOT NULL,
     meditated_ms INTEGER NOT NULL,
     overtime_ms INTEGER NOT NULL,
     partial INTEGER NOT NULL
   );
   CREATE INDEX sessions_started_at ON sessions (started_at);
   CREATE TABLE presets (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT NOT NULL UNIQUE COLLATE NOCASE,
     setup TEXT NOT NULL
   );`,
];

let db: SQLiteDatabase | null = null;

/** The app's database, created or brought up to date on first use. */
export function database(): SQLiteDatabase {
  if (db) return db;
  const opened = openDatabaseSync("meditation.db");
  opened.execSync("PRAGMA journal_mode = WAL");
  const version = opened.getFirstSync<{ user_version: number }>("PRAGMA user_version")?.user_version ?? 0;
  MIGRATIONS.slice(version).forEach((migration, i) => {
    opened.withTransactionSync(() => {
      opened.execSync(migration);
      opened.execSync(`PRAGMA user_version = ${version + i + 1}`);
    });
  });
  db = opened;
  return opened;
}
