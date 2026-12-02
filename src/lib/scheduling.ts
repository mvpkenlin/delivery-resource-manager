/**
 * Scheduling rules for the delivery desk.
 *
 * This file is plain TypeScript: no database and no React. The screens call
 * these functions, and `tests/` checks them directly. Dates are ISO strings
 * (`2026-12-02`) so they sort correctly as text.
 *
 * A range is inclusive. 3 Dec through 5 Dec overlaps 5 Dec through 6 Dec,
 * and it does not overlap a booking that starts on 6 Dec.
 */

export type Role = "consultant" | "trainer" | "both";
export type EngagementKind = "project" | "training";
export type EngagementStatus =
  | "planned"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled";
export type DeliveryMode = "onsite" | "online" | "hybrid";
export type DevKind = "course" | "skill" | "exam";
export type DevStatus =
  | "not_started"
  | "in_progress"
  | "exam_booked"
  | "passed"
  | "failed";

/** Statuses that still need work. Passed and failed are finished outcomes. */
export const OPEN_DEV_STATUSES: DevStatus[] = [
  "not_started",
  "in_progress",
  "exam_booked",
];

export type DateRange = { start: string; end: string };

export type Conflict =
  | {
      type: "double_booking";
      assignmentId: number;
      engagementTitle: string;
      start: string;
      end: string;
    }
  | {
      type: "unavailable";
      start: string;
      end: string;
      reason: string;
    }
  | {
      type: "not_qualified";
      courseId: number;
      courseCode: string;
      courseTitle: string;
    };

export type AvailabilityBlocker =
  | {
      type: "booked";
      title: string;
      start: string;
      end: string;
    }
  | {
      type: "unavailable";
      reason: string;
      start: string;
      end: string;
    };

export type PersonAssessment = {
  qualified: boolean;
  /** True when nothing else is already on those dates. */
  available: boolean;
  /** Proficiency 1–5 when the search was for a skill this person has. */
  proficiency: number | null;
  blockers: AvailabilityBlocker[];
};

function invalidRange(start: string, end: string): boolean {
  return start > end;
}

/** True when the two inclusive ranges share at least one day. */
export function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  if (invalidRange(aStart, aEnd) || invalidRange(bStart, bEnd)) return false;
  return aStart <= bEnd && bStart <= aEnd;
}

export function parseIso(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const date = parseIso(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return formatIso(date);
}

export function addMonths(iso: string, count: number): string {
  const date = parseIso(iso);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + count);
  const last = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return formatIso(date);
}

/** Monday of the week that contains `iso`. Weeks start on Monday. */
export function startOfWeek(iso: string): string {
  const weekday = parseIso(iso).getUTCDay();
  const delta = weekday === 0 ? -6 : 1 - weekday;
  return addDays(iso, delta);
}

export function startOfMonth(iso: string): string {
  return `${iso.slice(0, 8)}01`;
}

export function endOfMonth(iso: string): string {
  const first = parseIso(startOfMonth(iso));
  first.setUTCMonth(first.getUTCMonth() + 1);
  first.setUTCDate(0);
  return formatIso(first);
}

/** Local calendar day, not UTC, so "today" matches the machine running the app. */
export function todayIso(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function eachDate(start: string, end: string): string[] {
  if (invalidRange(start, end)) return [];
  const dates: string[] = [];
  let cursor = start;
  while (cursor <= end) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return dates;
}

/** Sunday = 0. Saturday and Sunday are not delivery days for utilization. */
export function isWeekday(iso: string): boolean {
  const day = parseIso(iso).getUTCDay();
  return day !== 0 && day !== 6;
}

export function countWeekdays(start: string, end: string): number {
  return eachDate(start, end).filter(isWeekday).length;
}

/**
 * Warn before (or after) placing someone on an engagement.
 * `ignoreAssignmentId` is the row being edited, so it does not conflict with itself.
 *
 * A training class warns when the person is not on that course's
 * "qualified to teach" list. Projects do not use that rule.
 */
export function detectAssignmentConflicts(input: {
  start: string;
  end: string;
  engagement: {
    kind: EngagementKind;
    courseId: number | null;
    courseCode: string | null;
    courseTitle: string | null;
  };
  qualifiedCourseIds: number[];
  otherAssignments: {
    id: number;
    engagementTitle: string;
    start: string;
    end: string;
  }[];
  unavailable: { start: string; end: string; reason: string }[];
  ignoreAssignmentId?: number;
}): Conflict[] {
  const conflicts: Conflict[] = [];
  if (invalidRange(input.start, input.end)) return conflicts;

  for (const booking of input.otherAssignments) {
    if (booking.id === input.ignoreAssignmentId) continue;
    if (
      rangesOverlap(input.start, input.end, booking.start, booking.end)
    ) {
      conflicts.push({
        type: "double_booking",
        assignmentId: booking.id,
        engagementTitle: booking.engagementTitle,
        start: booking.start,
        end: booking.end,
      });
    }
  }

  for (const leave of input.unavailable) {
    if (rangesOverlap(input.start, input.end, leave.start, leave.end)) {
      conflicts.push({
        type: "unavailable",
        start: leave.start,
        end: leave.end,
        reason: leave.reason,
      });
    }
  }

  const courseId = input.engagement.courseId;
  if (
    input.engagement.kind === "training" &&
    courseId != null &&
    !input.qualifiedCourseIds.includes(courseId)
  ) {
    conflicts.push({
      type: "not_qualified",
      courseId,
      courseCode: input.engagement.courseCode ?? "",
      courseTitle: input.engagement.courseTitle ?? "",
    });
  }

  return conflicts;
}

/**
 * "Who's free?" for one person.
 * With a skill, they must hold it. With a course, they must be qualified to teach it.
 * With neither, everyone is treated as a match and availability is the only filter.
 */
export function assessPerson(input: {
  rangeStart: string;
  rangeEnd: string;
  skillId: number | null;
  courseId: number | null;
  skills: { skillId: number; proficiency: number }[];
  qualifiedCourseIds: number[];
  assignments: { title: string; start: string; end: string }[];
  unavailable: { reason: string; start: string; end: string }[];
}): PersonAssessment {
  const skill = input.skillId
    ? input.skills.find((item) => item.skillId === input.skillId)
    : undefined;
  const hasSkill = input.skillId == null || skill != null;
  const hasCourse =
    input.courseId == null ||
    input.qualifiedCourseIds.includes(input.courseId);
  const qualified = hasSkill && hasCourse;

  const blockers: AvailabilityBlocker[] = [];
  if (!invalidRange(input.rangeStart, input.rangeEnd)) {
    for (const booking of input.assignments) {
      if (
        rangesOverlap(
          input.rangeStart,
          input.rangeEnd,
          booking.start,
          booking.end,
        )
      ) {
        blockers.push({
          type: "booked",
          title: booking.title,
          start: booking.start,
          end: booking.end,
        });
      }
    }
    for (const leave of input.unavailable) {
      if (
        rangesOverlap(
          input.rangeStart,
          input.rangeEnd,
          leave.start,
          leave.end,
        )
      ) {
        blockers.push({
          type: "unavailable",
          reason: leave.reason,
          start: leave.start,
          end: leave.end,
        });
      }
    }
  }

  return {
    qualified,
    available: blockers.length === 0,
    proficiency: skill?.proficiency ?? null,
    blockers,
  };
}

export type Utilization = {
  /** Weekdays in the window. This is the capacity. */
  capacity: number;
  /** Weekdays with at least one booking. */
  booked: number;
  /** Weekdays with two or more bookings. */
  overAllocated: number;
  /** Booked weekdays ÷ capacity, rounded. 0 when the window has no weekdays. */
  percent: number;
};

/** How full someone is. Weekends are ignored. Overlapping bookings count once, and are also flagged. */
export function utilization(input: {
  windowStart: string;
  windowEnd: string;
  assignments: DateRange[];
}): Utilization {
  const days = eachDate(input.windowStart, input.windowEnd).filter(isWeekday);
  let booked = 0;
  let overAllocated = 0;
  for (const day of days) {
    const hits = input.assignments.filter((booking) =>
      rangesOverlap(day, day, booking.start, booking.end),
    ).length;
    if (hits >= 1) booked += 1;
    if (hits >= 2) overAllocated += 1;
  }
  const capacity = days.length;
  const percent = capacity === 0 ? 0 : Math.round((booked / capacity) * 100);
  return { capacity, booked, overAllocated, percent };
}

export function isDevelopmentOverdue(
  status: DevStatus,
  targetDate: string,
  today: string,
): boolean {
  return (
    (OPEN_DEV_STATUSES as string[]).includes(status) && targetDate < today
  );
}

/** `soon` means the cert expires within the next 90 days, including today. */
export function certExpiryState(
  expiresOn: string | null,
  today: string,
): "none" | "ok" | "soon" | "expired" {
  if (!expiresOn) return "none";
  if (expiresOn < today) return "expired";
  if (expiresOn <= addDays(today, 90)) return "soon";
  return "ok";
}
