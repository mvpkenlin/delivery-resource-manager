/**
 * Opens the SQLite file and creates the tables.
 *
 * An empty database is seeded on first open, including the first request
 * after Azure has created `/home/data/prime-amigos.sqlite`.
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

/**
 * Where the SQLite file lives.
 *
 * - `DATABASE_PATH`: full path to the file. Azure sets this to
 *   `/home/data/prime-amigos.sqlite`. `/home` on App Service survives
 *   deploys and restarts. The app folder (`/home/site/wwwroot`) does not.
 * - `DATA_DIR`: a folder. The file name is still `prime-amigos.sqlite`.
 * - Neither: `./data/prime-amigos.sqlite` next to the project, for laptops.
 */
export function databasePath(): string {
  const configured = process.env.DATABASE_PATH?.trim();
  if (configured) return configured;
  const directory = process.env.DATA_DIR?.trim();
  if (directory) return path.join(directory, "prime-amigos.sqlite");
  return path.join(process.cwd(), "data", "prime-amigos.sqlite");
}

export function getDb(): Database.Database {
  if (!globalForDb.primeAmigosDb) {
    const file = databasePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const db = new Database(file);
    // WAL is faster on a normal disk. Azure mounts /home with Azure Files,
    // which does not support the WAL shared-memory file, so the writes
    // would fail or vanish. The rollback journal (DELETE) does persist there.
    const onAzureHome = file === "/home" || file.startsWith("/home/");
    db.pragma(onAzureHome ? "journal_mode = DELETE" : "journal_mode = WAL");
    db.pragma("busy_timeout = 5000");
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
