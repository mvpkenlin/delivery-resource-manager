import Link from "next/link";
import {
  deleteCourseAction,
  deleteSkillCatalogAction,
  saveCourseAction,
  saveSkillCatalogAction,
} from "@/lib/actions";
import { ReadOnlyNote } from "@/components/read-only-note";
import { canEdit } from "@/lib/access";
import { requireView } from "@/lib/auth";
import { listCourses, listSkills } from "@/lib/db/queries";
import { copy } from "@/lib/i18n";
import { one } from "@/lib/format";
import { FormNotice } from "@/components/notice";
import { PageHeader } from "@/components/page-header";
import { Field } from "@/components/field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export const metadata = { title: "Catalog" };

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireView("catalog");
  const editable = canEdit(actor, "catalog");
  const params = await searchParams;
  const tab = one(params.tab) === "skills" ? "skills" : "courses";
  const editId = Number(one(params.edit) ?? 0);
  const skills = listSkills();
  const courses = listCourses();
  const editing = courses.find((course) => course.id === editId);
  const categories = [...new Set(skills.map((skill) => skill.category))];

  return (
    <>
      <PageHeader eyebrow={copy.catalog.eyebrow} title={copy.catalog.title} intro={copy.catalog.intro} />
      {editable ? null : <ReadOnlyNote />}
      <FormNotice code={one(params.error)} />
      <div className="mb-4 flex gap-2">
        <Link
          href="/catalog"
          className={cn(
            buttonVariants({ variant: tab === "courses" ? "default" : "outline" }),
            "rounded-full font-bold",
            tab !== "courses" && "bg-white",
          )}
        >
          {copy.catalog.coursesTab}
        </Link>
        <Link
          href="/catalog?tab=skills"
          className={cn(
            buttonVariants({ variant: tab === "skills" ? "default" : "outline" }),
            "rounded-full font-bold",
            tab !== "skills" && "bg-white",
          )}
        >
          {copy.catalog.skillsTab}
        </Link>
      </div>

      {tab === "courses" ? (
        <div className="grid gap-4">
          {courses.length === 0 ? <p className="text-sm text-[#5c5c5c]">{copy.courses.empty}</p> : null}
          <ul className="grid gap-3">
            {courses.map((course) => {
              const required = skills.filter((skill) => course.skillIds.includes(skill.id));
              return (
                <li key={course.id} className="rounded-2xl border border-[#e4e7ea] bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold tracking-wide text-[#1c86cc] uppercase">{course.vendor}</p>
                      <h2 className="text-lg font-extrabold">
                        {course.code}
                        <span className="font-bold text-[#474747]"> · {course.title}</span>
                      </h2>
                      <p className="text-sm text-[#5c5c5c]">{copy.courses.duration(course.durationDays)}</p>
                    </div>
                    {editable ? (
                      <Link href={`/catalog?edit=${course.id}`} className="text-sm font-bold text-[#1c86cc] hover:underline">
                        {copy.actions.edit}
                      </Link>
                    ) : null}
                  </div>
                  {course.description ? <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#474747]">{course.description}</p> : null}
                  <div className="mt-3 flex flex-wrap gap-1">
                    {required.map((skill) => (
                      <span key={skill.id} className="rounded-full bg-[#e8f6ff] px-2 py-0.5 text-xs font-bold text-[#1c86cc]">
                        {skill.name}
                      </span>
                    ))}
                    {course.certCodes.map((code) => (
                      <span key={code} className="rounded-full bg-[#fff4e0] px-2 py-0.5 text-xs font-bold text-[#8a5a00]">
                        {code}
                      </span>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>

          {editable ? (
          <form action={saveCourseAction} className="grid gap-3 rounded-2xl border border-[#e4e7ea] bg-white p-4">
            <h2 className="text-lg font-extrabold">{editing ? copy.actions.edit : copy.courses.add}</h2>
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <div className="grid gap-3 md:grid-cols-2">
              <Field label={copy.courses.code}>
                <Input name="code" required defaultValue={editing?.code ?? ""} className="h-9" />
              </Field>
              <Field label={copy.courses.vendor}>
                <Input name="vendor" required defaultValue={editing?.vendor ?? "Microsoft"} className="h-9" />
              </Field>
              <Field label={copy.courses.name} className="md:col-span-2">
                <Input name="title" required defaultValue={editing?.title ?? ""} className="h-9" />
              </Field>
              <Field label={copy.courses.days}>
                <Input name="duration_days" type="number" min="0.5" step="0.5" required defaultValue={editing?.durationDays ?? 1} className="h-9" />
              </Field>
              <Field label={copy.courses.requiredCerts} hint={copy.courses.requiredCertsHint}>
                <Input name="cert_codes" defaultValue={editing?.certCodes.join(", ") ?? ""} className="h-9" />
              </Field>
              <Field label={copy.courses.description} className="md:col-span-2">
                <Textarea name="description" defaultValue={editing?.description ?? ""} />
              </Field>
            </div>
            <fieldset>
              <legend className="text-sm font-bold">{copy.courses.requiredSkills}</legend>
              <div className="mt-2 grid gap-1 sm:grid-cols-2">
                {skills.map((skill) => (
                  <label key={skill.id} className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      name="skill_id"
                      value={skill.id}
                      defaultChecked={editing?.skillIds.includes(skill.id) ?? false}
                      className="size-4 accent-[#1c86cc]"
                    />
                    {skill.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" className="rounded-full font-bold">{copy.actions.save}</Button>
              {editing ? (
                <Link href="/catalog" className={cn(buttonVariants({ variant: "outline" }), "rounded-full bg-white font-bold")}>
                  {copy.actions.cancel}
                </Link>
              ) : null}
            </div>
          </form>
          ) : null}
          {editing && editable ? (
            <form action={deleteCourseAction}>
              <input type="hidden" name="id" value={editing.id} />
              <Button type="submit" variant="destructive" className="rounded-full font-bold">{copy.courses.remove}</Button>
            </form>
          ) : null}
        </div>
      ) : (
        <div className={cn("grid gap-4", !editable && "[&_button]:hidden")}>
          {skills.length === 0 ? <p className="text-sm text-[#5c5c5c]">{copy.skills.empty}</p> : null}
          <ul className="grid gap-2">
            {categories.map((category) => (
              <li key={category} className="rounded-2xl border border-[#e4e7ea] bg-white p-4">
                <h2 className="text-xs font-extrabold tracking-wide text-[#7a7a7a] uppercase">{category}</h2>
                <ul className="mt-2 grid gap-2">
                  {skills
                    .filter((skill) => skill.category === category)
                    .map((skill) => (
                      <li key={skill.id} className="flex flex-wrap items-end gap-2 border-t border-[#eef1f3] pt-2 first:border-t-0 first:pt-0">
                        <form inert={!editable} action={saveSkillCatalogAction} className="grid flex-1 gap-2 sm:grid-cols-[1fr_12rem_auto]">
                          <input type="hidden" name="id" value={skill.id} />
                          <Field label={copy.skills.name}>
                            <Input name="name" required defaultValue={skill.name} className="h-9" />
                          </Field>
                          <Field label={copy.skills.category}>
                            <Input name="category" required defaultValue={skill.category} className="h-9" />
                          </Field>
                          <div className="flex items-end">
                            <Button type="submit" size="sm" variant="outline" className="rounded-full font-bold">{copy.actions.save}</Button>
                          </div>
                        </form>
                        <form inert={!editable} action={deleteSkillCatalogAction}>
                          <input type="hidden" name="id" value={skill.id} />
                          <Button type="submit" size="sm" variant="ghost" className="font-bold text-[#9d1248]">{copy.actions.remove}</Button>
                        </form>
                        <p className="w-full text-xs font-semibold text-[#7a7a7a]">{copy.skills.inUse(skill.people)}</p>
                      </li>
                    ))}
                </ul>
              </li>
            ))}
          </ul>
          {editable ? (
          <form action={saveSkillCatalogAction} className="grid gap-3 rounded-2xl border border-[#e4e7ea] bg-white p-4 sm:grid-cols-[1fr_12rem_auto]">
            <h2 className="text-lg font-extrabold sm:col-span-3">{copy.skills.add}</h2>
            <Field label={copy.skills.name}>
              <Input name="name" required className="h-9" />
            </Field>
            <Field label={copy.skills.category}>
              <Input name="category" required defaultValue="Azure" className="h-9" />
            </Field>
            <div className="flex items-end">
              <Button type="submit" className="rounded-full font-bold">{copy.actions.add}</Button>
            </div>
          </form>
          ) : null}
        </div>
      )}
    </>
  );
}
