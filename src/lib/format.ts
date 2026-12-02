/**
 * Display helpers. Wording lives in `i18n/en.ts`. Date formatting is en-HK
 * for now; change `LOCALE` when a Traditional Chinese catalog is added.
 */

import {
  type Conflict,
  type DevStatus,
  type EngagementStatus,
  type Role,
  certExpiryState,
  isDevelopmentOverdue,
} from "@/lib/scheduling";
import { copy } from "@/lib/i18n";

const LOCALE = "en-HK";

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatRange(start: string, end: string): string {
  if (start === end) return formatDate(start);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  if (sameMonth) {
    const endLabel = formatDate(end);
    return `${Number(start.slice(8))}–${endLabel}`;
  }
  if (sameYear) {
    const startLabel = new Intl.DateTimeFormat(LOCALE, {
      day: "numeric",
      month: "short",
    }).format(
      new Date(
        Number(start.slice(0, 4)),
        Number(start.slice(5, 7)) - 1,
        Number(start.slice(8, 10)),
      ),
    );
    return `${startLabel} – ${formatDate(end)}`;
  }
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export function formatLongDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export function weekdayShort(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(LOCALE, { weekday: "short" }).format(
    new Date(year, month - 1, day),
  );
}

export function dayNumber(iso: string): string {
  return String(Number(iso.slice(8)));
}

export function roleLabel(role: Role): string {
  return copy.roles[role];
}

export function engagementStatusLabel(status: EngagementStatus): string {
  return copy.engagementStatus[status];
}

export function devStatusLabel(status: DevStatus): string {
  return copy.devStatus[status];
}

export function proficiencyLabel(level: number): string {
  return copy.proficiency[level as 1 | 2 | 3 | 4 | 5] ?? String(level);
}

export function describeConflict(conflict: Conflict): string {
  switch (conflict.type) {
    case "double_booking":
      return copy.conflicts.doubleBooking(
        conflict.engagementTitle,
        formatRange(conflict.start, conflict.end),
      );
    case "unavailable":
      return copy.conflicts.unavailable(
        conflict.reason,
        formatRange(conflict.start, conflict.end),
      );
    case "not_qualified":
      return copy.conflicts.notQualified(
        conflict.courseCode,
        conflict.courseTitle,
      );
  }
}

export function overdue(status: DevStatus, target: string, today: string) {
  return isDevelopmentOverdue(status, target, today);
}

export function expiryState(expiresOn: string | null, today: string) {
  return certExpiryState(expiresOn, today);
}

export function one(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
