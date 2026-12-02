/**
 * Opens the local SQLite file and creates the tables.
 *
 * One connection is reused for the life of the server process. Next.js
 * reloads modules in development, so the connection is kept on `globalThis`
 * or a reload would try to open the file twice.
 */

import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { SCHEMA } from "@/lib/db/schema";
import { seed } from "@/lib/db/seed";

const globalForDb = globalThis as unknown as {
  primeAmigosDb?: Database.Database;
};

export function databasePath(): string {
  return path.join(process.cwd(), "data", "prime-amigos.sqlite");
}

export function getDb(): Database.Database {
  if (!globalForDb.primeAmigosDb) {
    const file = databasePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const db = new Database(file);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    db.exec(SCHEMA);
    const row = db.prepare("SELECT COUNT(*) AS n FROM people").get() as {
      n: number;
    };
    // One transaction so a failed seed does not leave a half-loaded roster.
    if (row.n === 0) db.transaction(() => seed(db))();
    globalForDb.primeAmigosDb = db;
  }
  return globalForDb.primeAmigosDb;
}

export type { Database };
