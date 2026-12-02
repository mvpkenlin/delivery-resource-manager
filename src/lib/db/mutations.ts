/**
 * Writes. Screens never build SQL themselves; they call these functions
 * from server actions in `src/lib/actions.ts`.
 *
 * Expected problems (a missing name, a skill that is still in use) come back
 * as `{ ok: false, error }` codes. The action turns the code into a sentence.
 */

import { getDb } from "@/lib/db";
import { reseed } from "@/lib/db/seed";
import type {
  DeliveryMode,
  DevKind,
  DevStatus,
  EngagementKind,
  EngagementStatus,
  Role,
} from "@/lib/scheduling";

export type ErrorCode =
  | "required"
  | "bad_email"
  | "bad_dates"
  | "bad_number"
  | "bad_proficiency"
  | "not_found"
  | "skill_in_use"
  | "course_in_use"
  | "duplicate_code"
  | "duplicate_skill"
  | "duplicate_person_skill";

export type Result<T> = { ok: true; data: T } | { ok: false; error: ErrorCode };

function fail(error: ErrorCode): Result<never> {
  return { ok: false, error };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(value: string): string {
  return value.trim();
}

function validRange(start: string, end: string): boolean {
  return DATE.test(start) && DATE.test(end) && start <= end;
}

function isRole(value: string): value is Role {
  return value === "consultant" || value === "trainer" || value === "both";
}

function isKind(value: string): value is EngagementKind {
  return value === "project" || value === "training";
}

function isStatus(value: string): value is EngagementStatus {
  return (
    value === "planned" ||
    value === "confirmed" ||
    value === "in_progress" ||
    value === "completed" ||
    value === "cancelled"
  );
}

function isDelivery(value: string): value is DeliveryMode {
  return value === "onsite" || value === "online" || value === "hybrid";
}

function isDevKind(value: string): value is DevKind {
  return value === "course" || value === "skill" || value === "exam";
}

function isDevStatus(value: string): value is DevStatus {
  return (
    value === "not_started" ||
    value === "in_progress" ||
    value === "exam_booked" ||
    value === "passed" ||
    value === "failed"
  );
}

export function createPerson(input: {
  name: string;
  role: string;
  email: string;
  notes: string;
  photoUrl: string;
}): Result<{ id: number }> {
  const name = clean(input.name);
  const email = clean(input.email);
  const notes = clean(input.notes);
  const photo = clean(input.photoUrl);
  if (!name || !email || !isRole(input.role)) return fail("required");
  if (!EMAIL.test(email)) return fail("bad_email");
  const info = getDb()
    .prepare(
      `INSERT INTO people (name, role, email, notes, photo_url) VALUES (?, ?, ?, ?, ?)`,
    )
    .run(name, input.role, email, notes, photo || null);
  return { ok: true, data: { id: Number(info.lastInsertRowid) } };
}

export function updatePerson(input: {
  id: number;
  name: string;
  role: string;
  email: string;
  notes: string;
  photoUrl: string;
}): Result<{ id: number }> {
  const name = clean(input.name);
  const email = clean(input.email);
  if (!input.id || !name || !email || !isRole(input.role)) return fail("required");
  if (!EMAIL.test(email)) return fail("bad_email");
  const info = getDb()
    .prepare(
      `UPDATE people SET name = ?, role = ?, email = ?, notes = ?, photo_url = ? WHERE id = ?`,
    )
    .run(name, input.role, email, clean(input.notes), clean(input.photoUrl) || null, input.id);
  if (info.changes === 0) return fail("not_found");
  return { ok: true, data: { id: input.id } };
}

export function deletePerson(id: number): Result<{ id: number }> {
  const info = getDb().prepare("DELETE FROM people WHERE id = ?").run(id);
  if (info.changes === 0) return fail("not_found");
  return { ok: true, data: { id } };
}

export function addLeave(input: {
  personId: number;
  start: string;
  end: string;
  reason: string;
}): Result<{ id: number }> {
  const reason = clean(input.reason);
  if (!input.personId || !reason) return fail("required");
  if (!validRange(input.start, input.end)) return fail("bad_dates");
  const info = getDb()
    .prepare(
      `INSERT INTO unavailable_dates (person_id, start_date, end_date, reason) VALUES (?, ?, ?, ?)`,
    )
    .run(input.personId, input.start, input.end, reason);
  return { ok: true, data: { id: Number(info.lastInsertRowid) } };
}

export function deleteLeave(id: number): Result<{ id: number }> {
  getDb().prepare("DELETE FROM unavailable_dates WHERE id = ?").run(id);
  return { ok: true, data: { id } };
}

export function setPersonSkill(input: {
  personId: number;
  skillId: number;
  proficiency: number;
}): Result<{ id: number }> {
  if (!input.personId || !input.skillId) return fail("required");
  if (![1, 2, 3, 4, 5].includes(input.proficiency)) return fail("bad_proficiency");
  getDb()
    .prepare(
      `INSERT INTO person_skills (person_id, skill_id, proficiency) VALUES (?, ?, ?)
       ON CONFLICT(person_id, skill_id) DO UPDATE SET proficiency = excluded.proficiency`,
    )
    .run(input.personId, input.skillId, input.proficiency);
  return { ok: true, data: { id: input.personId } };
}

export function removePersonSkill(personId: number, skillId: number): Result<{ id: number }> {
  getDb()
    .prepare("DELETE FROM person_skills WHERE person_id = ? AND skill_id = ?")
    .run(personId, skillId);
  return { ok: true, data: { id: personId } };
}

export function saveCertification(input: {
  id?: number;
  personId: number;
  name: string;
  code: string;
  earnedOn: string;
  expiresOn: string;
}): Result<{ id: number }> {
  const name = clean(input.name);
  const code = clean(input.code).toUpperCase();
  if (!input.personId || !name || !code || !DATE.test(input.earnedOn)) return fail("required");
  const expires = clean(input.expiresOn);
  if (expires && !DATE.test(expires)) return fail("bad_dates");
  if (expires && expires < input.earnedOn) return fail("bad_dates");
  if (input.id) {
    const info = getDb()
      .prepare(
        `UPDATE certifications
         SET name = ?, code = ?, earned_on = ?, expires_on = ?
         WHERE id = ? AND person_id = ?`,
      )
      .run(name, code, input.earnedOn, expires || null, input.id, input.personId);
    if (info.changes === 0) return fail("not_found");
    return { ok: true, data: { id: input.id } };
  }
  const info = getDb()
    .prepare(
      `INSERT INTO certifications (person_id, name, code, earned_on, expires_on)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(input.personId, name, code, input.earnedOn, expires || null);
  return { ok: true, data: { id: Number(info.lastInsertRowid) } };
}

export function deleteCertification(id: number): Result<{ id: number }> {
  getDb().prepare("DELETE FROM certifications WHERE id = ?").run(id);
  return { ok: true, data: { id } };
}

export function setQualifiedCourses(personId: number, courseIds: number[]): Result<{ id: number }> {
  if (!personId) return fail("required");
  const db = getDb();
  const run = db.transaction(() => {
    db.prepare("DELETE FROM person_qualified_courses WHERE person_id = ?").run(personId);
    const insert = db.prepare(
      "INSERT INTO person_qualified_courses (person_id, course_id) VALUES (?, ?)",
    );
    for (const courseId of courseIds) insert.run(personId, courseId);
  });
  run();
  return { ok: true, data: { id: personId } };
}

export function saveDevelopmentItem(input: {
  id?: number;
  personId: number;
  kind: string;
  title: string;
  targetDate: string;
  status: string;
  notes: string;
}): Result<{ id: number }> {
  const title = clean(input.title);
  if (!input.personId || !title || !isDevKind(input.kind) || !isDevStatus(input.status)) {
    return fail("required");
  }
  if (!DATE.test(input.targetDate)) return fail("bad_dates");
  const notes = clean(input.notes);
  if (input.id) {
    const info = getDb()
      .prepare(
        `UPDATE development_items
         SET kind = ?, title = ?, target_date = ?, status = ?, notes = ?
         WHERE id = ? AND person_id = ?`,
      )
      .run(input.kind, title, input.targetDate, input.status, notes, input.id, input.personId);
    if (info.changes === 0) return fail("not_found");
    return { ok: true, data: { id: input.id } };
  }
  const info = getDb()
    .prepare(
      `INSERT INTO development_items (person_id, kind, title, target_date, status, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(input.personId, input.kind, title, input.targetDate, input.status, notes);
  return { ok: true, data: { id: Number(info.lastInsertRowid) } };
}

export function deleteDevelopmentItem(id: number): Result<{ id: number }> {
  getDb().prepare("DELETE FROM development_items WHERE id = ?").run(id);
  return { ok: true, data: { id } };
}

export function saveSkill(input: {
  id?: number;
  name: string;
  category: string;
}): Result<{ id: number }> {
  const name = clean(input.name);
  const category = clean(input.category);
  if (!name || !category) return fail("required");
  const db = getDb();
  const duplicate = db
    .prepare("SELECT id FROM skills WHERE lower(name) = lower(?) AND id != ?")
    .get(name, input.id ?? 0) as { id: number } | undefined;
  if (duplicate) return fail("duplicate_skill");
  if (input.id) {
    const info = db
      .prepare("UPDATE skills SET name = ?, category = ? WHERE id = ?")
      .run(name, category, input.id);
    if (info.changes === 0) return fail("not_found");
    return { ok: true, data: { id: input.id } };
  }
  const info = db.prepare("INSERT INTO skills (name, category) VALUES (?, ?)").run(name, category);
  return { ok: true, data: { id: Number(info.lastInsertRowid) } };
}

export function deleteSkill(id: number): Result<{ id: number }> {
  const row = getDb()
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM person_skills WHERE skill_id = ?) +
         (SELECT COUNT(*) FROM course_required_skills WHERE skill_id = ?) +
         (SELECT COUNT(*) FROM engagement_required_skills WHERE skill_id = ?) AS n`,
    )
    .get(id, id, id) as { n: number };
  if (row.n > 0) return fail("skill_in_use");
  const info = getDb().prepare("DELETE FROM skills WHERE id = ?").run(id);
  if (info.changes === 0) return fail("not_found");
  return { ok: true, data: { id } };
}

function replaceCourseLinks(courseId: number, skillIds: number[], certCodes: string[]) {
  const db = getDb();
  db.prepare("DELETE FROM course_required_skills WHERE course_id = ?").run(courseId);
  db.prepare("DELETE FROM course_required_certs WHERE course_id = ?").run(courseId);
  const skill = db.prepare(
    "INSERT INTO course_required_skills (course_id, skill_id) VALUES (?, ?)",
  );
  for (const skillId of skillIds) skill.run(courseId, skillId);
  const cert = db.prepare(
    "INSERT INTO course_required_certs (course_id, cert_code) VALUES (?, ?)",
  );
  for (const code of certCodes) cert.run(courseId, code);
}

export function saveCourse(input: {
  id?: number;
  code: string;
  title: string;
  durationDays: number;
  vendor: string;
  description: string;
  skillIds: number[];
  certCodes: string[];
}): Result<{ id: number }> {
  const code = clean(input.code).toUpperCase();
  const title = clean(input.title);
  const vendor = clean(input.vendor);
  if (!code || !title || !vendor) return fail("required");
  if (!Number.isFinite(input.durationDays) || input.durationDays <= 0) return fail("bad_number");
  const db = getDb();
  const duplicate = db
    .prepare("SELECT id FROM courses WHERE code = ? AND id != ?")
    .get(code, input.id ?? 0) as { id: number } | undefined;
  if (duplicate) return fail("duplicate_code");
  const certs = input.certCodes.map((item) => item.trim().toUpperCase()).filter(Boolean);
  const run = db.transaction(() => {
    if (input.id) {
      const info = db
        .prepare(
          `UPDATE courses
           SET code = ?, title = ?, duration_days = ?, vendor = ?, description = ?
           WHERE id = ?`,
        )
        .run(code, title, input.durationDays, vendor, clean(input.description), input.id);
      if (info.changes === 0) return fail("not_found");
      replaceCourseLinks(input.id, input.skillIds, certs);
      return { ok: true as const, data: { id: input.id } };
    }
    const info = db
      .prepare(
        `INSERT INTO courses (code, title, duration_days, vendor, description)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(code, title, input.durationDays, vendor, clean(input.description));
    const id = Number(info.lastInsertRowid);
    replaceCourseLinks(id, input.skillIds, certs);
    return { ok: true as const, data: { id } };
  });
  return run();
}

export function deleteCourse(id: number): Result<{ id: number }> {
  const row = getDb()
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM person_qualified_courses WHERE course_id = ?) +
         (SELECT COUNT(*) FROM engagements WHERE course_id = ?) AS n`,
    )
    .get(id, id) as { n: number };
  if (row.n > 0) return fail("course_in_use");
  const info = getDb().prepare("DELETE FROM courses WHERE id = ?").run(id);
  if (info.changes === 0) return fail("not_found");
  return { ok: true, data: { id } };
}

export function saveEngagement(input: {
  id?: number;
  kind: string;
  title: string;
  client: string;
  start: string;
  end: string;
  delivery: string;
  location: string;
  status: string;
  courseId: number | null;
  notes: string;
  skillIds: number[];
}): Result<{ id: number }> {
  const title = clean(input.title);
  const client = clean(input.client);
  if (!title || !client || !isKind(input.kind) || !isDelivery(input.delivery) || !isStatus(input.status)) {
    return fail("required");
  }
  if (!validRange(input.start, input.end)) return fail("bad_dates");
  const courseId = input.kind === "training" ? input.courseId : null;
  const db = getDb();
  const write = db.transaction((id: number) => {
    db.prepare("DELETE FROM engagement_required_skills WHERE engagement_id = ?").run(id);
    const link = db.prepare(
      "INSERT INTO engagement_required_skills (engagement_id, skill_id) VALUES (?, ?)",
    );
    for (const skillId of input.skillIds) link.run(id, skillId);
  });
  if (input.id) {
    const info = db
      .prepare(
        `UPDATE engagements
         SET kind = ?, title = ?, client = ?, start_date = ?, end_date = ?,
             delivery = ?, location = ?, status = ?, course_id = ?, notes = ?
         WHERE id = ?`,
      )
      .run(
        input.kind,
        title,
        client,
        input.start,
        input.end,
        input.delivery,
        clean(input.location),
        input.status,
        courseId,
        clean(input.notes),
        input.id,
      );
    if (info.changes === 0) return fail("not_found");
    write(input.id);
    return { ok: true, data: { id: input.id } };
  }
  const info = db
    .prepare(
      `INSERT INTO engagements
        (kind, title, client, start_date, end_date, delivery, location, status, course_id, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.kind,
      title,
      client,
      input.start,
      input.end,
      input.delivery,
      clean(input.location),
      input.status,
      courseId,
      clean(input.notes),
    );
  const id = Number(info.lastInsertRowid);
  write(id);
  return { ok: true, data: { id } };
}

export function deleteEngagement(id: number): Result<{ id: number }> {
  const info = getDb().prepare("DELETE FROM engagements WHERE id = ?").run(id);
  if (info.changes === 0) return fail("not_found");
  return { ok: true, data: { id } };
}

export function saveAssignment(input: {
  id?: number;
  personId: number;
  engagementId: number;
  start: string;
  end: string;
  roleLabel: string;
}): Result<{ id: number }> {
  if (!input.personId || !input.engagementId) return fail("required");
  if (!validRange(input.start, input.end)) return fail("bad_dates");
  const db = getDb();
  const person = db.prepare("SELECT id FROM people WHERE id = ?").get(input.personId);
  const engagement = db.prepare("SELECT id FROM engagements WHERE id = ?").get(input.engagementId);
  if (!person || !engagement) return fail("not_found");
  const role = clean(input.roleLabel);
  if (input.id) {
    const info = db
      .prepare(
        `UPDATE assignments
         SET person_id = ?, start_date = ?, end_date = ?, role_label = ?
         WHERE id = ? AND engagement_id = ?`,
      )
      .run(input.personId, input.start, input.end, role, input.id, input.engagementId);
    if (info.changes === 0) return fail("not_found");
    return { ok: true, data: { id: input.id } };
  }
  const info = db
    .prepare(
      `INSERT INTO assignments (person_id, engagement_id, start_date, end_date, role_label)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(input.personId, input.engagementId, input.start, input.end, role);
  return { ok: true, data: { id: Number(info.lastInsertRowid) } };
}

export function deleteAssignment(id: number): Result<{ id: number }> {
  getDb().prepare("DELETE FROM assignments WHERE id = ?").run(id);
  return { ok: true, data: { id } };
}

export function resetSampleData(): void {
  reseed(getDb());
}

export function markDatasetLive(): void {
  getDb()
    .prepare(
      `INSERT INTO app_meta (key, value) VALUES ('dataset', 'live')
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    )
    .run();
}
