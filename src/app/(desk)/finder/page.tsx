import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Field, SelectInput } from "@/components/field";
import { PageHeader } from "@/components/page-header";
import { RolePill } from "@/components/status-pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireView } from "@/lib/auth";
import { finderPeople, listCourses, listSkills } from "@/lib/db/queries";
import { formatRange, one, proficiencyLabel } from "@/lib/format";
import { copy } from "@/lib/i18n";
import { addDays, assessPerson, todayIso } from "@/lib/scheduling";

export const metadata = { title: "Who's free?" };

export default async function FinderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireView("finder");
  const params = await searchParams;
  const today = todayIso();
  const from = one(params.from) && /^\d{4}-\d{2}-\d{2}$/.test(one(params.from) ?? "") ? one(params.from)! : today;
  const to = one(params.to) && /^\d{4}-\d{2}-\d{2}$/.test(one(params.to) ?? "") ? one(params.to)! : addDays(today, 4);
  const need = one(params.need) ?? "";
  const skillId = need.startsWith("skill:") ? Number(need.slice(6)) : null;
  const courseId = need.startsWith("course:") ? Number(need.slice(7)) : null;
  const badRange = from > to;
  const skills = listSkills();
  const courses = listCourses();
  const people = badRange
    ? []
    : finderPeople().map((person) => ({
        person,
        assessment: assessPerson({
          rangeStart: from,
          rangeEnd: to,
          skillId,
          courseId,
          skills: person.skills,
          qualifiedCourseIds: person.qualifiedCourseIds,
          assignments: person.assignments,
          unavailable: person.unavailable,
        }),
      }));
  const matches = people.filter((row) => row.assessment.qualified);
  const available = matches.filter((row) => row.assessment.available);
  const blocked = matches.filter((row) => !row.assessment.available);

  return (
    <>
      <PageHeader eyebrow={copy.finder.eyebrow} title={copy.finder.title} intro={copy.finder.intro} />
      <form className="grid gap-3 rounded-2xl border border-[#e4e7ea] bg-white p-4 md:grid-cols-4">
        <Field label={copy.finder.from}>
          <Input name="from" type="date" required defaultValue={from} className="h-9" />
        </Field>
        <Field label={copy.finder.to}>
          <Input name="to" type="date" required defaultValue={to} className="h-9" />
        </Field>
        <Field label={copy.finder.need} className="md:col-span-2">
          <SelectInput name="need" defaultValue={need}>
            <option value="">{copy.finder.anyone}</option>
            <optgroup label={copy.finder.skillsGroup}>
              {skills.map((skill) => (
                <option key={skill.id} value={`skill:${skill.id}`}>
                  {skill.name}
                </option>
              ))}
            </optgroup>
            <optgroup label={copy.finder.coursesGroup}>
              {courses.map((course) => (
                <option key={course.id} value={`course:${course.id}`}>
                  {course.code} — {course.title}
                </option>
              ))}
            </optgroup>
          </SelectInput>
        </Field>
        <div className="md:col-span-4">
          <Button type="submit" className="rounded-full font-bold">{copy.actions.search}</Button>
        </div>
      </form>
      {badRange ? <p className="mt-4 text-sm font-semibold text-[#9d1248]">{copy.errors.bad_dates}</p> : null}

      <section className="mt-6">
        <h2 className="text-lg font-extrabold">
          {copy.finder.available}
          <span className="ml-2 text-sm font-bold text-[#5c5c5c]">{formatRange(from, to)}</span>
        </h2>
        {available.length === 0 ? (
          <p className="mt-2 text-sm text-[#5c5c5c]">{copy.finder.availableEmpty}</p>
        ) : (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {available.map(({ person, assessment }) => (
              <li key={person.id} className="flex gap-3 rounded-2xl border border-[#c5d46a] bg-white p-4">
                <Avatar name={person.name} photoUrl={person.photoUrl} />
                <div>
                  <Link href={`/people/${person.id}`} className="font-extrabold hover:text-[#1c86cc]">{person.name}</Link>
                  <div className="mt-1"><RolePill role={person.role} /></div>
                  <p className="mt-1 text-sm text-[#3f4a12]">
                    {assessment.proficiency
                      ? copy.finder.level(proficiencyLabel(assessment.proficiency))
                      : courseId
                        ? copy.finder.canTeach
                        : copy.dashboard.free}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-extrabold">{copy.finder.blocked}</h2>
        {blocked.length === 0 ? (
          <p className="mt-2 text-sm text-[#5c5c5c]">{copy.finder.blockedEmpty}</p>
        ) : (
          <ul className="mt-3 grid gap-3">
            {blocked.map(({ person, assessment }) => (
              <li key={person.id} className="rounded-2xl border border-[#e4e7ea] bg-white p-4">
                <Link href={`/people/${person.id}`} className="font-extrabold hover:text-[#1c86cc]">{person.name}</Link>
                <ul className="mt-1 grid gap-1">
                  {assessment.blockers.map((blocker, index) => (
                    <li key={index} className="text-sm text-[#5c5c5c]">
                      {blocker.type === "booked"
                        ? copy.finder.booked(blocker.title, formatRange(blocker.start, blocker.end))
                        : copy.finder.away(blocker.reason, formatRange(blocker.start, blocker.end))}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
