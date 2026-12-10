/**
 * Forms post to these functions. They check the input, write to SQLite,
 * then refresh the screens.
 *
 * A problem the user can fix (missing name, overlapping dates they have not
 * confirmed) sends them back to the same page with `?error=` or `?draft=1`.
 * The page reads that and explains it. The English sentences stay in i18n.
 */

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireEdit, requireEngagementEdit } from "@/lib/auth";
import { getEngagement, previewAssignment } from "@/lib/db/queries";
import {
  type ErrorCode,
  addLeave,
  createPerson,
  deleteAssignment,
  deleteCertification,
  deleteCourse,
  deleteDevelopmentItem,
  deleteEngagement,
  deleteLeave,
  deletePerson,
  deleteSkill,
  markDatasetLive,
  removePersonSkill,
  resetSampleData,
  saveAssignment,
  saveCertification,
  saveCourse,
  saveDevelopmentItem,
  saveEngagement,
  saveSkill,
  setPersonSkill,
  setQualifiedCourses,
  updatePerson,
  type Result,
} from "@/lib/db/mutations";

function refresh() {
  revalidatePath("/", "layout");
}

function withError(path: string, code: ErrorCode): string {
  const [base, query = ""] = path.split("?");
  const params = new URLSearchParams(query);
  params.set("error", code);
  return `${base}?${params.toString()}`;
}

function reject(path: string, result: Result<unknown>): asserts result is { ok: true; data: unknown } {
  if (!result.ok) redirect(withError(path, result.error));
}

function str(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function num(form: FormData, key: string): number {
  const value = Number(str(form, key));
  return Number.isFinite(value) ? value : 0;
}

function nums(form: FormData, key: string): number[] {
  return form
    .getAll(key)
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value) && value > 0);
}

export async function createPersonAction(form: FormData) {
  await requireEdit("people");
  const result = createPerson({
    name: str(form, "name"),
    role: str(form, "role"),
    email: str(form, "email"),
    notes: str(form, "notes"),
    photoUrl: str(form, "photo_url"),
  });
  reject("/people", result);
  refresh();
  redirect(`/people/${result.data.id}`);
}

export async function updatePersonAction(form: FormData) {
  await requireEdit("people");
  const id = num(form, "id");
  const result = updatePerson({
    id,
    name: str(form, "name"),
    role: str(form, "role"),
    email: str(form, "email"),
    notes: str(form, "notes"),
    photoUrl: str(form, "photo_url"),
  });
  reject(`/people/${id}`, result);
  refresh();
  redirect(`/people/${id}`);
}

export async function deletePersonAction(form: FormData) {
  await requireEdit("people");
  const id = num(form, "id");
  const result = deletePerson(id);
  reject(`/people/${id}`, result);
  refresh();
  redirect("/people");
}

export async function addLeaveAction(form: FormData) {
  await requireEdit("people");
  const personId = num(form, "person_id");
  const result = addLeave({
    personId,
    start: str(form, "start_date"),
    end: str(form, "end_date"),
    reason: str(form, "reason"),
  });
  reject(`/people/${personId}`, result);
  refresh();
  redirect(`/people/${personId}`);
}

export async function deleteLeaveAction(form: FormData) {
  await requireEdit("people");
  const personId = num(form, "person_id");
  deleteLeave(num(form, "id"));
  refresh();
  redirect(`/people/${personId}`);
}

export async function setSkillAction(form: FormData) {
  await requireEdit("people");
  const personId = num(form, "person_id");
  const result = setPersonSkill({
    personId,
    skillId: num(form, "skill_id"),
    proficiency: num(form, "proficiency"),
  });
  reject(`/people/${personId}`, result);
  refresh();
  redirect(`/people/${personId}`);
}

export async function removeSkillAction(form: FormData) {
  await requireEdit("people");
  const personId = num(form, "person_id");
  removePersonSkill(personId, num(form, "skill_id"));
  refresh();
  redirect(`/people/${personId}`);
}

export async function saveCertAction(form: FormData) {
  await requireEdit("people");
  const personId = num(form, "person_id");
  const id = num(form, "id");
  const result = saveCertification({
    id: id || undefined,
    personId,
    name: str(form, "name"),
    code: str(form, "code"),
    earnedOn: str(form, "earned_on"),
    expiresOn: str(form, "expires_on"),
  });
  reject(`/people/${personId}`, result);
  refresh();
  redirect(`/people/${personId}`);
}

export async function deleteCertAction(form: FormData) {
  await requireEdit("people");
  const personId = num(form, "person_id");
  deleteCertification(num(form, "id"));
  refresh();
  redirect(`/people/${personId}`);
}

export async function saveQualifiedAction(form: FormData) {
  await requireEdit("people");
  const personId = num(form, "person_id");
  const result = setQualifiedCourses(personId, nums(form, "course_id"));
  reject(`/people/${personId}`, result);
  refresh();
  redirect(`/people/${personId}`);
}

export async function saveDevAction(form: FormData) {
  await requireEdit("people");
  const personId = num(form, "person_id");
  const id = num(form, "id");
  const result = saveDevelopmentItem({
    id: id || undefined,
    personId,
    kind: str(form, "kind"),
    title: str(form, "title"),
    targetDate: str(form, "target_date"),
    status: str(form, "status"),
    notes: str(form, "notes"),
  });
  reject(`/people/${personId}`, result);
  refresh();
  redirect(`/people/${personId}`);
}

export async function deleteDevAction(form: FormData) {
  await requireEdit("people");
  const personId = num(form, "person_id");
  deleteDevelopmentItem(num(form, "id"));
  refresh();
  redirect(`/people/${personId}`);
}

export async function saveSkillCatalogAction(form: FormData) {
  await requireEdit("catalog");
  const id = num(form, "id");
  const result = saveSkill({
    id: id || undefined,
    name: str(form, "name"),
    category: str(form, "category"),
  });
  reject("/catalog?tab=skills", result);
  refresh();
  redirect("/catalog?tab=skills");
}

export async function deleteSkillCatalogAction(form: FormData) {
  await requireEdit("catalog");
  const result = deleteSkill(num(form, "id"));
  reject("/catalog?tab=skills", result);
  refresh();
  redirect("/catalog?tab=skills");
}

export async function saveCourseAction(form: FormData) {
  await requireEdit("catalog");
  const id = num(form, "id");
  const back = id ? `/catalog?edit=${id}` : "/catalog";
  const result = saveCourse({
    id: id || undefined,
    code: str(form, "code"),
    title: str(form, "title"),
    durationDays: Number(str(form, "duration_days")),
    vendor: str(form, "vendor"),
    description: str(form, "description"),
    skillIds: nums(form, "skill_id"),
    certCodes: str(form, "cert_codes").split(","),
  });
  reject(back, result);
  refresh();
  redirect("/catalog");
}

export async function deleteCourseAction(form: FormData) {
  await requireEdit("catalog");
  const result = deleteCourse(num(form, "id"));
  reject("/catalog", result);
  refresh();
  redirect("/catalog");
}

export async function saveEngagementAction(form: FormData) {
  const id = num(form, "id");
  const kind = str(form, "kind");
  if (id) {
    const existing = getEngagement(id);
    if (!existing) redirect("/engagements");
    await requireEngagementEdit(existing.kind);
    if (existing.kind !== kind) await requireEngagementEdit(kind);
  } else {
    await requireEngagementEdit(kind);
  }
  const course = num(form, "course_id");
  const back = id ? `/engagements/${id}` : "/engagements/new";
  const result = saveEngagement({
    id: id || undefined,
    kind,
    title: str(form, "title"),
    client: str(form, "client"),
    start: str(form, "start_date"),
    end: str(form, "end_date"),
    delivery: str(form, "delivery"),
    location: str(form, "location"),
    status: str(form, "status"),
    courseId: course || null,
    notes: str(form, "notes"),
    skillIds: nums(form, "skill_id"),
  });
  reject(back, result);
  refresh();
  redirect(`/engagements/${result.data.id}`);
}

export async function deleteEngagementAction(form: FormData) {
  const id = num(form, "id");
  const existing = getEngagement(id);
  if (!existing) redirect("/engagements");
  await requireEngagementEdit(existing.kind);
  const result = deleteEngagement(id);
  reject(`/engagements/${id}`, result);
  refresh();
  redirect("/engagements");
}

export async function assignPersonAction(form: FormData) {
  await requireEdit("schedule");
  const engagementId = num(form, "engagement_id");
  const personId = num(form, "person_id");
  const start = str(form, "start_date");
  const end = str(form, "end_date");
  const role = str(form, "role_label");
  const assignmentId = num(form, "assignment_id") || undefined;
  const back = `/engagements/${engagementId}`;
  if (!personId || !start || !end) redirect(withError(back, "required"));
  if (start > end) redirect(withError(back, "bad_dates"));

  const warnings = previewAssignment({
    personId,
    engagementId,
    start,
    end,
    ignoreAssignmentId: assignmentId,
  });
  if (!warnings) redirect(withError(back, "not_found"));
  if (warnings.length > 0 && str(form, "acknowledge") !== "yes") {
    const params = new URLSearchParams({
      draft: "1",
      personId: String(personId),
      start,
      end,
      role,
    });
    if (assignmentId) params.set("assignmentId", String(assignmentId));
    redirect(`${back}?${params.toString()}`);
  }

  const result = saveAssignment({
    id: assignmentId,
    personId,
    engagementId,
    start,
    end,
    roleLabel: role,
  });
  reject(back, result);
  refresh();
  redirect(back);
}

export async function deleteAssignmentAction(form: FormData) {
  await requireEdit("schedule");
  const engagementId = num(form, "engagement_id");
  deleteAssignment(num(form, "id"));
  refresh();
  redirect(`/engagements/${engagementId}`);
}

export async function resetSampleAction() {
  await requireAdmin();
  resetSampleData();
  refresh();
  redirect("/");
}

export async function markLiveAction() {
  await requireAdmin();
  markDatasetLive();
  refresh();
  redirect("/");
}
