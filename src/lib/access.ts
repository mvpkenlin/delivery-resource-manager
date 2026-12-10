/**
 * Who can see a module, and who can change it.
 *
 * This file does not open the database and does not know about Next.js.
 * Screens and server actions load a user, then call these functions.
 * The tests call them directly.
 *
 * Modules match the screens:
 * - dashboard, people, catalog (skills and courses)
 * - projects and training classes (both live under Projects & classes)
 * - schedule (the calendar and assignments)
 * - finder (Who's free?)
 *
 * Admin is not a level on those modules. An administrator can view and edit
 * all of them, and can open Users & Access. A disabled account can do none
 * of that, even if the admin box is still ticked.
 */

export const MODULE_IDS = [
  "dashboard",
  "people",
  "catalog",
  "projects",
  "training",
  "schedule",
  "finder",
] as const;

export type ModuleId = (typeof MODULE_IDS)[number];
export type AccessLevel = "none" | "view" | "edit";

export type AccessSnapshot = {
  isAdmin: boolean;
  disabled: boolean;
  permissions: Partial<Record<ModuleId, AccessLevel>>;
};

export type NavModule = ModuleId | "engagements" | "admin";

export const NAV_HREFS: Record<NavModule, string> = {
  dashboard: "/",
  people: "/people",
  catalog: "/catalog",
  engagements: "/engagements",
  projects: "/engagements",
  training: "/engagements",
  schedule: "/schedule",
  finder: "/finder",
  admin: "/admin/users",
};

const LEVELS = new Set<AccessLevel>(["none", "view", "edit"]);

export function blankPermissions(): Record<ModuleId, AccessLevel> {
  return {
    dashboard: "none",
    people: "none",
    catalog: "none",
    projects: "none",
    training: "none",
    schedule: "none",
    finder: "none",
  };
}

export function viewAllPermissions(): Record<ModuleId, AccessLevel> {
  return fill("view");
}

export function editAllPermissions(): Record<ModuleId, AccessLevel> {
  return fill("edit");
}

function fill(level: AccessLevel): Record<ModuleId, AccessLevel> {
  const permissions = blankPermissions();
  for (const moduleId of MODULE_IDS) permissions[moduleId] = level;
  return permissions;
}

export function parseAccessLevel(value: unknown): AccessLevel {
  return typeof value === "string" && LEVELS.has(value as AccessLevel) ? (value as AccessLevel) : "none";
}

/** Disabled accounts lose every module. Admins can edit every module. */
export function levelFor(user: AccessSnapshot, module: ModuleId): AccessLevel {
  if (user.disabled) return "none";
  if (user.isAdmin) return "edit";
  const level = user.permissions[module];
  return level === "view" || level === "edit" ? level : "none";
}

export function canView(user: AccessSnapshot, module: ModuleId): boolean {
  return levelFor(user, module) !== "none";
}

export function canEdit(user: AccessSnapshot, module: ModuleId): boolean {
  return levelFor(user, module) === "edit";
}

/**
 * A new colleague who is not an admin and has no module yet.
 * Disabled accounts are a separate page, not this waiting state.
 */
export function isPending(user: AccessSnapshot): boolean {
  if (user.disabled || user.isAdmin) return false;
  return MODULE_IDS.every((module) => levelFor(user, module) === "none");
}

export function moduleForEngagementKind(kind: string): "projects" | "training" | null {
  if (kind === "project") return "projects";
  if (kind === "training") return "training";
  return null;
}

export function visibleNav(user: AccessSnapshot): NavModule[] {
  const items: NavModule[] = [];
  if (canView(user, "dashboard")) items.push("dashboard");
  if (canView(user, "people")) items.push("people");
  if (canView(user, "catalog")) items.push("catalog");
  if (canView(user, "projects") || canView(user, "training")) items.push("engagements");
  if (canView(user, "schedule")) items.push("schedule");
  if (canView(user, "finder")) items.push("finder");
  if (user.isAdmin && !user.disabled) items.push("admin");
  return items;
}

/** Where to send someone who cannot open the page they asked for. */
export function firstAllowedPath(user: AccessSnapshot): string {
  if (user.disabled) return "/disabled";
  for (const moduleId of MODULE_IDS) {
    if (canView(user, moduleId)) return NAV_HREFS[moduleId];
  }
  return "/pending";
}

/**
 * True when this save would leave zero active administrators.
 * An active administrator is an admin who is not disabled.
 */
export function lastAdminRemovalBlocked(input: {
  activeAdminCount: number;
  targetIsActiveAdmin: boolean;
  nextIsAdmin: boolean;
  nextDisabled: boolean;
}): boolean {
  if (!input.targetIsActiveAdmin) return false;
  const staysActive = input.nextIsAdmin && !input.nextDisabled;
  if (staysActive) return false;
  return input.activeAdminCount <= 1;
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (!email.includes("@") || email.startsWith("@") || email.endsWith("@") || email.includes(" ")) return null;
  return email;
}

/** Comma-separated emails. Blank entries and values that are not emails are dropped. */
export function parseEmailList(raw: string | null | undefined): string[] {
  const seen = new Set<string>();
  for (const part of (raw ?? "").split(",")) {
    const email = normalizeEmail(part);
    if (email) seen.add(email);
  }
  return [...seen];
}

export function isBootstrapAdmin(email: string, admins: readonly string[]): boolean {
  const normalized = normalizeEmail(email);
  return normalized !== null && admins.includes(normalized);
}

/**
 * Empty means every Microsoft tenant is allowed, including personal accounts.
 * Comparison is case-insensitive.
 */
export function parseTenantAllowList(raw: string | null | undefined): string[] | null {
  const ids = (raw ?? "")
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  return ids.length > 0 ? ids : null;
}

export function tenantAllowed(tid: string | null | undefined, allowed: readonly string[] | null): boolean {
  if (!allowed || allowed.length === 0) return true;
  if (!tid?.trim()) return false;
  return allowed.includes(tid.trim().toLowerCase());
}

export function emailFromIdentity(userEmail: unknown, profile: object | null | undefined): string | null {
  const fromUser = normalizeEmail(userEmail);
  if (fromUser) return fromUser;
  if (!profile) return null;
  const record = profile as Record<string, unknown>;
  const direct = normalizeEmail(record.email);
  if (direct) return direct;
  const preferred = normalizeEmail(record.preferred_username);
  if (preferred) return preferred;
  const verified = record.verified_primary_email;
  if (Array.isArray(verified)) {
    for (const item of verified) {
      const email = normalizeEmail(item);
      if (email) return email;
    }
  }
  return null;
}

/** Personal Microsoft accounts use this tenant id on the common endpoint. */
export const MICROSOFT_PERSONAL_TENANT = "9188040d-6c67-4c5b-b112-36a304b66dad";

export function tenantIdFrom(profile: object | null | undefined, idToken: string | null | undefined): string | null {
  if (profile && "tid" in profile && typeof profile.tid === "string" && profile.tid.trim()) {
    return profile.tid.trim();
  }
  if (!idToken) return null;
  const part = idToken.split(".")[1];
  if (!part) return null;
  try {
    const json = JSON.parse(decodeBase64Url(part)) as { tid?: unknown };
    return typeof json.tid === "string" && json.tid.trim() ? json.tid.trim() : null;
  } catch {
    return null;
  }
}

function decodeBase64Url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  return Buffer.from(padded + pad, "base64").toString("utf8");
}

/** Only same-site paths. Rejects protocol-relative and absolute URLs. */
export function safeCallbackPath(value: unknown): string {
  if (typeof value !== "string") return "/";
  const path = value.trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\") || path.includes("://")) return "/";
  return path;
}

export function providerConfigured(id: string | undefined, secret: string | undefined): boolean {
  return Boolean(id?.trim() && secret?.trim());
}

/**
 * Pretend accounts exist only for `npm run dev` before OAuth is configured.
 * Production never enables them, even if someone sets NODE_ENV wrong in a
 * half-configured way: production is rejected first.
 */
export function devLoginEnabled(input: {
  nodeEnv: string | undefined;
  microsoftConfigured: boolean;
  googleConfigured: boolean;
}): boolean {
  if (input.nodeEnv === "production") return false;
  if (input.microsoftConfigured || input.googleConfigured) return false;
  return true;
}

export function currentDevLoginEnabled(): boolean {
  return devLoginEnabled({
    nodeEnv: process.env.NODE_ENV,
    microsoftConfigured: providerConfigured(
      process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
      process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
    ),
    googleConfigured: providerConfigured(process.env.AUTH_GOOGLE_ID, process.env.AUTH_GOOGLE_SECRET),
  });
}

export function microsoftConfigured(): boolean {
  return providerConfigured(process.env.AUTH_MICROSOFT_ENTRA_ID_ID, process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET);
}

export function googleConfigured(): boolean {
  return providerConfigured(process.env.AUTH_GOOGLE_ID, process.env.AUTH_GOOGLE_SECRET);
}

export function displayName(userName: unknown, profile: object | null | undefined, email: string): string {
  if (typeof userName === "string" && userName.trim()) return userName.trim();
  if (profile && "name" in profile && typeof profile.name === "string" && profile.name.trim()) {
    return profile.name.trim();
  }
  return email;
}

export function accessChangeSummary(input: {
  isAdmin: boolean;
  disabled: boolean;
  permissions: Record<ModuleId, AccessLevel>;
}): string {
  const modules = MODULE_IDS.map((module) => `${module}=${input.permissions[module]}`).join(", ");
  return `admin=${input.isAdmin ? "yes" : "no"}; disabled=${input.disabled ? "yes" : "no"}; ${modules}`;
}
