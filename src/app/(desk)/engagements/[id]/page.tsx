import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { EngagementForm } from "@/components/engagement-form";
import { Field, SelectInput } from "@/components/field";
import { FormNotice } from "@/components/notice";
import { KindPill, StatusPill } from "@/components/status-pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { assignPersonAction, deleteAssignmentAction, deleteEngagementAction } from "@/lib/actions";
import { canEdit } from "@/lib/access";
import { requireEngagementView } from "@/lib/auth";
import { getEngagement, listCourses, listPeople, listSkills, previewAssignment } from "@/lib/db/queries";
import { describeConflict, formatRange, one } from "@/lib/format";
import { copy } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const engagement = getEngagement(Number((await params).id));
  return { title: engagement?.title ?? copy.missing.title };
}

export default async function EngagementPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const engagement = getEngagement(Number(id));
  if (!engagement) notFound();
  const actor = await requireEngagementView(engagement.kind);
  const canEditDetails = canEdit(actor, engagement.kind === "training" ? "training" : "projects");
  const canAssign = canEdit(actor, "schedule");
  const people = listPeople();
  const courses = listCourses();
  const skills = listSkills();
  const course = courses.find((item) => item.id === engagement.courseId);
  const required = skills.filter((skill) => engagement.skillIds.includes(skill.id));

  const draft = one(query.draft) === "1";
  const draftPerson = Number(one(query.personId) ?? 0);
  const draftStart = one(query.start) ?? engagement.start;
  const draftEnd = one(query.end) ?? engagement.end;
  const draftRole = one(query.role) ?? "";
  const draftAssignment = Number(one(query.assignmentId) ?? 0) || undefined;
  const draftWarnings =
    draft && draftPerson
      ? previewAssignment({
          personId: draftPerson,
          engagementId: engagement.id,
          start: draftStart,
          end: draftEnd,
          ignoreAssignmentId: draftAssignment,
        }) ?? []
      : [];

  return (
    <div className="grid gap-4">
      <p>
        <Link href="/engagements" className="text-sm font-bold text-[#1c86cc] hover:underline">
          ← {copy.engagements.title}
        </Link>
      </p>
      <FormNotice code={one(query.error)} />
      <section className="rounded-2xl border border-[#e4e7ea] bg-white p-4 md:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <KindPill kind={engagement.kind} />
          <StatusPill status={engagement.status} />
          {course ? (
            <span className="rounded-full bg-[#f3f6dc] px-2 py-0.5 text-xs font-extrabold text-[#3f4a12]">{course.code}</span>
          ) : null}
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{engagement.title}</h1>
        <p className="mt-1 text-sm text-[#5c5c5c]">
          {engagement.client}
          {" · "}
          {formatRange(engagement.start, engagement.end)}
          {" · "}
          {copy.delivery[engagement.delivery]}
          {engagement.location ? ` · ${engagement.location}` : ""}
        </p>
        {engagement.notes ? <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#474747]">{engagement.notes}</p> : null}
        {required.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1">
            {required.map((skill) => (
              <span key={skill.id} className="rounded-full bg-[#e8f6ff] px-2 py-0.5 text-xs font-bold text-[#1c86cc]">
                {skill.name}
              </span>
            ))}
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-[#e4e7ea] bg-white p-4 md:p-5">
        <h2 className="text-lg font-extrabold">{copy.engagements.assignments}</h2>
        <p className="mt-1 text-sm text-[#5c5c5c]">{copy.engagements.assignmentIntro}</p>
        {engagement.assignments.length === 0 ? (
          <p className="mt-3 text-sm text-[#5c5c5c]">{copy.engagements.noAssignments}</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {engagement.assignments.map((assignment) => (
              <li key={assignment.id} className="rounded-xl border border-[#eef1f3] p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link href={`/people/${assignment.personId}`} className="font-extrabold hover:text-[#1c86cc]">
                      {assignment.personName}
                    </Link>
                    <p className="text-sm text-[#5c5c5c]">
                      {formatRange(assignment.start, assignment.end)}
                      {assignment.roleLabel ? ` · ${assignment.roleLabel}` : ""}
                    </p>
                  </div>
                  {canAssign ? (
                  <form action={deleteAssignmentAction}>
                    <input type="hidden" name="id" value={assignment.id} />
                    <input type="hidden" name="engagement_id" value={engagement.id} />
                    <Button type="submit" size="sm" variant="ghost" className="font-bold text-[#9d1248]">
                      {copy.engagements.removeAssignment}
                    </Button>
                  </form>
                  ) : null}
                </div>
                {assignment.warnings.length > 0 ? (
                  <ul className="mt-2 grid gap-1">
                    {assignment.warnings.map((warning, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm font-semibold text-[#9d1248]">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                        {describeConflict(warning)}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        )}

        {canAssign ? (
        <form action={assignPersonAction} className="mt-4 grid gap-3 rounded-xl bg-[#f6f8fa] p-3 md:grid-cols-4">
          <input type="hidden" name="engagement_id" value={engagement.id} />
          {draftAssignment ? <input type="hidden" name="assignment_id" value={draftAssignment} /> : null}
          <Field label={copy.engagements.person}>
            <SelectInput name="person_id" required defaultValue={draftPerson || ""}>
              <option value="">{copy.engagements.person}</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>{person.name}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label={copy.leave.from}>
            <Input name="start_date" type="date" required defaultValue={draft ? draftStart : engagement.start} className="h-9" />
          </Field>
          <Field label={copy.leave.to}>
            <Input name="end_date" type="date" required defaultValue={draft ? draftEnd : engagement.end} className="h-9" />
          </Field>
          <Field label={copy.engagements.roleOn} hint={copy.engagements.roleHint}>
            <Input name="role_label" defaultValue={draft ? draftRole : engagement.kind === "training" ? "Instructor" : "Lead"} className="h-9" />
          </Field>
          <div className="md:col-span-4">
            <Button type="submit" className="rounded-full font-bold">{copy.actions.assign}</Button>
          </div>
        </form>
        ) : null}

        {canAssign && draftWarnings.length > 0 ? (
          <form action={assignPersonAction} className="mt-3 rounded-xl border border-[#f71e76]/40 bg-[#fff0f6] p-3">
            <input type="hidden" name="engagement_id" value={engagement.id} />
            <input type="hidden" name="person_id" value={draftPerson} />
            <input type="hidden" name="start_date" value={draftStart} />
            <input type="hidden" name="end_date" value={draftEnd} />
            <input type="hidden" name="role_label" value={draftRole} />
            <input type="hidden" name="acknowledge" value="yes" />
            {draftAssignment ? <input type="hidden" name="assignment_id" value={draftAssignment} /> : null}
            <p className="font-extrabold text-[#9d1248]">{copy.conflicts.title}</p>
            <ul className="mt-2 grid gap-1">
              {draftWarnings.map((warning, index) => (
                <li key={index} className="text-sm font-semibold text-[#9d1248]">{describeConflict(warning)}</li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-[#5c5c5c]">{copy.conflicts.acknowledge}</p>
            <Button type="submit" className="mt-3 rounded-full bg-[#c2185b] font-bold hover:bg-[#9d1248]">
              {copy.actions.assignAnyway}
            </Button>
          </form>
        ) : null}
      </section>

      {canEditDetails ? (
      <details className="rounded-2xl border border-[#e4e7ea] bg-white p-4">
        <summary className="cursor-pointer text-sm font-extrabold">{copy.engagements.edit}</summary>
        <div className="mt-4">
          <EngagementForm
            courses={courses}
            skills={skills}
            kinds={(["project", "training"] as const).filter((kind) =>
              canEdit(actor, kind === "project" ? "projects" : "training"),
            )}
            value={{
              id: engagement.id,
              kind: engagement.kind,
              title: engagement.title,
              client: engagement.client,
              start: engagement.start,
              end: engagement.end,
              delivery: engagement.delivery,
              location: engagement.location,
              status: engagement.status,
              courseId: engagement.courseId,
              notes: engagement.notes,
              skillIds: engagement.skillIds,
            }}
          />
        </div>
      </details>
      ) : null}

      {canEditDetails ? (
      <details className="rounded-2xl border border-[#f3c1d0] bg-white px-4 py-3">
        <summary className="cursor-pointer text-sm font-bold text-[#9d1248]">{copy.engagements.remove}</summary>
        <p className="mt-2 text-sm text-[#5c5c5c]">{copy.engagements.removeHelp}</p>
        <form action={deleteEngagementAction} className="mt-3">
          <input type="hidden" name="id" value={engagement.id} />
          <Button type="submit" variant="destructive" className="rounded-full font-bold">{copy.engagements.confirmRemove}</Button>
        </form>
      </details>
      ) : null}
    </div>
  );
}
