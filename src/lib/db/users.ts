/**
 * People who have signed in, and the modules they can open.
 *
 * Rows are created on sign-in. Resetting the sample roster does not delete
 * them. Permissions are read on every request so a change on Users & Access
 * applies on the next click, without asking the person to sign in again.
 */

import { copy } from "@/lib/i18n";
import {
  type AccessLevel,
  type ModuleId,
  MODULE_IDS,
  accessChangeSummary,
  blankPermissions,
  lastAdminRemovalBlocked,
  normalizeEmail,
  parseAccessLevel,
} from "@/lib/access";
import { getDb } from "@/lib/db";

export type UserRecord = {
  id: number;
  email: string;
  name: string;
  image: string | null;
  provider: string;
  providerAccountId: string;
  isAdmin: boolean;
  disabled: boolean;
  createdAt: string;
  lastSignInAt: string;
  permissions: Record<ModuleId, AccessLevel>;
};

export type AuditRecord = {
  id: number;
  at: string;
  actorEmail: string;
  targetEmail: string;
  summary: string;
};

type UserSql = {
  id: number;
  email: string;
  name: string;
  image: string | null;
  provider: string;
  provider_account_id: string;
  is_admin: number;
  disabled: number;
  created_at: string;
  last_sign_in_at: string;
};

export function listUsers(): UserRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM users ORDER BY is_admin DESC, disabled ASC, name COLLATE NOCASE")
    .all() as UserSql[];
  const permissions = loadPermissions(rows.map((row) => row.id));
  return rows.map((row) => toRecord(row, permissions.get(row.id)));
}

export function getUserById(id: number): UserRecord | null {
  const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as UserSql | undefined;
  if (!row) return null;
  return toRecord(row, loadPermissions([row.id]).get(row.id));
}

export function getUserByEmail(email: string): UserRecord | null {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  const row = getDb().prepare("SELECT * FROM users WHERE email = ?").get(normalized) as UserSql | undefined;
  if (!row) return null;
  return toRecord(row, loadPermissions([row.id]).get(row.id));
}

export function listAudit(limit = 40): AuditRecord[] {
  const rows = getDb()
    .prepare(
      "SELECT id, at, actor_email, target_email, summary FROM access_audit ORDER BY id DESC LIMIT ?",
    )
    .all(limit) as {
    id: number;
    at: string;
    actor_email: string;
    target_email: string;
    summary: string;
  }[];
  return rows.map((row) => ({
    id: row.id,
    at: row.at,
    actorEmail: row.actor_email,
    targetEmail: row.target_email,
    summary: row.summary,
  }));
}

export function countActiveAdmins(): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS n FROM users WHERE is_admin = 1 AND disabled = 0")
    .get() as { n: number };
  return row.n;
}

export type UpsertSignIn = {
  email: string;
  name: string;
  image: string | null;
  provider: string;
  providerAccountId: string;
  bootstrapAdmin: boolean;
  /** Development admin: always an active administrator, including after a revoke. */
  devAdmin?: boolean;
  /** Used only when this email is new. Existing levels are left alone. */
  initialPermissions?: Record<ModuleId, AccessLevel>;
};

export function upsertSignedInUser(input: UpsertSignIn): UserRecord {
  const email = normalizeEmail(input.email);
  if (!email) throw new Error("Sign-in did not include an email address.");
  const db = getDb();
  const now = new Date().toISOString();
  const existing = getUserByEmail(email);
  const name = input.name.trim() || email;
  const image = usableImage(input.image);

  if (!existing) {
    const isAdmin = input.bootstrapAdmin || input.devAdmin ? 1 : 0;
    const info = db
      .prepare(
        `INSERT INTO users (
           email, name, image, provider, provider_account_id, is_admin, disabled, created_at, last_sign_in_at
         ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      )
      .run(email, name, image, input.provider, input.providerAccountId, isAdmin, now, now);
    const id = Number(info.lastInsertRowid);
    writePermissions(id, input.initialPermissions ?? blankPermissions());
    if (input.bootstrapAdmin) writeAudit(now, "system", email, copy.access.bootstrapAudit);
    const created = getUserById(id);
    if (!created) throw new Error("Could not read the user that was just created.");
    return created;
  }

  let isAdmin = existing.isAdmin;
  let disabled = existing.disabled;
  let summary: string | null = null;
  if (input.devAdmin && (!existing.isAdmin || existing.disabled)) {
    isAdmin = true;
    disabled = false;
    summary = copy.access.devAdminAudit;
  } else if (input.bootstrapAdmin && !existing.isAdmin) {
    isAdmin = true;
    summary = copy.access.bootstrapAudit;
  }

  db.prepare(
    `UPDATE users
     SET name = ?, image = ?, provider = ?, provider_account_id = ?, is_admin = ?, disabled = ?, last_sign_in_at = ?
     WHERE id = ?`,
  ).run(
    name,
    image ?? existing.image,
    input.provider,
    input.providerAccountId || existing.providerAccountId,
    isAdmin ? 1 : 0,
    disabled ? 1 : 0,
    now,
    existing.id,
  );
  if (summary) writeAudit(now, "system", email, summary);
  const updated = getUserById(existing.id);
  if (!updated) throw new Error("Could not read the user that was just updated.");
  return updated;
}

export function saveUserAccess(input: {
  actorEmail: string;
  targetId: number;
  isAdmin: boolean;
  disabled: boolean;
  permissions: Record<ModuleId, AccessLevel>;
}): { ok: true } | { ok: false; error: "not_found" | "last_admin" } {
  const db = getDb();
  const summary = accessChangeSummary(input);
  const actorEmail = normalizeEmail(input.actorEmail) ?? input.actorEmail;

  const run = db.transaction(() => {
    const target = db.prepare("SELECT * FROM users WHERE id = ?").get(input.targetId) as UserSql | undefined;
    if (!target) return "not_found" as const;
    const active = db
      .prepare("SELECT COUNT(*) AS n FROM users WHERE is_admin = 1 AND disabled = 0")
      .get() as { n: number };
    if (
      lastAdminRemovalBlocked({
        activeAdminCount: active.n,
        targetIsActiveAdmin: target.is_admin === 1 && target.disabled === 0,
        nextIsAdmin: input.isAdmin,
        nextDisabled: input.disabled,
      })
    ) {
      return "last_admin" as const;
    }
    db.prepare("UPDATE users SET is_admin = ?, disabled = ? WHERE id = ?").run(
      input.isAdmin ? 1 : 0,
      input.disabled ? 1 : 0,
      target.id,
    );
    writePermissions(target.id, input.permissions);
    writeAudit(new Date().toISOString(), actorEmail, target.email, summary);
    return "ok" as const;
  });

  const status = run();
  if (status === "ok") return { ok: true };
  return { ok: false, error: status };
}

function writePermissions(userId: number, permissions: Record<ModuleId, AccessLevel>): void {
  const db = getDb();
  const statement = db.prepare(
    `INSERT INTO user_permissions (user_id, module, level) VALUES (?, ?, ?)
     ON CONFLICT(user_id, module) DO UPDATE SET level = excluded.level`,
  );
  for (const moduleId of MODULE_IDS) {
    statement.run(userId, moduleId, parseAccessLevel(permissions[moduleId]));
  }
}

function writeAudit(at: string, actorEmail: string, targetEmail: string, summary: string): void {
  getDb()
    .prepare("INSERT INTO access_audit (at, actor_email, target_email, summary) VALUES (?, ?, ?, ?)")
    .run(at, actorEmail, targetEmail, summary);
}

function loadPermissions(ids: number[]): Map<number, Record<ModuleId, AccessLevel>> {
  const grouped = new Map<number, Record<ModuleId, AccessLevel>>();
  for (const id of ids) grouped.set(id, blankPermissions());
  if (ids.length === 0) return grouped;
  const placeholders = ids.map(() => "?").join(", ");
  const rows = getDb()
    .prepare(`SELECT user_id, module, level FROM user_permissions WHERE user_id IN (${placeholders})`)
    .all(...ids) as { user_id: number; module: string; level: string }[];
  for (const row of rows) {
    const permissions = grouped.get(row.user_id);
    if (!permissions || !MODULE_IDS.includes(row.module as ModuleId)) continue;
    permissions[row.module as ModuleId] = parseAccessLevel(row.level);
  }
  return grouped;
}

function toRecord(row: UserSql, permissions: Record<ModuleId, AccessLevel> | undefined): UserRecord {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    image: row.image,
    provider: row.provider,
    providerAccountId: row.provider_account_id,
    isAdmin: row.is_admin === 1,
    disabled: row.disabled === 1,
    createdAt: row.created_at,
    lastSignInAt: row.last_sign_in_at,
    permissions: permissions ?? blankPermissions(),
  };
}

function usableImage(value: string | null): string | null {
  if (!value) return null;
  if (value.length > 120_000) return null;
  return value;
}
