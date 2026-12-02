/**
 * Sample roster for Prime Amigos.
 *
 * Dates are offsets from the day the database is first created, so the
 * dashboard, the calendar, and "who's free?" still look current later.
 * Four people use the names on the public Prime Amigos site. Mei-Ling,
 * Adrian, Priya, and Oscar are fictional colleagues for the demo.
 *
 * Three bookings are intentionally awkward, so the warnings are visible:
 * - Ken teaches AB-900 on a day he is also on the Lan Kwai Chambers project.
 * - Leslie's SC-300 class overlaps her annual leave.
 * - Matt's Sydney sprint overlaps two days he is marked out of office.
 * - Oscar is assigned to AI-103, which he is not qualified to teach.
 */

import type { Database } from "better-sqlite3";
import { addDays, todayIso } from "@/lib/scheduling";

type SkillSeed = { name: string; category: string };
type CourseSeed = {
  code: string;
  title: string;
  days: number;
  vendor: string;
  description: string;
  skills: string[];
  certs: string[];
};

const SKILLS: SkillSeed[] = [
  { name: "Azure fundamentals", category: "Azure" },
  { name: "Azure administration", category: "Azure" },
  { name: "Azure architecture", category: "Azure" },
  { name: "Azure AI", category: "AI" },
  { name: "Generative AI", category: "AI" },
  { name: "Microsoft 365", category: "Microsoft 365" },
  { name: "Microsoft Copilot", category: "Microsoft 365" },
  { name: "Copilot Studio", category: "Microsoft 365" },
  { name: "Entra ID", category: "Security" },
  { name: "Cybersecurity", category: "Security" },
  { name: "AWS", category: "Cloud" },
  { name: "Alibaba Cloud", category: "Cloud" },
  { name: "AI strategy", category: "Consulting" },
  { name: "Power Platform", category: "Microsoft 365" },
];

const COURSES: CourseSeed[] = [
  {
    code: "AZ-900",
    title: "Microsoft Azure Fundamentals",
    days: 1,
    vendor: "Microsoft",
    description: "Cloud concepts, core Azure services, and governance for people new to Azure.",
    skills: ["Azure fundamentals"],
    certs: [],
  },
  {
    code: "AZ-104",
    title: "Microsoft Azure Administrator",
    days: 4,
    vendor: "Microsoft",
    description: "Identity, governance, storage, compute, and virtual networking in Azure.",
    skills: ["Azure administration"],
    certs: ["AZ-900"],
  },
  {
    code: "AI-102",
    title: "Designing and Implementing a Microsoft Azure AI Solution",
    days: 4,
    vendor: "Microsoft",
    description: "Build, manage, and deploy AI solutions with Azure AI services.",
    skills: ["Azure AI"],
    certs: ["AZ-900"],
  },
  {
    code: "MS-102",
    title: "Microsoft 365 Administrator",
    days: 5,
    vendor: "Microsoft",
    description: "Tenant management, identity, and workload administration for Microsoft 365.",
    skills: ["Microsoft 365", "Entra ID"],
    certs: [],
  },
  {
    code: "SC-300",
    title: "Microsoft Identity and Access Administrator",
    days: 4,
    vendor: "Microsoft",
    description: "Entra ID identity, access, and governance for hybrid environments.",
    skills: ["Entra ID"],
    certs: [],
  },
  {
    code: "AB-900",
    title: "Microsoft 365 Copilot and Agent Administration Fundamentals",
    days: 1,
    vendor: "Microsoft",
    description: "Administer Copilot and agents: licensing, data protection, and day-to-day control.",
    skills: ["Microsoft Copilot", "Microsoft 365"],
    certs: [],
  },
  {
    code: "AB-620",
    title: "Designing and Building Integrated AI Solutions in Copilot Studio",
    days: 3,
    vendor: "Microsoft",
    description: "Plan, extend, test, and manage agents in Copilot Studio.",
    skills: ["Copilot Studio", "Microsoft Copilot"],
    certs: ["AB-900"],
  },
  {
    code: "AI-103",
    title: "Developing AI Apps and Agents on Azure",
    days: 4,
    vendor: "Microsoft",
    description: "Design, build, and deploy AI apps and agents with Azure AI Foundry.",
    skills: ["Azure AI", "Generative AI"],
    certs: ["AZ-900"],
  },
  {
    code: "CLF-C02",
    title: "AWS Certified Cloud Practitioner",
    days: 1,
    vendor: "AWS",
    description: "Cloud value, core AWS services, and the shared responsibility model.",
    skills: ["AWS"],
    certs: [],
  },
  {
    code: "ACA-CC",
    title: "Alibaba Cloud Associate — Cloud Computing",
    days: 2,
    vendor: "Alibaba Cloud",
    description: "Core Alibaba Cloud services for associates delivering in Hong Kong and the region.",
    skills: ["Alibaba Cloud"],
    certs: [],
  },
  {
    code: "COP-WXP",
    title: "Copilot in Word, Excel, and PowerPoint",
    days: 1,
    vendor: "Prime Amigos",
    description: "A hands-on office scenario. Business users leave with a finished brief, not a feature tour.",
    skills: ["Microsoft Copilot"],
    certs: [],
  },
];

export function seed(db: Database, today = todayIso()): void {
  const day = (offset: number) => addDays(today, offset);

  const insertSkill = db.prepare(
    "INSERT INTO skills (name, category) VALUES (?, ?)",
  );
  const skillId = new Map<string, number>();
  for (const skill of SKILLS) {
    const info = insertSkill.run(skill.name, skill.category);
    skillId.set(skill.name, Number(info.lastInsertRowid));
  }

  const insertCourse = db.prepare(
    `INSERT INTO courses (code, title, duration_days, vendor, description)
     VALUES (?, ?, ?, ?, ?)`,
  );
  const linkCourseSkill = db.prepare(
    "INSERT INTO course_required_skills (course_id, skill_id) VALUES (?, ?)",
  );
  const linkCourseCert = db.prepare(
    "INSERT INTO course_required_certs (course_id, cert_code) VALUES (?, ?)",
  );
  const courseId = new Map<string, number>();
  for (const course of COURSES) {
    const info = insertCourse.run(
      course.code,
      course.title,
      course.days,
      course.vendor,
      course.description,
    );
    const id = Number(info.lastInsertRowid);
    courseId.set(course.code, id);
    for (const name of course.skills) {
      linkCourseSkill.run(id, skillId.get(name));
    }
    for (const code of course.certs) linkCourseCert.run(id, code);
  }

  const insertPerson = db.prepare(
    `INSERT INTO people (name, role, email, notes, photo_url)
     VALUES (?, ?, ?, ?, NULL)`,
  );
  const people: { key: string; name: string; role: string; email: string; notes: string }[] = [
    {
      key: "ken",
      name: "Ken Lin",
      role: "both",
      email: "ken.lin@primeamigos.com",
      notes:
        "Technical delivery. Microsoft Certified Trainer and MCT Regional Lead. Sample record based on the public Prime Amigos bio — not a live diary.",
    },
    {
      key: "leslie",
      name: "Leslie Yeung",
      role: "both",
      email: "leslie.yeung@primeamigos.com",
      notes:
        "Product and strategy. Long-time Microsoft Certified Trainer across Microsoft, AWS, and security. Sample record based on the public bio.",
    },
    {
      key: "bernard",
      name: "Bernard Ling",
      role: "consultant",
      email: "bernard.ling@primeamigos.com",
      notes:
        "Growth. Sales, entrepreneurship, and digital transformation, including a decade at Microsoft. Sample record based on the public bio.",
    },
    {
      key: "matt",
      name: "Matt Duckworth",
      role: "consultant",
      email: "matt.duckworth@primeamigos.com",
      notes:
        "Cybersecurity, based in Sydney. Sample record based on the public Prime Amigos bio.",
    },
    {
      key: "meiling",
      name: "Mei-Ling Cheung",
      role: "trainer",
      email: "meiling.cheung@primeamigos.com",
      notes:
        "Fictional colleague. Delivers Microsoft 365 and Copilot classes for business users in Cantonese and English.",
    },
    {
      key: "adrian",
      name: "Adrian Wong",
      role: "both",
      email: "adrian.wong@primeamigos.com",
      notes:
        "Fictional colleague. Azure administrator and instructor. Building toward Azure AI so he can co-teach AI-102.",
    },
    {
      key: "priya",
      name: "Priya Nair",
      role: "consultant",
      email: "priya.nair@primeamigos.com",
      notes:
        "Fictional colleague. Builds the company-brain and workflow engagements. Not on the teaching roster.",
    },
    {
      key: "oscar",
      name: "Oscar Chan",
      role: "trainer",
      email: "oscar.chan@primeamigos.com",
      notes:
        "Fictional colleague. Covers AWS and Alibaba Cloud. The AI-103 assignment on his calendar is a sample clash — he is not signed off to teach it.",
    },
  ];
  const personId = new Map<string, number>();
  for (const person of people) {
    const info = insertPerson.run(person.name, person.role, person.email, person.notes);
    personId.set(person.key, Number(info.lastInsertRowid));
  }

  const addSkill = db.prepare(
    "INSERT INTO person_skills (person_id, skill_id, proficiency) VALUES (?, ?, ?)",
  );
  const skillRows: [string, string, number][] = [
    ["ken", "Azure AI", 5],
    ["ken", "Generative AI", 5],
    ["ken", "Microsoft Copilot", 5],
    ["ken", "Copilot Studio", 5],
    ["ken", "Azure administration", 4],
    ["ken", "Microsoft 365", 4],
    ["ken", "Entra ID", 3],
    ["ken", "AI strategy", 4],
    ["leslie", "Microsoft 365", 5],
    ["leslie", "Entra ID", 5],
    ["leslie", "Cybersecurity", 4],
    ["leslie", "AWS", 4],
    ["leslie", "Azure fundamentals", 4],
    ["leslie", "AI strategy", 4],
    ["leslie", "Azure architecture", 3],
    ["bernard", "AI strategy", 4],
    ["bernard", "Microsoft 365", 3],
    ["bernard", "Microsoft Copilot", 3],
    ["bernard", "Power Platform", 2],
    ["matt", "Cybersecurity", 5],
    ["matt", "Entra ID", 4],
    ["matt", "Azure administration", 3],
    ["matt", "AWS", 3],
    ["meiling", "Microsoft 365", 5],
    ["meiling", "Microsoft Copilot", 5],
    ["meiling", "Copilot Studio", 2],
    ["meiling", "Azure fundamentals", 3],
    ["adrian", "Azure fundamentals", 5],
    ["adrian", "Azure administration", 5],
    ["adrian", "Azure architecture", 4],
    ["adrian", "Azure AI", 2],
    ["priya", "Generative AI", 4],
    ["priya", "Azure AI", 3],
    ["priya", "AI strategy", 3],
    ["priya", "Power Platform", 4],
    ["oscar", "Alibaba Cloud", 4],
    ["oscar", "AWS", 3],
    ["oscar", "Azure fundamentals", 2],
  ];
  for (const [person, skill, level] of skillRows) {
    addSkill.run(personId.get(person), skillId.get(skill), level);
  }

  const addCert = db.prepare(
    `INSERT INTO certifications (person_id, name, code, earned_on, expires_on)
     VALUES (?, ?, ?, ?, ?)`,
  );
  const certs: [string, string, string, string, string | null][] = [
    ["ken", "Microsoft Certified Trainer", "MCT", "2002-06-01", null],
    ["ken", "Microsoft 365 Copilot and Agent Administration Fundamentals", "AB-900", "2026-01-31", "2027-01-31"],
    ["ken", "Copilot Studio agent builder", "AB-620", "2026-06-27", "2027-06-27"],
    ["ken", "Developing AI Apps and Agents on Azure", "AI-103", "2026-06-24", "2027-06-24"],
    ["ken", "Azure AI Engineer Associate", "AI-102", "2025-08-12", "2026-08-12"],
    ["leslie", "Microsoft 365 Administrator", "MS-102", "2025-12-20", "2026-12-20"],
    ["leslie", "Identity and Access Administrator", "SC-300", "2026-09-15", "2027-09-15"],
    ["leslie", "AWS Certified Solutions Architect – Associate", "SAA-C03", "2024-03-01", "2027-03-01"],
    ["leslie", "Microsoft Azure Fundamentals", "AZ-900", "2024-01-15", null],
    ["matt", "Azure Security Engineer Associate", "AZ-500", "2025-12-20", day(18)],
    ["matt", "Microsoft Security Operations Analyst", "SC-200", "2026-02-01", "2027-02-01"],
    ["adrian", "Microsoft Azure Administrator", "AZ-104", "2026-01-20", day(49)],
    ["adrian", "Microsoft Azure Fundamentals", "AZ-900", "2024-05-02", null],
    ["meiling", "Microsoft 365 Administrator", "MS-102", "2026-03-01", day(89)],
    ["meiling", "Microsoft Azure Fundamentals", "AZ-900", "2025-11-11", null],
    ["priya", "Microsoft Azure AI Fundamentals", "AI-900", "2026-05-01", null],
    ["oscar", "Alibaba Cloud Certified Associate", "ACA-CC", "2025-12-15", "2027-12-15"],
    ["oscar", "AWS Certified Cloud Practitioner", "CLF-C02", "2026-04-01", "2029-04-01"],
    ["bernard", "Microsoft 365 Copilot and Agent Administration Fundamentals", "AB-900", day(-5), day(360)],
  ];
  for (const [person, name, code, earned, expires] of certs) {
    addCert.run(personId.get(person), name, code, earned, expires);
  }

  const qualify = db.prepare(
    "INSERT INTO person_qualified_courses (person_id, course_id) VALUES (?, ?)",
  );
  const canTeach: [string, string[]][] = [
    ["ken", ["AZ-900", "AZ-104", "AI-102", "AI-103", "AB-900", "AB-620", "MS-102", "COP-WXP"]],
    ["leslie", ["AZ-900", "MS-102", "SC-300", "CLF-C02"]],
    ["meiling", ["AZ-900", "MS-102", "AB-900", "COP-WXP"]],
    ["adrian", ["AZ-900", "AZ-104"]],
    ["oscar", ["CLF-C02", "ACA-CC"]],
  ];
  for (const [person, codes] of canTeach) {
    for (const code of codes) qualify.run(personId.get(person), courseId.get(code));
  }

  const addDev = db.prepare(
    `INSERT INTO development_items (person_id, kind, title, target_date, status, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const plans: [string, string, string, string, string, string][] = [
    ["oscar", "exam", "AZ-104 Microsoft Azure Administrator", day(-18), "not_started", "He cannot teach Azure until this is underway. Still not started."],
    ["adrian", "skill", "Azure AI Foundry, enough to co-teach AI-102", day(-4), "in_progress", "Shadow Ken on the next AI-102. Labs are half done."],
    ["adrian", "exam", "AZ-305 Azure Solutions Architect", day(45), "not_started", "After the Peak Retail class. Not urgent yet."],
    ["matt", "exam", "AZ-500 renewal", day(-12), "not_started", "The current AZ-500 lapses this month. Book the renewal exam."],
    ["priya", "exam", "SC-300 Identity and Access Administrator", day(16), "exam_booked", "Pearson VUE, Admiralty, morning sitting."],
    ["meiling", "course", "AB-620 Copilot Studio", day(40), "in_progress", "Ken is the mentor. Goal is to teach Copilot Studio next quarter."],
    ["meiling", "exam", "AI-102 Azure AI Engineer", day(-40), "failed", "First attempt. Retry after the public Copilot classes settle."],
    ["bernard", "exam", "AB-900 Copilot administration", day(-5), "passed", "Sat the fundamentals exam. Not a teaching sign-off."],
    ["leslie", "skill", "Copilot Studio delivery", day(25), "in_progress", "Enough to co-deliver AB-620 with Ken, not to lead it yet."],
    ["ken", "exam", "AI-500", day(-60), "passed", "Passed in October 2026."],
  ];
  for (const [person, kind, title, target, status, notes] of plans) {
    addDev.run(personId.get(person), kind, title, target, status, notes);
  }

  const addLeave = db.prepare(
    `INSERT INTO unavailable_dates (person_id, start_date, end_date, reason)
     VALUES (?, ?, ?, ?)`,
  );
  const leave: [string, number, number, string][] = [
    ["leslie", 12, 14, "Annual leave"],
    ["matt", 8, 9, "Out of office — Sydney"],
    ["oscar", 21, 23, "Annual leave"],
    ["ken", 30, 32, "No client delivery — community planning"],
  ];
  for (const [person, from, to, reason] of leave) {
    addLeave.run(personId.get(person), day(from), day(to), reason);
  }

  const insertEngagement = db.prepare(
    `INSERT INTO engagements
      (kind, title, client, start_date, end_date, delivery, location, status, course_id, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const linkEngagementSkill = db.prepare(
    "INSERT INTO engagement_required_skills (engagement_id, skill_id) VALUES (?, ?)",
  );
  const engagementId = new Map<string, number>();
  const engagements: {
    key: string;
    kind: string;
    title: string;
    client: string;
    from: number;
    to: number;
    delivery: string;
    location: string;
    status: string;
    course: string | null;
    notes: string;
    skills: string[];
  }[] = [
    {
      key: "quickwins",
      kind: "project",
      title: "AI Quick Wins Sprint",
      client: "Starlight Logistics",
      from: 0,
      to: 0,
      delivery: "onsite",
      location: "Kwun Tong, Hong Kong",
      status: "in_progress",
      course: null,
      notes: "One working day. Pick the tools that give the ops team time back, and leave one of them running.",
      skills: ["AI strategy", "Microsoft Copilot"],
    },
    {
      key: "brain",
      kind: "project",
      title: "Company Brain",
      client: "Lan Kwai Chambers",
      from: -1,
      to: 18,
      delivery: "hybrid",
      location: "Central, Hong Kong",
      status: "in_progress",
      course: null,
      notes: "An assistant over the firm's own precedents and policies, with a source on every answer.",
      skills: ["Generative AI", "Azure AI"],
    },
    {
      key: "security",
      kind: "project",
      title: "AI Security & Governance Sprint",
      client: "Southern Cross Mutual",
      from: 5,
      to: 9,
      delivery: "onsite",
      location: "Sydney",
      status: "confirmed",
      course: null,
      notes: "One week. Benchmarked against ISO/IEC 42001 and the NIST AI RMF. Two of Matt's days clash with his out-of-office.",
      skills: ["Cybersecurity", "Entra ID"],
    },
    {
      key: "ab900",
      kind: "training",
      title: "AB-900 public class",
      client: "Public class",
      from: 1,
      to: 1,
      delivery: "online",
      location: "Microsoft Teams",
      status: "confirmed",
      course: "AB-900",
      notes: "One-day Copilot administration class. Ken is also booked on Company Brain that day — the schedule shows the clash.",
      skills: ["Microsoft Copilot"],
    },
    {
      key: "az104",
      kind: "training",
      title: "AZ-104 for the platform team",
      client: "Peak Retail",
      from: 5,
      to: 8,
      delivery: "onsite",
      location: "Kowloon Bay, Hong Kong",
      status: "confirmed",
      course: "AZ-104",
      notes: "Private class. Adrian is signed off to teach AZ-104.",
      skills: ["Azure administration"],
    },
    {
      key: "copilot",
      kind: "training",
      title: "Copilot in Word, Excel, and PowerPoint",
      client: "Public class",
      from: 6,
      to: 6,
      delivery: "online",
      location: "Microsoft Teams",
      status: "confirmed",
      course: "COP-WXP",
      notes: "Cantonese delivery. Two sessions, one office scenario.",
      skills: ["Microsoft Copilot"],
    },
    {
      key: "sc300",
      kind: "training",
      title: "SC-300 identity class",
      client: "Harbourline Bank",
      from: 12,
      to: 15,
      delivery: "hybrid",
      location: "Admiralty, Hong Kong",
      status: "confirmed",
      course: "SC-300",
      notes: "Leslie is qualified. The first three days overlap her annual leave.",
      skills: ["Entra ID"],
    },
    {
      key: "ai103",
      kind: "training",
      title: "AI-103 developer class",
      client: "Northwind Insurance",
      from: 13,
      to: 16,
      delivery: "online",
      location: "Microsoft Teams",
      status: "planned",
      course: "AI-103",
      notes: "Sample warning: Oscar is on the class and is not qualified to teach AI-103. Ken is.",
      skills: ["Azure AI", "Generative AI"],
    },
    {
      key: "az900",
      kind: "training",
      title: "AZ-900 internal enablement",
      client: "Prime Amigos",
      from: 19,
      to: 19,
      delivery: "online",
      location: "Microsoft Teams",
      status: "planned",
      course: "AZ-900",
      notes: "Internal session before a quiet stretch. No clash in the sample.",
      skills: ["Azure fundamentals"],
    },
    {
      key: "rollout",
      kind: "project",
      title: "Copilot rollout advisory",
      client: "Peak Retail",
      from: -24,
      to: -15,
      delivery: "hybrid",
      location: "Kowloon Bay, Hong Kong",
      status: "completed",
      course: null,
      notes: "Finished. Kept so the calendar can be scrolled backward.",
      skills: ["Microsoft Copilot", "Microsoft 365"],
    },
  ];
  for (const engagement of engagements) {
    const info = insertEngagement.run(
      engagement.kind,
      engagement.title,
      engagement.client,
      day(engagement.from),
      day(engagement.to),
      engagement.delivery,
      engagement.location,
      engagement.status,
      engagement.course ? courseId.get(engagement.course) : null,
      engagement.notes,
    );
    const id = Number(info.lastInsertRowid);
    engagementId.set(engagement.key, id);
    for (const name of engagement.skills) {
      linkEngagementSkill.run(id, skillId.get(name));
    }
  }

  const assign = db.prepare(
    `INSERT INTO assignments (person_id, engagement_id, start_date, end_date, role_label)
     VALUES (?, ?, ?, ?, ?)`,
  );
  const bookings: [string, string, number, number, string][] = [
    ["bernard", "quickwins", 0, 0, "Lead"],
    ["ken", "brain", -1, 2, "Lead"],
    ["priya", "brain", 0, 18, "Consultant"],
    ["matt", "security", 5, 9, "Lead"],
    ["ken", "ab900", 1, 1, "Instructor"],
    ["adrian", "az104", 5, 8, "Instructor"],
    ["meiling", "copilot", 6, 6, "Instructor"],
    ["leslie", "sc300", 12, 15, "Instructor"],
    ["oscar", "ai103", 13, 16, "Instructor"],
    ["ken", "az900", 19, 19, "Instructor"],
    ["meiling", "rollout", -24, -18, "Consultant"],
    ["bernard", "rollout", -20, -15, "Lead"],
  ];
  for (const [person, engagement, from, to, role] of bookings) {
    assign.run(
      personId.get(person),
      engagementId.get(engagement),
      day(from),
      day(to),
      role,
    );
  }

  db.prepare(
    "INSERT INTO app_meta (key, value) VALUES ('dataset', 'sample')",
  ).run();
}

const WIPE = `
DELETE FROM assignments;
DELETE FROM engagement_required_skills;
DELETE FROM engagements;
DELETE FROM development_items;
DELETE FROM person_qualified_courses;
DELETE FROM certifications;
DELETE FROM person_skills;
DELETE FROM unavailable_dates;
DELETE FROM course_required_certs;
DELETE FROM course_required_skills;
DELETE FROM courses;
DELETE FROM skills;
DELETE FROM people;
DELETE FROM app_meta;
`;

/** Clears every row and loads the sample roster again. */
export function reseed(db: Database): void {
  const run = db.transaction(() => {
    db.exec(WIPE);
    seed(db);
  });
  run();
}
