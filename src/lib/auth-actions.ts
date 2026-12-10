"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  MODULE_IDS,
  blankPermissions,
  currentDevLoginEnabled,
  googleConfigured,
  microsoftConfigured,
  parseAccessLevel,
  safeCallbackPath,
} from "@/lib/access";
import { requireAdmin, signIn, signOut } from "@/lib/auth";
import { saveUserAccess } from "@/lib/db/users";

function callbackFrom(form: FormData): string {
  return safeCallbackPath(form.get("callbackUrl"));
}

export async function signOutAction() {
  await signOut({ redirectTo: "/signin" });
}

export async function signInMicrosoftAction(form: FormData) {
  if (!microsoftConfigured()) redirect("/signin?error=config");
  await signIn("microsoft-entra-id", { redirectTo: callbackFrom(form) });
}

export async function signInGoogleAction(form: FormData) {
  if (!googleConfigured()) redirect("/signin?error=config");
  await signIn("google", { redirectTo: callbackFrom(form) });
}

export async function signInDevAdminAction() {
  if (!currentDevLoginEnabled()) redirect("/signin?error=config");
  await signIn("dev-admin", { redirectTo: "/" });
}

export async function signInDevViewerAction() {
  if (!currentDevLoginEnabled()) redirect("/signin?error=config");
  await signIn("dev-viewer", { redirectTo: "/" });
}

export async function saveAccessAction(form: FormData) {
  const actor = await requireAdmin();
  const targetId = Number(form.get("user_id"));
  const permissions = blankPermissions();
  for (const moduleId of MODULE_IDS) {
    permissions[moduleId] = parseAccessLevel(form.get(`perm_${moduleId}`));
  }
  const result = saveUserAccess({
    actorEmail: actor.email,
    targetId: Number.isFinite(targetId) ? targetId : 0,
    isAdmin: form.get("is_admin") === "yes",
    disabled: form.get("disabled") === "yes",
    permissions,
  });
  revalidatePath("/", "layout");
  if (!result.ok) redirect(`/admin/users?error=${result.error}`);
  redirect("/admin/users");
}
