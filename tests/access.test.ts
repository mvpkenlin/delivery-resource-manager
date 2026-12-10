/**
 * Permission rules: view versus edit, people waiting for access,
 * and the last-administrator lock. These tests do not open the database.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  type AccessSnapshot,
  blankPermissions,
  canEdit,
  canView,
  devLoginEnabled,
  emailFromIdentity,
  firstAllowedPath,
  isBootstrapAdmin,
  isPending,
  lastAdminRemovalBlocked,
  levelFor,
  moduleForEngagementKind,
  normalizeEmail,
  parseEmailList,
  parseTenantAllowList,
  safeCallbackPath,
  tenantAllowed,
  tenantIdFrom,
  viewAllPermissions,
  visibleNav,
  MICROSOFT_PERSONAL_TENANT,
} from "../src/lib/access.ts";

function user(partial: Partial<AccessSnapshot> & Pick<AccessSnapshot, "isAdmin" | "disabled">): AccessSnapshot {
  return {
    isAdmin: partial.isAdmin,
    disabled: partial.disabled,
    permissions: partial.permissions ?? blankPermissions(),
  };
}

describe("view and edit", () => {
  it("lets a view user open a module and blocks changes", () => {
    const viewer = user({
      isAdmin: false,
      disabled: false,
      permissions: { ...blankPermissions(), people: "view", catalog: "edit" },
    });
    assert.equal(canView(viewer, "people"), true);
    assert.equal(canEdit(viewer, "people"), false);
    assert.equal(levelFor(viewer, "people"), "view");
    assert.equal(canView(viewer, "catalog"), true);
    assert.equal(canEdit(viewer, "catalog"), true);
    assert.equal(canView(viewer, "schedule"), false);
    assert.equal(canEdit(viewer, "schedule"), false);
  });

  it("treats a missing level as no access", () => {
    const viewer = user({ isAdmin: false, disabled: false, permissions: {} });
    assert.equal(canView(viewer, "dashboard"), false);
    assert.equal(levelFor(viewer, "dashboard"), "none");
  });

  it("gives an administrator edit on every module even when levels are empty", () => {
    const admin = user({ isAdmin: true, disabled: false });
    assert.equal(canEdit(admin, "projects"), true);
    assert.equal(canView(admin, "training"), true);
    assert.equal(visibleNav(admin).includes("admin"), true);
  });

  it("gives a disabled administrator nothing, including the admin page", () => {
    const admin = user({ isAdmin: true, disabled: true, permissions: viewAllPermissions() });
    assert.equal(canView(admin, "dashboard"), false);
    assert.equal(canEdit(admin, "people"), false);
    assert.deepEqual(visibleNav(admin), []);
    assert.equal(firstAllowedPath(admin), "/disabled");
  });

  it("hides modules the user cannot view and keeps projects and classes on one link", () => {
    const viewer = user({
      isAdmin: false,
      disabled: false,
      permissions: { ...blankPermissions(), projects: "view", finder: "edit" },
    });
    assert.deepEqual(visibleNav(viewer), ["engagements", "finder"]);
    assert.equal(firstAllowedPath(viewer), "/engagements");
  });
});

describe("pending users", () => {
  it("treats a new non-admin with no modules as waiting", () => {
    const pending = user({ isAdmin: false, disabled: false });
    assert.equal(isPending(pending), true);
    assert.equal(firstAllowedPath(pending), "/pending");
    assert.deepEqual(visibleNav(pending), []);
  });

  it("does not treat an administrator or a disabled account as waiting", () => {
    assert.equal(isPending(user({ isAdmin: true, disabled: false })), false);
    assert.equal(isPending(user({ isAdmin: false, disabled: true })), false);
  });

  it("stops waiting as soon as one module is visible", () => {
    const viewer = user({
      isAdmin: false,
      disabled: false,
      permissions: { ...blankPermissions(), schedule: "view" },
    });
    assert.equal(isPending(viewer), false);
    assert.equal(firstAllowedPath(viewer), "/schedule");
  });
});

describe("last administrator", () => {
  const only = { activeAdminCount: 1, targetIsActiveAdmin: true };

  it("blocks turning off or disabling the only active administrator", () => {
    assert.equal(lastAdminRemovalBlocked({ ...only, nextIsAdmin: false, nextDisabled: false }), true);
    assert.equal(lastAdminRemovalBlocked({ ...only, nextIsAdmin: true, nextDisabled: true }), true);
    assert.equal(lastAdminRemovalBlocked({ ...only, nextIsAdmin: false, nextDisabled: true }), true);
  });

  it("allows the only administrator to keep the role, including while levels change", () => {
    assert.equal(lastAdminRemovalBlocked({ ...only, nextIsAdmin: true, nextDisabled: false }), false);
  });

  it("allows removing an administrator when another active administrator remains", () => {
    assert.equal(
      lastAdminRemovalBlocked({
        activeAdminCount: 2,
        targetIsActiveAdmin: true,
        nextIsAdmin: false,
        nextDisabled: false,
      }),
      false,
    );
    assert.equal(
      lastAdminRemovalBlocked({
        activeAdminCount: 2,
        targetIsActiveAdmin: true,
        nextIsAdmin: true,
        nextDisabled: true,
      }),
      false,
    );
  });

  it("ignores changes to someone who is not an active administrator", () => {
    assert.equal(
      lastAdminRemovalBlocked({
        activeAdminCount: 1,
        targetIsActiveAdmin: false,
        nextIsAdmin: false,
        nextDisabled: true,
      }),
      false,
    );
  });
});

describe("sign-in helpers", () => {
  it("normalizes bootstrap emails and ignores junk", () => {
    assert.deepEqual(parseEmailList(" Ken@Example.com, not-an-email, ,ken@example.com "), ["ken@example.com"]);
    assert.equal(isBootstrapAdmin("Ken@Example.com", parseEmailList("ken@example.com")), true);
    assert.equal(isBootstrapAdmin("other@example.com", parseEmailList("ken@example.com")), false);
    assert.equal(normalizeEmail("  A@B.com "), "a@b.com");
    assert.equal(normalizeEmail("nope"), null);
  });

  it("allows every tenant until a list is set, and compares ids case-insensitively", () => {
    assert.equal(parseTenantAllowList("  "), null);
    assert.equal(tenantAllowed("anything", null), true);
    assert.equal(tenantAllowed(null, ["abc"]), false);
    const allowed = parseTenantAllowList(`AAA, ${MICROSOFT_PERSONAL_TENANT}`);
    assert.equal(tenantAllowed("aaa", allowed), true);
    assert.equal(tenantAllowed(MICROSOFT_PERSONAL_TENANT.toUpperCase(), allowed), true);
    assert.equal(tenantAllowed("other-tenant", allowed), false);
  });

  it("reads an email from the account, then the Microsoft profile", () => {
    assert.equal(emailFromIdentity("A@B.com", { email: "other@b.com" }), "a@b.com");
    assert.equal(emailFromIdentity(null, { preferred_username: "Person@Contoso.com" }), "person@contoso.com");
    assert.equal(emailFromIdentity(null, { preferred_username: "not-an-email" }), null);
    assert.equal(emailFromIdentity(null, { verified_primary_email: ["Work@Contoso.com"] }), "work@contoso.com");
  });

  it("reads the tenant id from the profile or the id token", () => {
    assert.equal(tenantIdFrom({ tid: "tenant-1" }, null), "tenant-1");
    const payload = Buffer.from(JSON.stringify({ tid: "tenant-2" })).toString("base64url");
    assert.equal(tenantIdFrom(null, `header.${payload}.sig`), "tenant-2");
    assert.equal(tenantIdFrom(null, "not-a-token"), null);
  });

  it("keeps development sign-in off in production and off once a provider is configured", () => {
    assert.equal(devLoginEnabled({ nodeEnv: "development", microsoftConfigured: false, googleConfigured: false }), true);
    assert.equal(devLoginEnabled({ nodeEnv: "test", microsoftConfigured: false, googleConfigured: false }), true);
    assert.equal(devLoginEnabled({ nodeEnv: "production", microsoftConfigured: false, googleConfigured: false }), false);
    assert.equal(devLoginEnabled({ nodeEnv: "development", microsoftConfigured: true, googleConfigured: false }), false);
    assert.equal(devLoginEnabled({ nodeEnv: "development", microsoftConfigured: false, googleConfigured: true }), false);
  });

  it("only accepts same-site callback paths", () => {
    assert.equal(safeCallbackPath("/people/4"), "/people/4");
    assert.equal(safeCallbackPath("/catalog?tab=skills"), "/catalog?tab=skills");
    assert.equal(safeCallbackPath("https://evil.example/steal"), "/");
    assert.equal(safeCallbackPath("//evil.example"), "/");
    assert.equal(safeCallbackPath("/%5C%5Cevil"), "/%5C%5Cevil");
    assert.equal(safeCallbackPath("/\\\\evil"), "/");
    assert.equal(safeCallbackPath(null), "/");
  });

  it("maps engagement kinds onto the project and training modules", () => {
    assert.equal(moduleForEngagementKind("project"), "projects");
    assert.equal(moduleForEngagementKind("training"), "training");
    assert.equal(moduleForEngagementKind("other"), null);
  });
});
