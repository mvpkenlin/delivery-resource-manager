# Prime Amigos Delivery Resource Manager

A small desk for Ken Lin to see who can deliver consulting work and who can teach a class. It keeps people, the course catalog, projects, training classes, and the assignment calendar in one place.

The app is English. The wording lives in one file so Traditional Chinese can be added later without hunting through the screens.

## Run it locally

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:4721](http://127.0.0.1:4721).

The first launch creates `data/prime-amigos.sqlite` and fills it with sample data. That file is not committed. Your edits stay in it across restarts.

Other commands:

```bash
npm test          # conflict and availability rules
npm run lint
npm run build
npm start         # production server, same port
```

To throw away your edits and load the sample roster again, use **Reset sample data** on any page, or delete `data/prime-amigos.sqlite` and restart.

## What you can do

- **People.** Add, edit, and remove consultants and trainers. Each person has a role, email, notes, an initials avatar (or a photo URL), skills with a level from 1 to 5, certifications, the courses they are signed off to teach, days they are away, and a development plan.
- **Catalog.** Courses (code, title, days, required skills, related certificate codes) and the skill list.
- **Projects and classes.** Engagements have a type, client, dates, on-site / online / hybrid, a status, and optional required skills. A class can point at a course.
- **Schedule.** Week and month. Assign someone for a date range. The desk warns, and still lets you save, when they are already booked, when the dates hit leave, or when a class is one they are not qualified to teach.
- **Who's free?** Pick dates and, if you need one, a skill or a course. People who match and are clear show first. Qualified people who are booked or away are listed with the reason.
- **Dashboard.** Coming up, overdue study items, certificates that have expired or expire within 90 days, and how full each person's month is.

Overdue means the target date is before today and the item is still Not started, In progress, or Exam booked. Passed and failed are finished, so they are not marked overdue.

## Sample story

The roster mixes the four people named on the public Prime Amigos site (Ken Lin, Leslie Yeung, Bernard Ling, Matt Duckworth) with four fictional colleagues. A few bookings are awkward on purpose:

- Ken teaches the AB-900 public class on a day he is also on the Lan Kwai Chambers project.
- Leslie's SC-300 class overlaps her annual leave.
- Matt's Sydney sprint overlaps two days he is marked out of office.
- Oscar is assigned to AI-103, which he is not signed off to teach. Who's free for that course on those dates should show Ken.

## How the code is laid out

```
src/app/(desk)/          screens. One folder per area.
src/components/          shared layout, forms, and the calendar.
src/components/ui/       buttons, inputs, dialogs (shadcn/ui).
src/lib/scheduling.ts    date overlap, clashes, who's free, utilization.
src/lib/db/              SQLite: tables, seed data, reads, writes.
src/lib/actions.ts       form handlers. The screens post here.
src/lib/i18n/en.ts       every sentence the UI shows.
src/lib/auth.ts          who is "signed in". No real sign-in yet.
tests/scheduling.test.ts the rules, without the database.
```

A request works like this:

1. The browser asks for a page, or submits a form.
2. A server component in `src/app` reads SQLite through `src/lib/db/queries.ts`.
3. Clash checks call `src/lib/scheduling.ts`. Those functions do not know about the database, which is why the tests can call them directly.
4. A form posts to a function in `src/lib/actions.ts`, which writes through `src/lib/db/mutations.ts` and reloads the page.

Dates are stored as `YYYY-MM-DD`. A range includes both ends: a class that ends on Friday overlaps a leave day that starts on Friday. A booking that starts the next day does not overlap.

"Qualified to teach" is an explicit list on the person. Holding the exam is not the same thing, and the certificate codes on a course are notes for the catalog. They do not qualify anyone by themselves.

Utilization counts weekdays in the current month. A weekend booking does not fill the bar. Two bookings on the same weekday count once toward the percentage and are also flagged as double-booked.

## Adding Traditional Chinese later

1. Copy `src/lib/i18n/en.ts` to `src/lib/i18n/zh-Hant.ts`.
2. Translate the strings. Keep the function shapes (`(name) => ...`) the same.
3. In `src/lib/i18n/index.ts`, export the new catalog as `copy`.
4. Set `locale` to `zh-Hant`. The `<html lang>` attribute follows that value.
5. Date formatting uses `en-HK` in `src/lib/format.ts`. Change `LOCALE` there when the language changes.

## Adding Microsoft Entra ID sign-in later

v1 has no login. `getCurrentUser()` in `src/lib/auth.ts` always returns Ken, and the sidebar says it is a local demo. The file comments list the steps: an Entra app registration, Auth.js with the Microsoft Entra ID provider, secrets in the environment (never in source), and a check in `src/app/(desk)/layout.tsx`. Nothing in the screens reaches around that function, so the gate can sit in one place.

## Stack

- [Next.js](https://nextjs.org/) (App Router) and React
- TypeScript
- Tailwind CSS and [shadcn/ui](https://ui.shadcn.com/)
- SQLite through [better-sqlite3](https://github.com/WiseLibs/better-sqlite3), one file on disk
- Node's built-in test runner for the scheduling rules

There is no account system and no separate database server.
