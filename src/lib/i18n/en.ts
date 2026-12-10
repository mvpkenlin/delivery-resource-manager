/**
 * English copy for the whole app.
 *
 * Keep user-visible sentences here so a Traditional Chinese file can mirror
 * this shape later (`zh-Hant.ts`). Components should read `copy.something`
 * instead of writing English inline.
 *
 * To add a language: copy this file, translate the strings, and switch the
 * export in `src/lib/i18n/index.ts`.
 */

export const en = {
  locale: "en",
  appName: "Prime Amigos Delivery Resource Manager",
  product: "Prime Amigos",
  productLine: "Delivery",
  tagline: "People, classes, and consulting, on one desk.",

  nav: {
    dashboard: "Dashboard",
    people: "People",
    catalog: "Catalog",
    engagements: "Projects & classes",
    schedule: "Schedule",
    finder: "Who's free?",
    admin: "Users & Access",
  },

  session: {
    signedIn: "Signed in as",
  },

  sample: {
    title: "Sample desk.",
    body: "Four names are from the public Prime Amigos site. Mei-Ling, Adrian, Priya, and Oscar are fictional. Nothing here is a live booking.",
    reset: "Reset sample data",
    resetHelp: "Puts the original sample roster back. This wipes any edits.",
    confirmReset: "Replace everything with the sample roster",
    live: "This is my own data",
    liveHelp: "Hides this note. Your records stay as they are.",
  },

  actions: {
    save: "Save",
    cancel: "Cancel",
    add: "Add",
    remove: "Remove",
    edit: "Edit",
    create: "Create",
    assign: "Assign",
    assignAnyway: "Assign anyway",
    back: "Back",
    today: "Today",
    search: "Find people",
    tryAgain: "Try again",
    close: "Close",
  },

  roles: {
    consultant: "Consultant",
    trainer: "Trainer",
    both: "Consultant & trainer",
  },

  proficiency: {
    1: "Beginner",
    2: "Developing",
    3: "Intermediate",
    4: "Advanced",
    5: "Expert",
  },

  delivery: {
    onsite: "On-site",
    online: "Online",
    hybrid: "Hybrid",
  },

  engagementKind: {
    project: "Project",
    training: "Training class",
  },

  engagementStatus: {
    planned: "Planned",
    confirmed: "Confirmed",
    in_progress: "In progress",
    completed: "Completed",
    cancelled: "Cancelled",
  },

  devKind: {
    course: "Course",
    skill: "Skill",
    exam: "Exam",
  },

  devStatus: {
    not_started: "Not started",
    in_progress: "In progress",
    exam_booked: "Exam booked",
    passed: "Passed",
    failed: "Failed",
  },

  conflicts: {
    title: "Check before you assign",
    doubleBooking: (title: string, range: string) =>
      `Already booked on ${title} (${range}).`,
    unavailable: (reason: string, range: string) =>
      `Marked unavailable: ${reason} (${range}).`,
    notQualified: (code: string, title: string) =>
      `Not qualified to teach ${code} ${title}.`,
    acknowledge: "I have seen the warnings and still want to assign them.",
  },

  errors: {
    required: "Please fill in the required fields.",
    bad_email: "Enter an email address.",
    bad_dates: "The end date has to be on or after the start date.",
    bad_number: "Enter a number greater than zero.",
    bad_proficiency: "Pick a proficiency from 1 to 5.",
    not_found: "That record is no longer there. Refresh the page.",
    skill_in_use:
      "That skill is still linked to a person, a course, or a project. Remove those links first.",
    course_in_use:
      "That course is still linked to a person or a class. Remove those links first.",
    duplicate_code: "A course with that code already exists.",
    duplicate_skill: "A skill with that name already exists.",
    duplicate_person_skill: "They already have that skill. Change the level instead.",
    generic: "That did not save. Check the fields and try again.",
    last_admin: "That would leave the desk with no administrator. Add another admin first.",
  },

  auth: {
    signInTitle: "Sign in",
    signInIntro:
      "Use a Microsoft account or a Google account. Microsoft includes outlook.com, hotmail.com, live.com, and work or school accounts.",
    microsoft: "Continue with Microsoft",
    microsoftHint: "Personal, work, or school",
    google: "Continue with Google",
    googleHint: "Gmail or Google Workspace",
    signOut: "Sign out",
    devTitle: "Development sign-in",
    devBody:
      "Microsoft and Google are not configured, so this local server offers pretend accounts. These buttons are not available in production, and they disappear once either provider is configured.",
    devAdmin: "Sign in as dev admin",
    devAdminHint: "Full access, including Users & Access",
    devViewer: "Sign in as dev viewer",
    devViewerHint: "Can open every module. Cannot change anything.",
    notConfiguredTitle: "Sign-in is not set up",
    notConfiguredBody:
      "This server is missing AUTH_SECRET or a Microsoft or Google client. The setup steps are in docs/AUTH.md.",
    missingSecret:
      "AUTH_SECRET is not set. Generate one, put it in the server settings, and restart. The steps are in docs/AUTH.md.",
    errorTenant:
      "That Microsoft account is not in an allowed organization. Sign in with a different account, or ask an administrator to update the allowed tenants.",
    errorEmail: "That account did not share an email address, so it cannot be used here.",
    errorGeneric: "Sign-in did not complete. Try again.",
    you: "You",
  },

  pending: {
    title: "Waiting for access",
    body: "You are signed in. An administrator has not given you a module yet. You can sign out and come back after they do. The rest of the desk stays closed until then.",
  },

  disabledAccount: {
    title: "This account is turned off",
    body: "An administrator disabled this sign-in. You cannot open the desk until they turn it back on.",
  },

  forbidden: {
    title: "You cannot do that",
    body: "Your access does not include that change. Ask an administrator if you need to edit this part of the desk.",
    home: "Back to the desk",
  },

  access: {
    readOnly: "You can view this page. You do not have permission to change it.",
    adminEyebrow: "Admin",
    adminTitle: "Users & Access",
    adminIntro:
      "Everyone who has signed in. No access hides a module. View can open it. Edit can change it. Administrators can open and change every module, and they can open this page.",
    adminNote:
      "Administrators can view and edit every module while Admin is on. The levels below are what they keep if you turn Admin off. Leaving every level on No access puts them on the waiting page.",
    bootstrapHint:
      "Emails listed in ADMIN_EMAILS become administrators again each time they sign in. Remove an email from that setting before you take admin away, or the next sign-in grants it again.",
    empty: "No one has signed in yet.",
    adminLabel: "Admin",
    disabledLabel: "Disabled",
    save: "Save access",
    onlyAdmin: "This is the only administrator. Add another admin before you turn this off or disable the account.",
    lastSignIn: "Last sign-in",
    signedInWith: "Signed in with",
    waiting: "Waiting for access",
    modules: {
      dashboard: "Dashboard",
      people: "People",
      catalog: "Skills & courses",
      projects: "Projects",
      training: "Training classes",
      schedule: "Schedule",
      finder: "Who's free?",
    },
    levelNone: "No access",
    levelView: "View",
    levelEdit: "Edit",
    providers: {
      microsoft: "Microsoft",
      google: "Google",
      dev: "Development",
    },
    auditTitle: "Recent access changes",
    auditEmpty: "No access changes yet.",
    bootstrapAudit: "Granted admin on sign-in because this email is listed in ADMIN_EMAILS.",
    devAdminAudit: "Development admin sign-in restored administrator access.",
  },

  dashboard: {
    eyebrow: "Delivery desk",
    title: "Today",
    intro:
      "Who is out, who is overdue, and which certificates need a renewal before they lapse.",
    bookedThisWeek: "Booked this week",
    bookedHint: "People with at least one assignment",
    warnings: "Open warnings",
    warningsHint: "Clashes in the next 30 days",
    overdue: "Overdue development",
    overdueHint: "Study or exam items past their target",
    certs: "Certificates due",
    certsHint: "Expired, or expiring within 90 days",
    upcoming: "Coming up",
    upcomingEmpty: "Nothing booked in the next three weeks.",
    attention: "Needs a look",
    attentionEmpty: "No overdue study items, and no certificates due soon.",
    utilization: "Utilization this month",
    utilizationHint:
      "Share of weekdays this month that already have a booking. Weekends are left out. A full bar means a full calendar, not a verdict.",
    overAllocated: (days: number) =>
      days === 1 ? "1 day double-booked" : `${days} days double-booked`,
    free: "Clear",
    viewSchedule: "Open the schedule",
    viewPerson: "Open profile",
  },

  people: {
    eyebrow: "Roster",
    title: "People",
    intro: "Consultants and trainers, with the skills, certificates, and days they cannot work.",
    add: "Add a person",
    addTitle: "New person",
    empty: "No one is on the roster yet.",
    search: "No one matches that filter.",
    skills: "Skills",
    qualified: "Can teach",
    unavailable: "Out",
    remove: "Remove this person",
    removeHelp: "Their assignments, certificates, and development plan are removed too.",
    confirmRemove: "Remove person",
    profile: "Profile",
    notes: "Notes",
    photo: "Photo URL",
    photoHint: "Optional. Leave blank to use initials.",
    email: "Email",
    name: "Name",
    role: "Role",
    saveProfile: "Save profile",
    none: "None yet.",
  },

  skills: {
    title: "Skills",
    add: "Add a skill",
    level: "Proficiency",
    held: "Skills held",
    catalog: "Skill list",
    name: "Skill name",
    category: "Category",
    remove: "Remove skill",
    empty: "No skills in the catalog yet.",
    inUse: (count: number) =>
      count === 1 ? "1 person" : `${count} people`,
  },

  certs: {
    title: "Certifications",
    add: "Add a certification",
    name: "Certificate name",
    code: "Code",
    earned: "Date earned",
    expires: "Expiry",
    noExpiry: "No expiry",
    expired: "Expired",
    soon: "Expiring",
    remove: "Remove certification",
    empty: "No certifications recorded.",
  },

  courses: {
    title: "Courses",
    add: "Add a course",
    code: "Code",
    name: "Title",
    days: "Duration (days)",
    vendor: "Vendor",
    description: "Description",
    requiredSkills: "Required skills",
    requiredCerts: "Related certificates",
    requiredCertsHint: "Codes separated by commas, for example AZ-900, AZ-104. This is a note on the catalog. It does not by itself qualify someone to teach.",
    qualifiedTitle: "Qualified to teach",
    qualifiedHint: "Tick the courses this person is signed off to deliver. Holding the exam is not the same thing.",
    saveQualified: "Save teaching list",
    empty: "No courses in the catalog yet.",
    remove: "Remove course",
    duration: (days: number) => (days === 1 ? "1 day" : `${days} days`),
  },

  development: {
    title: "Development plan",
    intro: "Courses, skills, and exams assigned so this person can prepare, study, or sit them.",
    add: "Add a plan item",
    target: "Target date",
    status: "Status",
    kind: "Type",
    itemTitle: "What they are working toward",
    notes: "Notes",
    overdue: "Overdue",
    empty: "Nothing on the plan yet.",
    remove: "Remove item",
    save: "Save item",
  },

  leave: {
    title: "Unavailable dates",
    intro: "Leave, public holidays, and other days they should not be assigned.",
    add: "Add dates",
    reason: "Reason",
    from: "From",
    to: "To",
    empty: "No unavailable dates.",
    remove: "Remove dates",
  },

  catalog: {
    eyebrow: "Catalog",
    title: "Courses and skills",
    intro: "What Prime Amigos delivers, and the skills those deliveries ask for.",
    coursesTab: "Courses",
    skillsTab: "Skills",
  },

  engagements: {
    eyebrow: "Work",
    title: "Projects and classes",
    intro: "Consulting engagements and instructor-led classes. Assign people from the detail page.",
    add: "New engagement",
    empty: "Nothing here yet.",
    filterAll: "All",
    kind: "Type",
    name: "Title",
    deliveryMode: "Delivery",
    client: "Client",
    dates: "Dates",
    where: "Location",
    whereHint: "Room, city, or “Microsoft Teams”.",
    status: "Status",
    course: "Course",
    courseNone: "No course linked",
    courseHint: "Used when the type is a training class. Projects ignore it.",
    skills: "Required skills",
    notes: "Notes",
    save: "Save engagement",
    remove: "Remove this engagement",
    removeHelp: "Assignments on it are removed too. People stay on the roster.",
    confirmRemove: "Remove engagement",
    assignments: "Assignments",
    assignmentIntro: "Who is on this work, and for which days. Warnings do not block you.",
    person: "Person",
    roleOn: "Role on this work",
    roleHint: "For example Instructor, Lead, or Support.",
    noAssignments: "No one is assigned yet.",
    removeAssignment: "Remove assignment",
    notFound: "That engagement is not on the desk.",
    edit: "Details",
  },

  schedule: {
    eyebrow: "Calendar",
    title: "Assignment schedule",
    intro: "Who is booked where. Magenta marks a clash, leave, or a class the person is not qualified to teach.",
    week: "Week",
    month: "Month",
    previous: "Previous",
    next: "Next",
    person: "Person",
    leave: "Leave",
    empty: "No bookings in this view.",
    warnings: "Warnings in this view",
    warningsEmpty: "No clashes in this view.",
    project: "Project",
    training: "Class",
    open: "Open engagement",
  },

  finder: {
    eyebrow: "Finder",
    title: "Who's free?",
    intro: "Pick the dates and, if you need one, a skill or a course. Available people are clear of bookings and leave.",
    from: "From",
    to: "To",
    need: "Skill or course",
    anyone: "Anyone — dates only",
    skillsGroup: "Skills",
    coursesGroup: "Courses",
    available: "Available",
    availableEmpty: "No one qualified is free across every day in that range.",
    blocked: "Qualified, but not free",
    blockedEmpty: "Everyone who matches is free.",
    unmatched: "Not a match",
    level: (label: string) => `Proficiency: ${label}`,
    canTeach: "Qualified to teach this course",
    booked: (title: string, range: string) => `Booked on ${title} (${range}).`,
    away: (reason: string, range: string) => `${reason} (${range}).`,
    results: "Results",
  },

  empty: {
    title: "Nothing to show",
  },

  failure: {
    title: "Something went wrong",
    body: "The page could not be loaded. Your data file is still on disk.",
  },

  missing: {
    title: "Not found",
    body: "That page is not on the desk.",
    home: "Back to the dashboard",
  },
} as const;

export type Messages = typeof en;
