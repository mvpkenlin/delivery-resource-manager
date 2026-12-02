/**
 * Reads for the screens. Writes live in `mutations.ts`.
 *
 * The desk is one office, so these queries load small tables and shape them
 * in JavaScript. The clash rules themselves are in `src/lib/scheduling.ts`.
 */

import { getDb } from "@/lib/db";
import {
  type Conflict,
  type DeliveryMode,
  type DevKind,
  type DevStatus,
  type EngagementKind,
  type EngagementStatus,
  type Role,
  addDays,
  certExpiryState,
  detectAssignmentConflicts,
  eachDate,
  endOfMonth,
  isDevelopmentOverdue,
  rangesOverlap,
  startOfMonth,
  startOfWeek,
  todayIso,
  utilization,
} from "@/lib/scheduling";

export type Skill = { id: number; name: string; category: string; people: number };
export type Course = {
  id: number;
  code: string;
  title: string;
  durationDays: number;
  vendor: string;
  description: string;
  skillIds: number[];
  certCodes: string[];
};
export type Cert = {
  id: number;
  name: string;
  code: string;
  earnedOn: string;
  expiresOn: string | null;
};
export type DevItem = {
  id: number;
  kind: DevKind;
  title: string;
  targetDate: string;
  status: DevStatus;
  notes: string;
  overdue: boolean;
};
export type Leave = { id: number; start: string; end: string; reason: string };
export type PersonSkill = { id: number; name: string; category: string; proficiency: number };

export type PersonDetail = {
  id: number;
  name: string;
  role: Role;
  email: string;
  notes: string;
  photoUrl: string | null;
  skills: PersonSkill[];
  certifications: Cert[];
  qualifiedCourseIds: number[];
  development: DevItem[];
  unavailable: Leave[];
};

export type AssignmentView = {
  id: number;
  personId: number;
  personName: string;
  engagementId: number;
  title: string;
  client: string;
  kind: EngagementKind;
  start: string;
  end: string;
  roleLabel: string;
  delivery: DeliveryMode;
  location: string;
  status: EngagementStatus;
  warnings: Conflict[];
};

type BookingRow = {
  id: number;
  person_id: number;
  person_name: string;
  engagement_id: number;
  title: string;
  client: string;
  kind: EngagementKind;
  start_date: string;
  end_date: string;
  role_label: string;
  delivery: DeliveryMode;
  location: string;
  status: EngagementStatus;
  course_id: number | null;
  course_code: string | null;
  course_title: string | null;
};

function bookings(): BookingRow[] {
  return getDb()
    .prepare(
      `SELECT a.id, a.person_id, p.name AS person_name, a.engagement_id,
              e.title, e.client, e.kind, a.start_date, a.end_date, a.role_label,
              e.delivery, e.location, e.status, e.course_id,
              c.code AS course_code, c.title AS course_title
       FROM assignments a
       JOIN people p ON p.id = a.person_id
       JOIN engagements e ON e.id = a.engagement_id
       LEFT JOIN courses c ON c.id = e.course_id
       ORDER BY a.start_date, p.name`,
    )
    .all() as BookingRow[];
}

function leaveRows(): { id: number; person_id: number; start_date: string; end_date: string; reason: string }[] {
  return getDb()
    .prepare(
      `SELECT id, person_id, start_date, end_date, reason
       FROM unavailable_dates ORDER BY start_date`,
    )
    .all() as { id: number; person_id: number; start_date: string; end_date: string; reason: string }[];
}

function qualifiedIds(): Map<number, number[]> {
  const rows = getDb()
    .prepare("SELECT person_id, course_id FROM person_qualified_courses")
    .all() as { person_id: number; course_id: number }[];
  const map = new Map<number, number[]>();
  for (const row of rows) {
    const list = map.get(row.person_id) ?? [];
    list.push(row.course_id);
    map.set(row.person_id, list);
  }
  return map;
}

function warningsFor(
  booking: BookingRow,
  all: BookingRow[],
  leave: ReturnType<typeof leaveRows>,
  qualified: Map<number, number[]>,
  ignoreAssignmentId?: number,
): Conflict[] {
  return detectAssignmentConflicts({
    start: booking.start_date,
    end: booking.end_date,
    engagement: {
      kind: booking.kind,
      courseId: booking.course_id,
      courseCode: booking.course_code,
      courseTitle: booking.course_title,
    },
    qualifiedCourseIds: qualified.get(booking.person_id) ?? [],
    otherAssignments: all
      .filter((row) => row.person_id === booking.person_id)
      .map((row) => ({
        id: row.id,
        engagementTitle: row.title,
        start: row.start_date,
        end: row.end_date,
      })),
    unavailable: leave
      .filter((row) => row.person_id === booking.person_id)
      .map((row) => ({
        start: row.start_date,
        end: row.end_date,
        reason: row.reason,
      })),
    ignoreAssignmentId,
  });
}

function toView(
  booking: BookingRow,
  all: BookingRow[],
  leave: ReturnType<typeof leaveRows>,
  qualified: Map<number, number[]>,
): AssignmentView {
  return {
    id: booking.id,
    personId: booking.person_id,
    personName: booking.person_name,
    engagementId: booking.engagement_id,
    title: booking.title,
    client: booking.client,
    kind: booking.kind,
    start: booking.start_date,
    end: booking.end_date,
    roleLabel: booking.role_label,
    delivery: booking.delivery,
    location: booking.location,
    status: booking.status,
    // Pass the row's own id so a booking is not reported as clashing with itself.
    warnings: warningsFor(booking, all, leave, qualified, booking.id),
  };
}

export function isSampleDataset(): boolean {
  const row = getDb()
    .prepare("SELECT value FROM app_meta WHERE key = 'dataset'")
    .get() as { value: string } | undefined;
  return row?.value !== "live";
}

export function listSkills(): Skill[] {
  return getDb()
    .prepare(
      `SELECT s.id, s.name, s.category,
              (SELECT COUNT(*) FROM person_skills ps WHERE ps.skill_id = s.id) AS people
       FROM skills s
       ORDER BY s.category, s.name`,
    )
    .all()
    .map((row) => {
      const skill = row as Skill & { people: number };
      return {
        id: skill.id,
        name: skill.name,
        category: skill.category,
        people: skill.people,
      };
    });
}

export function listCourses(): Course[] {
  const db = getDb();
  const courses = db
    .prepare(
      `SELECT id, code, title, duration_days, vendor, description
       FROM courses ORDER BY code`,
    )
    .all() as {
    id: number;
    code: string;
    title: string;
    duration_days: number;
    vendor: string;
    description: string;
  }[];
  const skillLinks = db
    .prepare("SELECT course_id, skill_id FROM course_required_skills")
    .all() as { course_id: number; skill_id: number }[];
  const certLinks = db
    .prepare("SELECT course_id, cert_code FROM course_required_certs ORDER BY cert_code")
    .all() as { course_id: number; cert_code: string }[];
  return courses.map((course) => ({
    id: course.id,
    code: course.code,
    title: course.title,
    durationDays: course.duration_days,
    vendor: course.vendor,
    description: course.description,
    skillIds: skillLinks
      .filter((link) => link.course_id === course.id)
      .map((link) => link.skill_id),
    certCodes: certLinks
      .filter((link) => link.course_id === course.id)
      .map((link) => link.cert_code),
  }));
}

export type PersonCard = {
  id: number;
  name: string;
  role: Role;
  email: string;
  photoUrl: string | null;
  skills: { name: string; proficiency: number }[];
  qualifiedCodes: string[];
};

export function listPeople(): PersonCard[] {
  const db = getDb();
  const people = db
    .prepare(
      `SELECT id, name, role, email, photo_url FROM people ORDER BY name`,
    )
    .all() as {
    id: number;
    name: string;
    role: Role;
    email: string;
    photo_url: string | null;
  }[];
  const skills = db
    .prepare(
      `SELECT ps.person_id, s.name, ps.proficiency
       FROM person_skills ps JOIN skills s ON s.id = ps.skill_id
       ORDER BY ps.proficiency DESC, s.name`,
    )
    .all() as { person_id: number; name: string; proficiency: number }[];
  const courses = db
    .prepare(
      `SELECT q.person_id, c.code
       FROM person_qualified_courses q JOIN courses c ON c.id = q.course_id
       ORDER BY c.code`,
    )
    .all() as { person_id: number; code: string }[];
  return people.map((person) => ({
    id: person.id,
    name: person.name,
    role: person.role,
    email: person.email,
    photoUrl: person.photo_url,
    skills: skills
      .filter((skill) => skill.person_id === person.id)
      .map((skill) => ({ name: skill.name, proficiency: skill.proficiency })),
    qualifiedCodes: courses
      .filter((course) => course.person_id === person.id)
      .map((course) => course.code),
  }));
}

export function getPerson(id: number, today = todayIso()): PersonDetail | null {
  const db = getDb();
  const person = db
    .prepare(
      `SELECT id, name, role, email, notes, photo_url FROM people WHERE id = ?`,
    )
    .get(id) as
    | {
        id: number;
        name: string;
        role: Role;
        email: string;
        notes: string;
        photo_url: string | null;
      }
    | undefined;
  if (!person) return null;

  const skills = db
    .prepare(
      `SELECT s.id, s.name, s.category, ps.proficiency
       FROM person_skills ps JOIN skills s ON s.id = ps.skill_id
       WHERE ps.person_id = ?
       ORDER BY s.category, s.name`,
    )
    .all(id) as PersonSkill[];

  const certifications = (
    db
      .prepare(
        `SELECT id, name, code, earned_on, expires_on
         FROM certifications WHERE person_id = ?
         ORDER BY expires_on IS NULL, expires_on, code`,
      )
      .all(id) as {
      id: number;
      name: string;
      code: string;
      earned_on: string;
      expires_on: string | null;
    }[]
  ).map((cert) => ({
    id: cert.id,
    name: cert.name,
    code: cert.code,
    earnedOn: cert.earned_on,
    expiresOn: cert.expires_on,
  }));

  const qualifiedCourseIds = (
    db
      .prepare(
        "SELECT course_id FROM person_qualified_courses WHERE person_id = ?",
      )
      .all(id) as { course_id: number }[]
  ).map((row) => row.course_id);

  const development = (
    db
      .prepare(
        `SELECT id, kind, title, target_date, status, notes
         FROM development_items WHERE person_id = ?
         ORDER BY target_date, title`,
      )
      .all(id) as {
      id: number;
      kind: DevKind;
      title: string;
      target_date: string;
      status: DevStatus;
      notes: string;
    }[]
  ).map((item) => ({
    id: item.id,
    kind: item.kind,
    title: item.title,
    targetDate: item.target_date,
    status: item.status,
    notes: item.notes,
    overdue: isDevelopmentOverdue(item.status, item.target_date, today),
  }));

  const unavailable = (
    db
      .prepare(
        `SELECT id, start_date, end_date, reason
         FROM unavailable_dates WHERE person_id = ?
         ORDER BY start_date`,
      )
      .all(id) as { id: number; start_date: string; end_date: string; reason: string }[]
  ).map((row) => ({
    id: row.id,
    start: row.start_date,
    end: row.end_date,
    reason: row.reason,
  }));

  return {
    id: person.id,
    name: person.name,
    role: person.role,
    email: person.email,
    notes: person.notes,
    photoUrl: person.photo_url,
    skills,
    certifications,
    qualifiedCourseIds,
    development,
    unavailable,
  };
}

export type EngagementSummary = {
  id: number;
  kind: EngagementKind;
  title: string;
  client: string;
  start: string;
  end: string;
  delivery: DeliveryMode;
  location: string;
  status: EngagementStatus;
  courseCode: string | null;
  people: number;
  warnings: number;
};

export function listEngagements(): EngagementSummary[] {
  const rows = getDb()
    .prepare(
      `SELECT e.id, e.kind, e.title, e.client, e.start_date, e.end_date,
              e.delivery, e.location, e.status, c.code AS course_code
       FROM engagements e
       LEFT JOIN courses c ON c.id = e.course_id
       ORDER BY e.start_date DESC, e.title`,
    )
    .all() as {
    id: number;
    kind: EngagementKind;
    title: string;
    client: string;
    start_date: string;
    end_date: string;
    delivery: DeliveryMode;
    location: string;
    status: EngagementStatus;
    course_code: string | null;
  }[];
  const all = bookings();
  const leave = leaveRows();
  const qualified = qualifiedIds();
  const views = all.map((row) => toView(row, all, leave, qualified));
  return rows.map((row) => {
    const assigned = views.filter((view) => view.engagementId === row.id);
    return {
      id: row.id,
      kind: row.kind,
      title: row.title,
      client: row.client,
      start: row.start_date,
      end: row.end_date,
      delivery: row.delivery,
      location: row.location,
      status: row.status,
      courseCode: row.course_code,
      people: new Set(assigned.map((view) => view.personId)).size,
      warnings: assigned.filter((view) => view.warnings.length > 0).length,
    };
  });
}

export type EngagementDetail = {
  id: number;
  kind: EngagementKind;
  title: string;
  client: string;
  start: string;
  end: string;
  delivery: DeliveryMode;
  location: string;
  status: EngagementStatus;
  courseId: number | null;
  notes: string;
  skillIds: number[];
  assignments: AssignmentView[];
};

export function getEngagement(id: number): EngagementDetail | null {
  const row = getDb()
    .prepare(
      `SELECT id, kind, title, client, start_date, end_date, delivery, location,
              status, course_id, notes
       FROM engagements WHERE id = ?`,
    )
    .get(id) as
    | {
        id: number;
        kind: EngagementKind;
        title: string;
        client: string;
        start_date: string;
        end_date: string;
        delivery: DeliveryMode;
        location: string;
        status: EngagementStatus;
        course_id: number | null;
        notes: string;
      }
    | undefined;
  if (!row) return null;
  const skillIds = (
    getDb()
      .prepare(
        "SELECT skill_id FROM engagement_required_skills WHERE engagement_id = ?",
      )
      .all(id) as { skill_id: number }[]
  ).map((link) => link.skill_id);
  const all = bookings();
  const leave = leaveRows();
  const qualified = qualifiedIds();
  const assignments = all
    .filter((booking) => booking.engagement_id === id)
    .map((booking) => toView(booking, all, leave, qualified));
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    client: row.client,
    start: row.start_date,
    end: row.end_date,
    delivery: row.delivery,
    location: row.location,
    status: row.status,
    courseId: row.course_id,
    notes: row.notes,
    skillIds,
    assignments,
  };
}

/** Same rules as the calendar, for a booking that has not been saved yet. */
export function previewAssignment(input: {
  personId: number;
  engagementId: number;
  start: string;
  end: string;
  ignoreAssignmentId?: number;
}): Conflict[] | null {
  const db = getDb();
  const person = db.prepare("SELECT id FROM people WHERE id = ?").get(input.personId);
  const engagement = db
    .prepare(
      `SELECT e.kind, e.course_id, c.code AS course_code, c.title AS course_title
       FROM engagements e LEFT JOIN courses c ON c.id = e.course_id
       WHERE e.id = ?`,
    )
    .get(input.engagementId) as
    | {
        kind: EngagementKind;
        course_id: number | null;
        course_code: string | null;
        course_title: string | null;
      }
    | undefined;
  if (!person || !engagement) return null;
  const all = bookings();
  const leave = leaveRows();
  const qualified = qualifiedIds();
  const ghost: BookingRow = {
    id: input.ignoreAssignmentId ?? -1,
    person_id: input.personId,
    person_name: "",
    engagement_id: input.engagementId,
    title: "",
    client: "",
    kind: engagement.kind,
    start_date: input.start,
    end_date: input.end,
    role_label: "",
    delivery: "online",
    location: "",
    status: "planned",
    course_id: engagement.course_id,
    course_code: engagement.course_code,
    course_title: engagement.course_title,
  };
  return warningsFor(ghost, all, leave, qualified, input.ignoreAssignmentId);
}

export function getDashboard(today = todayIso()) {
  const weekStart = startOfWeek(today);
  const weekEnd = addDays(weekStart, 6);
  const horizon = addDays(today, 21);
  const warningHorizon = addDays(today, 30);
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);

  const all = bookings();
  const leave = leaveRows();
  const qualified = qualifiedIds();
  const views = all.map((row) => toView(row, all, leave, qualified));

  const bookedThisWeek = new Set(
    views
      .filter((view) => rangesOverlap(view.start, view.end, weekStart, weekEnd))
      .map((view) => view.personId),
  ).size;

  const warningCount = views.filter(
    (view) =>
      view.warnings.length > 0 &&
      rangesOverlap(view.start, view.end, today, warningHorizon),
  ).length;

  const overdueItems = getDb()
    .prepare(
      `SELECT d.id, d.person_id, p.name AS person_name, d.kind, d.title,
              d.target_date, d.status, d.notes
       FROM development_items d JOIN people p ON p.id = d.person_id
       WHERE d.status IN ('not_started', 'in_progress', 'exam_booked')
         AND d.target_date < ?
       ORDER BY d.target_date, p.name`,
    )
    .all(today) as {
    id: number;
    person_id: number;
    person_name: string;
    kind: DevKind;
    title: string;
    target_date: string;
    status: DevStatus;
    notes: string;
  }[];

  const certRows = getDb()
    .prepare(
      `SELECT c.id, c.person_id, p.name AS person_name, c.name, c.code, c.expires_on
       FROM certifications c JOIN people p ON p.id = c.person_id
       WHERE c.expires_on IS NOT NULL
       ORDER BY c.expires_on, p.name`,
    )
    .all() as {
    id: number;
    person_id: number;
    person_name: string;
    name: string;
    code: string;
    expires_on: string;
  }[];
  const certs = certRows
    .map((cert) => ({
      id: cert.id,
      personId: cert.person_id,
      personName: cert.person_name,
      name: cert.name,
      code: cert.code,
      expiresOn: cert.expires_on,
      state: certExpiryState(cert.expires_on, today),
    }))
    .filter((cert) => cert.state === "soon" || cert.state === "expired");

  const people = listPeople();
  const utilizationRows = people
    .map((person) => {
      const stats = utilization({
        windowStart: monthStart,
        windowEnd: monthEnd,
        assignments: views
          .filter((view) => view.personId === person.id)
          .map((view) => ({ start: view.start, end: view.end })),
      });
      return {
        personId: person.id,
        name: person.name,
        role: person.role,
        ...stats,
      };
    })
    .sort((a, b) => b.percent - a.percent || a.name.localeCompare(b.name));

  const upcoming = views
    .filter(
      (view) =>
        view.end >= today &&
        rangesOverlap(view.start, view.end, today, horizon),
    )
    .sort((a, b) => a.start.localeCompare(b.start) || a.personName.localeCompare(b.personName));

  return {
    today,
    weekStart,
    weekEnd,
    monthStart,
    monthEnd,
    bookedThisWeek,
    warningCount,
    overdueItems: overdueItems.map((item) => ({
      id: item.id,
      personId: item.person_id,
      personName: item.person_name,
      kind: item.kind,
      title: item.title,
      targetDate: item.target_date,
      status: item.status,
      notes: item.notes,
    })),
    certs,
    utilization: utilizationRows,
    upcoming,
  };
}

export function getSchedule(anchor: string, view: "week" | "month") {
  const start = view === "week" ? startOfWeek(anchor) : startOfMonth(anchor);
  const end = view === "week" ? addDays(start, 6) : endOfMonth(anchor);
  const days = eachDate(start, end);
  const all = bookings();
  const leave = leaveRows();
  const qualified = qualifiedIds();
  const views = all.map((row) => toView(row, all, leave, qualified));
  const people = listPeople();

  const rows = people.map((person) => ({
    id: person.id,
    name: person.name,
    role: person.role,
    leave: leave
      .filter(
        (row) =>
          row.person_id === person.id &&
          rangesOverlap(row.start_date, row.end_date, start, end),
      )
      .map((row) => ({
        start: row.start_date < start ? start : row.start_date,
        end: row.end_date > end ? end : row.end_date,
        reason: row.reason,
      })),
    assignments: views.filter(
      (item) =>
        item.personId === person.id &&
        rangesOverlap(item.start, item.end, start, end),
    ),
  }));

  const warnings = views.filter(
    (item) =>
      item.warnings.length > 0 &&
      rangesOverlap(item.start, item.end, start, end),
  );

  return { view, anchor, start, end, days, rows, warnings };
}

export type FinderPerson = {
  id: number;
  name: string;
  role: Role;
  email: string;
  photoUrl: string | null;
  skills: { skillId: number; proficiency: number }[];
  qualifiedCourseIds: number[];
  assignments: { title: string; start: string; end: string }[];
  unavailable: { reason: string; start: string; end: string }[];
};

export function finderPeople(): FinderPerson[] {
  const people = getDb()
    .prepare(`SELECT id, name, role, email, photo_url FROM people ORDER BY name`)
    .all() as {
    id: number;
    name: string;
    role: Role;
    email: string;
    photo_url: string | null;
  }[];
  const skills = getDb()
    .prepare(
      "SELECT person_id, skill_id, proficiency FROM person_skills",
    )
    .all() as { person_id: number; skill_id: number; proficiency: number }[];
  const qualified = qualifiedIds();
  const all = bookings();
  const leave = leaveRows();
  return people.map((person) => ({
    id: person.id,
    name: person.name,
    role: person.role,
    email: person.email,
    photoUrl: person.photo_url,
    skills: skills
      .filter((skill) => skill.person_id === person.id)
      .map((skill) => ({ skillId: skill.skill_id, proficiency: skill.proficiency })),
    qualifiedCourseIds: qualified.get(person.id) ?? [],
    assignments: all
      .filter((row) => row.person_id === person.id)
      .map((row) => ({
        title: row.title,
        start: row.start_date,
        end: row.end_date,
      })),
    unavailable: leave
      .filter((row) => row.person_id === person.id)
      .map((row) => ({
        reason: row.reason,
        start: row.start_date,
        end: row.end_date,
      })),
  }));
}
