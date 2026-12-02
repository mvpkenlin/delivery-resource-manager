/**
 * Tests for the rules that protect the schedule.
 * Run with `npm test`. They do not touch the database.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assessPerson,
  certExpiryState,
  detectAssignmentConflicts,
  isDevelopmentOverdue,
  rangesOverlap,
  utilization,
} from "../src/lib/scheduling.ts";

const training = {
  kind: "training" as const,
  courseId: 10,
  courseCode: "AZ-104",
  courseTitle: "Microsoft Azure Administrator",
};

describe("date overlap", () => {
  it("treats ranges as inclusive, including a single shared day", () => {
    assert.equal(rangesOverlap("2026-12-01", "2026-12-05", "2026-12-05", "2026-12-06"), true);
    assert.equal(rangesOverlap("2026-12-03", "2026-12-03", "2026-12-03", "2026-12-03"), true);
  });

  it("does not treat back-to-back bookings as a clash", () => {
    assert.equal(rangesOverlap("2026-12-01", "2026-12-05", "2026-12-06", "2026-12-08"), false);
  });

  it("detects a booking that sits entirely inside another", () => {
    assert.equal(rangesOverlap("2026-12-01", "2026-12-20", "2026-12-08", "2026-12-10"), true);
  });

  it("ignores a range whose end is before its start", () => {
    assert.equal(rangesOverlap("2026-12-10", "2026-12-01", "2026-12-05", "2026-12-06"), false);
  });
});

describe("assignment conflicts", () => {
  const base = {
    start: "2026-12-07",
    end: "2026-12-10",
    engagement: training,
    qualifiedCourseIds: [10],
    otherAssignments: [] as {
      id: number;
      engagementTitle: string;
      start: string;
      end: string;
    }[],
    unavailable: [] as { start: string; end: string; reason: string }[],
  };

  it("warns when the person is already booked on an overlapping day", () => {
    const conflicts = detectAssignmentConflicts({
      ...base,
      otherAssignments: [
        {
          id: 4,
          engagementTitle: "Company Brain — Lan Kwai Chambers",
          start: "2026-12-10",
          end: "2026-12-12",
        },
      ],
    });
    assert.equal(conflicts.length, 1);
    assert.equal(conflicts[0].type, "double_booking");
    if (conflicts[0].type === "double_booking") {
      assert.equal(conflicts[0].assignmentId, 4);
    }
  });

  it("does not warn about the assignment currently being edited", () => {
    const conflicts = detectAssignmentConflicts({
      ...base,
      ignoreAssignmentId: 4,
      otherAssignments: [
        {
          id: 4,
          engagementTitle: "AZ-104 Peak Retail",
          start: "2026-12-07",
          end: "2026-12-10",
        },
      ],
    });
    assert.deepEqual(conflicts, []);
  });

  it("warns when the dates cover leave or a holiday", () => {
    const conflicts = detectAssignmentConflicts({
      ...base,
      unavailable: [
        { start: "2026-12-09", end: "2026-12-09", reason: "Public holiday" },
      ],
    });
    assert.equal(conflicts.length, 1);
    assert.equal(conflicts[0].type, "unavailable");
  });

  it("warns when a person is assigned to a class they are not qualified to teach", () => {
    const conflicts = detectAssignmentConflicts({
      ...base,
      qualifiedCourseIds: [2],
    });
    assert.equal(conflicts.length, 1);
    assert.equal(conflicts[0].type, "not_qualified");
    if (conflicts[0].type === "not_qualified") {
      assert.equal(conflicts[0].courseCode, "AZ-104");
    }
  });

  it("does not apply the teaching rule to consulting projects", () => {
    const conflicts = detectAssignmentConflicts({
      ...base,
      qualifiedCourseIds: [],
      engagement: {
        kind: "project",
        courseId: null,
        courseCode: null,
        courseTitle: null,
      },
    });
    assert.deepEqual(conflicts, []);
  });

  it("returns every problem at once", () => {
    const conflicts = detectAssignmentConflicts({
      ...base,
      qualifiedCourseIds: [],
      otherAssignments: [
        {
          id: 9,
          engagementTitle: "Other class",
          start: "2026-12-08",
          end: "2026-12-08",
        },
      ],
      unavailable: [
        { start: "2026-12-07", end: "2026-12-07", reason: "Annual leave" },
      ],
    });
    const types = conflicts.map((conflict) => conflict.type).sort();
    assert.deepEqual(types, ["double_booking", "not_qualified", "unavailable"]);
  });
});

describe("who's free", () => {
  const person = {
    rangeStart: "2026-12-07",
    rangeEnd: "2026-12-11",
    skillId: 3,
    courseId: null as number | null,
    skills: [{ skillId: 3, proficiency: 4 }],
    qualifiedCourseIds: [10],
    assignments: [] as { title: string; start: string; end: string }[],
    unavailable: [] as { reason: string; start: string; end: string }[],
  };

  it("lists a qualified person with a clear calendar as available", () => {
    const result = assessPerson(person);
    assert.equal(result.qualified, true);
    assert.equal(result.available, true);
    assert.equal(result.proficiency, 4);
    assert.deepEqual(result.blockers, []);
  });

  it("excludes someone who does not hold the requested skill", () => {
    const result = assessPerson({ ...person, skills: [] });
    assert.equal(result.qualified, false);
  });

  it("requires the teaching qualification when a course is requested", () => {
    const missed = assessPerson({
      ...person,
      skillId: null,
      courseId: 10,
      qualifiedCourseIds: [],
    });
    const matched = assessPerson({
      ...person,
      skillId: null,
      courseId: 10,
    });
    assert.equal(missed.qualified, false);
    assert.equal(matched.qualified, true);
  });

  it("requires both the skill and the course when both are set", () => {
    const result = assessPerson({
      ...person,
      courseId: 10,
      qualifiedCourseIds: [],
    });
    assert.equal(result.qualified, false);
  });

  it("explains a booking that blocks an otherwise qualified person", () => {
    const result = assessPerson({
      ...person,
      assignments: [
        { title: "AZ-104 Peak Retail", start: "2026-12-08", end: "2026-12-08" },
      ],
    });
    assert.equal(result.qualified, true);
    assert.equal(result.available, false);
    assert.equal(result.blockers[0].type, "booked");
  });

  it("explains leave that blocks the range", () => {
    const result = assessPerson({
      ...person,
      unavailable: [
        { reason: "Annual leave", start: "2026-12-11", end: "2026-12-14" },
      ],
    });
    assert.equal(result.available, false);
    assert.equal(result.blockers[0].type, "unavailable");
  });

  it("treats everyone as a match when no skill or course is selected", () => {
    const result = assessPerson({
      ...person,
      skillId: null,
      courseId: null,
      skills: [],
      qualifiedCourseIds: [],
    });
    assert.equal(result.qualified, true);
    assert.equal(result.available, true);
  });
});

describe("utilization and development", () => {
  it("counts weekdays only, and flags a day with two bookings", () => {
    // 7 Dec 2026 is a Monday. The window runs through Sunday 13 Dec.
    const result = utilization({
      windowStart: "2026-12-07",
      windowEnd: "2026-12-13",
      assignments: [
        { start: "2026-12-07", end: "2026-12-08" },
        { start: "2026-12-08", end: "2026-12-08" },
        { start: "2026-12-12", end: "2026-12-13" },
      ],
    });
    assert.equal(result.capacity, 5);
    assert.equal(result.booked, 2);
    assert.equal(result.overAllocated, 1);
    assert.equal(result.percent, 40);
  });

  it("marks an open development item overdue only after the target date", () => {
    assert.equal(isDevelopmentOverdue("in_progress", "2026-11-28", "2026-12-02"), true);
    assert.equal(isDevelopmentOverdue("exam_booked", "2026-12-02", "2026-12-02"), false);
    assert.equal(isDevelopmentOverdue("passed", "2026-11-01", "2026-12-02"), false);
    assert.equal(isDevelopmentOverdue("failed", "2026-11-01", "2026-12-02"), false);
  });

  it("classifies cert expiry as expired, due within 90 days, or fine", () => {
    assert.equal(certExpiryState(null, "2026-12-02"), "none");
    assert.equal(certExpiryState("2026-11-01", "2026-12-02"), "expired");
    assert.equal(certExpiryState("2026-12-20", "2026-12-02"), "soon");
    assert.equal(certExpiryState("2027-06-01", "2026-12-02"), "ok");
  });
});
