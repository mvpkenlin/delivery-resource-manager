import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { Field, SelectInput } from "@/components/field";
import { FormNotice } from "@/components/notice";
import { DevPill, RolePill } from "@/components/status-pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  addLeaveAction,
  deleteCertAction,
  deleteDevAction,
  deleteLeaveAction,
  deletePersonAction,
  removeSkillAction,
  saveCertAction,
  saveDevAction,
  saveQualifiedAction,
  setSkillAction,
  updatePersonAction,
} from "@/lib/actions";
import { ReadOnlyNote } from "@/components/read-only-note";
import { canEdit } from "@/lib/access";
import { requireView } from "@/lib/auth";
import { getPerson, listCourses, listSkills } from "@/lib/db/queries";
import { expiryState, formatRange, one, proficiencyLabel } from "@/lib/format";
import { copy } from "@/lib/i18n";
import { todayIso } from "@/lib/scheduling";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const person = getPerson(Number((await params).id));
  return { title: person?.name ?? copy.missing.title };
}

export default async function PersonPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireView("people");
  const editable = canEdit(actor, "people");
  const { id } = await params;
  const query = await searchParams;
  const today = todayIso();
  const person = getPerson(Number(id), today);
  if (!person) notFound();
  const skills = listSkills();
  const courses = listCourses();
  const held = new Set(person.skills.map((skill) => skill.id));
  const availableSkills = skills.filter((skill) => !held.has(skill.id));

  return (
    <div className={cn("grid gap-4", !editable && "[&_button]:hidden [&_[data-create]]:hidden")}>
      {editable ? null : <ReadOnlyNote />}
      <p>
        <Link href="/people" className="text-sm font-bold text-[#1c86cc] hover:underline">
          ← {copy.people.title}
        </Link>
      </p>
      <FormNotice code={one(query.error)} />

      <section className="rounded-2xl border border-[#e4e7ea] bg-white p-4 md:p-5">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar name={person.name} photoUrl={person.photoUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-extrabold tracking-tight">{person.name}</h1>
              <RolePill role={person.role} />
            </div>
            <p className="mt-1 text-sm text-[#5c5c5c]">{person.email}</p>
            {person.notes ? <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#474747]">{person.notes}</p> : null}
          </div>
        </div>
        <details data-create="" className="mt-4">
          <summary className="cursor-pointer text-sm font-bold text-[#1c86cc]">{copy.actions.edit}</summary>
          <form inert={!editable} action={updatePersonAction} className="mt-3 grid gap-3 md:grid-cols-2">
            <input type="hidden" name="id" value={person.id} />
            <Field label={copy.people.name}>
              <Input name="name" required defaultValue={person.name} className="h-9" />
            </Field>
            <Field label={copy.people.email}>
              <Input name="email" type="email" required defaultValue={person.email} className="h-9" />
            </Field>
            <Field label={copy.people.role}>
              <SelectInput name="role" defaultValue={person.role}>
                <option value="consultant">{copy.roles.consultant}</option>
                <option value="trainer">{copy.roles.trainer}</option>
                <option value="both">{copy.roles.both}</option>
              </SelectInput>
            </Field>
            <Field label={copy.people.photo} hint={copy.people.photoHint}>
              <Input name="photo_url" type="url" defaultValue={person.photoUrl ?? ""} className="h-9" />
            </Field>
            <Field label={copy.people.notes} className="md:col-span-2">
              <Textarea name="notes" defaultValue={person.notes} />
            </Field>
            <div>
              <Button type="submit" className="rounded-full font-bold">{copy.people.saveProfile}</Button>
            </div>
          </form>
        </details>
      </section>

      <section className="rounded-2xl border border-[#e4e7ea] bg-white p-4 md:p-5">
        <h2 className="text-lg font-extrabold">{copy.development.title}</h2>
        <p className="mt-1 max-w-2xl text-sm text-[#5c5c5c]">{copy.development.intro}</p>
        {person.development.length === 0 ? (
          <p className="mt-3 text-sm text-[#5c5c5c]">{copy.development.empty}</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {person.development.map((item) => (
              <li
                key={item.id}
                className={
                  item.overdue
                    ? "rounded-xl border border-[#ffa60e] bg-[#fff4e0] p-3"
                    : "rounded-xl border border-[#e4e7ea] p-3"
                }
              >
                <form inert={!editable} action={saveDevAction} className="grid gap-3">
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="person_id" value={person.id} />
                  <div className="flex flex-wrap items-center gap-2">
                    {item.overdue ? (
                      <span className="rounded-full bg-[#ffa60e] px-2 py-0.5 text-xs font-extrabold text-white">
                        {copy.development.overdue}
                      </span>
                    ) : null}
                    <DevPill status={item.status} />
                  </div>
                  <div className="grid gap-3 md:grid-cols-4">
                    <Field label={copy.development.kind}>
                      <SelectInput name="kind" defaultValue={item.kind}>
                        <option value="course">{copy.devKind.course}</option>
                        <option value="skill">{copy.devKind.skill}</option>
                        <option value="exam">{copy.devKind.exam}</option>
                      </SelectInput>
                    </Field>
                    <Field label={copy.development.itemTitle} className="md:col-span-3">
                      <Input name="title" required defaultValue={item.title} className="h-9" />
                    </Field>
                    <Field label={copy.development.target}>
                      <Input name="target_date" type="date" required defaultValue={item.targetDate} className="h-9" />
                    </Field>
                    <Field label={copy.development.status}>
                      <SelectInput name="status" defaultValue={item.status}>
                        {(["not_started", "in_progress", "exam_booked", "passed", "failed"] as const).map((status) => (
                          <option key={status} value={status}>{copy.devStatus[status]}</option>
                        ))}
                      </SelectInput>
                    </Field>
                    <Field label={copy.development.notes} className="md:col-span-2">
                      <Input name="notes" defaultValue={item.notes} className="h-9" />
                    </Field>
                  </div>
                  <div>
                    <Button type="submit" size="sm" className="rounded-full font-bold">{copy.development.save}</Button>
                  </div>
                </form>
                <form inert={!editable} action={deleteDevAction} className="mt-2">
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="person_id" value={person.id} />
                  <Button type="submit" variant="ghost" size="sm" className="font-bold text-[#9d1248]">
                    {copy.development.remove}
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form inert={!editable} data-create="" action={saveDevAction} className="mt-4 grid gap-3 rounded-xl bg-[#f6f8fa] p-3 md:grid-cols-4">
          <input type="hidden" name="person_id" value={person.id} />
          <Field label={copy.development.kind}>
            <SelectInput name="kind" defaultValue="exam">
              <option value="course">{copy.devKind.course}</option>
              <option value="skill">{copy.devKind.skill}</option>
              <option value="exam">{copy.devKind.exam}</option>
            </SelectInput>
          </Field>
          <Field label={copy.development.itemTitle} className="md:col-span-3">
            <Input name="title" required className="h-9" />
          </Field>
          <Field label={copy.development.target}>
            <Input name="target_date" type="date" required className="h-9" />
          </Field>
          <Field label={copy.development.status}>
            <SelectInput name="status" defaultValue="not_started">
              {(["not_started", "in_progress", "exam_booked", "passed", "failed"] as const).map((status) => (
                <option key={status} value={status}>{copy.devStatus[status]}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label={copy.development.notes} className="md:col-span-2">
            <Input name="notes" className="h-9" />
          </Field>
          <div className="md:col-span-4">
            <Button type="submit" variant="outline" className="rounded-full bg-white font-bold">{copy.development.add}</Button>
          </div>
        </form>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#e4e7ea] bg-white p-4 md:p-5">
          <h2 className="text-lg font-extrabold">{copy.skills.held}</h2>
          {person.skills.length === 0 ? <p className="mt-2 text-sm text-[#5c5c5c]">{copy.people.none}</p> : null}
          <ul className="mt-3 grid gap-2">
            {person.skills.map((skill) => (
              <li key={skill.id} className="flex flex-wrap items-center gap-2">
                <form inert={!editable} action={setSkillAction} className="flex flex-1 flex-wrap items-center gap-2">
                  <input type="hidden" name="person_id" value={person.id} />
                  <input type="hidden" name="skill_id" value={skill.id} />
                  <span className="min-w-40 flex-1 text-sm font-bold">{skill.name}</span>
                  <SelectInput name="proficiency" defaultValue={skill.proficiency} className="w-40">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <option key={level} value={level}>{level} · {proficiencyLabel(level)}</option>
                    ))}
                  </SelectInput>
                  <Button type="submit" size="sm" variant="outline" className="rounded-full font-bold">{copy.actions.save}</Button>
                </form>
                <form inert={!editable} action={removeSkillAction}>
                  <input type="hidden" name="person_id" value={person.id} />
                  <input type="hidden" name="skill_id" value={skill.id} />
                  <Button type="submit" size="sm" variant="ghost" className="font-bold text-[#9d1248]">{copy.actions.remove}</Button>
                </form>
              </li>
            ))}
          </ul>
          {availableSkills.length > 0 ? (
            <form inert={!editable} data-create="" action={setSkillAction} className="mt-4 flex flex-wrap items-end gap-2">
              <input type="hidden" name="person_id" value={person.id} />
              <Field label={copy.skills.add} className="min-w-48 flex-1">
                <SelectInput name="skill_id" defaultValue={availableSkills[0].id}>
                  {availableSkills.map((skill) => (
                    <option key={skill.id} value={skill.id}>{skill.category} · {skill.name}</option>
                  ))}
                </SelectInput>
              </Field>
              <Field label={copy.skills.level}>
                <SelectInput name="proficiency" defaultValue={3} className="w-40">
                  {[1, 2, 3, 4, 5].map((level) => (
                    <option key={level} value={level}>{proficiencyLabel(level)}</option>
                  ))}
                </SelectInput>
              </Field>
              <Button type="submit" className="rounded-full font-bold">{copy.actions.add}</Button>
            </form>
          ) : null}
        </section>

        <section className="rounded-2xl border border-[#e4e7ea] bg-white p-4 md:p-5">
          <h2 className="text-lg font-extrabold">{copy.certs.title}</h2>
          {person.certifications.length === 0 ? <p className="mt-2 text-sm text-[#5c5c5c]">{copy.certs.empty}</p> : null}
          <ul className="mt-3 grid gap-3">
            {person.certifications.map((cert) => {
              const state = expiryState(cert.expiresOn, today);
              return (
                <li key={cert.id} className="rounded-xl border border-[#eef1f3] p-3">
                  <form inert={!editable} action={saveCertAction} className="grid gap-2 md:grid-cols-2">
                    <input type="hidden" name="id" value={cert.id} />
                    <input type="hidden" name="person_id" value={person.id} />
                    <Field label={copy.certs.code}>
                      <Input name="code" required defaultValue={cert.code} className="h-9" />
                    </Field>
                    <Field label={copy.certs.name}>
                      <Input name="name" required defaultValue={cert.name} className="h-9" />
                    </Field>
                    <Field label={copy.certs.earned}>
                      <Input name="earned_on" type="date" required defaultValue={cert.earnedOn} className="h-9" />
                    </Field>
                    <Field label={copy.certs.expires} hint={state === "expired" ? copy.certs.expired : state === "soon" ? copy.certs.soon : copy.certs.noExpiry}>
                      <Input name="expires_on" type="date" defaultValue={cert.expiresOn ?? ""} className="h-9" />
                    </Field>
                    <div>
                      <Button type="submit" size="sm" variant="outline" className="rounded-full font-bold">{copy.actions.save}</Button>
                    </div>
                  </form>
                  <form inert={!editable} action={deleteCertAction}>
                    <input type="hidden" name="id" value={cert.id} />
                    <input type="hidden" name="person_id" value={person.id} />
                    <Button type="submit" size="sm" variant="ghost" className="font-bold text-[#9d1248]">{copy.certs.remove}</Button>
                  </form>
                </li>
              );
            })}
          </ul>
          <form inert={!editable} data-create="" action={saveCertAction} className="mt-4 grid gap-2 rounded-xl bg-[#f6f8fa] p-3 md:grid-cols-2">
            <input type="hidden" name="person_id" value={person.id} />
            <Field label={copy.certs.code}>
              <Input name="code" required className="h-9" placeholder="AZ-104" />
            </Field>
            <Field label={copy.certs.name}>
              <Input name="name" required className="h-9" />
            </Field>
            <Field label={copy.certs.earned}>
              <Input name="earned_on" type="date" required className="h-9" />
            </Field>
            <Field label={copy.certs.expires} hint={copy.certs.noExpiry}>
              <Input name="expires_on" type="date" className="h-9" />
            </Field>
            <div className="md:col-span-2">
              <Button type="submit" variant="outline" className="rounded-full bg-white font-bold">{copy.certs.add}</Button>
            </div>
          </form>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#e4e7ea] bg-white p-4 md:p-5">
          <h2 className="text-lg font-extrabold">{copy.courses.qualifiedTitle}</h2>
          <p className="mt-1 text-sm text-[#5c5c5c]">{copy.courses.qualifiedHint}</p>
          <form inert={!editable} action={saveQualifiedAction} className="mt-3 grid gap-2 sm:grid-cols-2">
            <input type="hidden" name="person_id" value={person.id} />
            {courses.map((course) => (
              <label key={course.id} className="flex items-start gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  name="course_id"
                  value={course.id}
                  defaultChecked={person.qualifiedCourseIds.includes(course.id)}
                  className="mt-0.5 size-4 accent-[#1c86cc]"
                />
                <span>
                  <span className="font-extrabold">{course.code}</span>
                  <span className="block text-xs font-medium text-[#5c5c5c]">{course.title}</span>
                </span>
              </label>
            ))}
            <div className="sm:col-span-2">
              <Button type="submit" className="rounded-full font-bold">{copy.courses.saveQualified}</Button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-[#e4e7ea] bg-white p-4 md:p-5">
          <h2 className="text-lg font-extrabold">{copy.leave.title}</h2>
          <p className="mt-1 text-sm text-[#5c5c5c]">{copy.leave.intro}</p>
          {person.unavailable.length === 0 ? <p className="mt-2 text-sm text-[#5c5c5c]">{copy.leave.empty}</p> : null}
          <ul className="mt-3 grid gap-2">
            {person.unavailable.map((leave) => (
              <li key={leave.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#f6f8fa] px-3 py-2">
                <span className="text-sm">
                  <span className="font-extrabold">{leave.reason}</span>
                  <span className="block text-[#5c5c5c]">{formatRange(leave.start, leave.end)}</span>
                </span>
                <form inert={!editable} action={deleteLeaveAction}>
                  <input type="hidden" name="id" value={leave.id} />
                  <input type="hidden" name="person_id" value={person.id} />
                  <Button type="submit" size="sm" variant="ghost" className="font-bold text-[#9d1248]">{copy.leave.remove}</Button>
                </form>
              </li>
            ))}
          </ul>
          <form inert={!editable} data-create="" action={addLeaveAction} className="mt-4 grid gap-2 md:grid-cols-3">
            <input type="hidden" name="person_id" value={person.id} />
            <Field label={copy.leave.from}>
              <Input name="start_date" type="date" required className="h-9" />
            </Field>
            <Field label={copy.leave.to}>
              <Input name="end_date" type="date" required className="h-9" />
            </Field>
            <Field label={copy.leave.reason}>
              <Input name="reason" required className="h-9" />
            </Field>
            <div className="md:col-span-3">
              <Button type="submit" variant="outline" className="rounded-full bg-white font-bold">{copy.leave.add}</Button>
            </div>
          </form>
        </section>
      </div>

      <details data-create="" className="rounded-2xl border border-[#f3c1d0] bg-white px-4 py-3">
        <summary className="cursor-pointer text-sm font-bold text-[#9d1248]">{copy.people.remove}</summary>
        <p className="mt-2 text-sm text-[#5c5c5c]">{copy.people.removeHelp}</p>
        <form inert={!editable} action={deletePersonAction} className="mt-3">
          <input type="hidden" name="id" value={person.id} />
          <Button type="submit" variant="destructive" className="rounded-full font-bold">{copy.people.confirmRemove}</Button>
        </form>
      </details>
    </div>
  );
}
