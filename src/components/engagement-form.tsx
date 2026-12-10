import { saveEngagementAction } from "@/lib/actions";
import type { Course, Skill } from "@/lib/db/queries";
import { copy } from "@/lib/i18n";
import type { DeliveryMode, EngagementKind, EngagementStatus } from "@/lib/scheduling";
import { Field, SelectInput } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export type EngagementDefaults = {
  id?: number;
  kind: EngagementKind;
  title: string;
  client: string;
  start: string;
  end: string;
  delivery: DeliveryMode;
  location: string;
  status: EngagementStatus;
  courseId: number | null;
  notes: string;
  skillIds: number[];
};

const empty: EngagementDefaults = {
  kind: "project",
  title: "",
  client: "",
  start: "",
  end: "",
  delivery: "hybrid",
  location: "",
  status: "planned",
  courseId: null,
  notes: "",
  skillIds: [],
};

/** One form for a new engagement and for editing an existing one. */
export function EngagementForm({
  courses,
  skills,
  value,
  kinds,
}: {
  courses: Course[];
  skills: Skill[];
  value?: EngagementDefaults;
  /** Kinds this person is allowed to save. Defaults to both. */
  kinds?: EngagementKind[];
}) {
  const allowed: EngagementKind[] = kinds && kinds.length > 0 ? [...kinds] : ["project", "training"];
  const engagement = value ?? { ...empty, kind: allowed[0] };
  const categories = [...new Set(skills.map((skill) => skill.category))];
  return (
    <form action={saveEngagementAction} className="grid gap-4 rounded-2xl border border-[#e4e7ea] bg-white p-4 md:p-5">
      {engagement.id ? <input type="hidden" name="id" value={engagement.id} /> : null}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={copy.engagements.kind}>
          {allowed.length === 1 ? (
            <>
              <input type="hidden" name="kind" value={allowed[0]} />
              <p className="flex h-9 items-center text-sm font-semibold">{copy.engagementKind[allowed[0]]}</p>
            </>
          ) : (
            <SelectInput name="kind" defaultValue={allowed.includes(engagement.kind) ? engagement.kind : allowed[0]}>
              {allowed.map((kind) => (
                <option key={kind} value={kind}>
                  {copy.engagementKind[kind]}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        <Field label={copy.engagements.status}>
          <SelectInput name="status" defaultValue={engagement.status}>
            {(["planned", "confirmed", "in_progress", "completed", "cancelled"] as const).map((status) => (
              <option key={status} value={status}>
                {copy.engagementStatus[status]}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label={copy.engagements.name} className="md:col-span-2">
          <Input name="title" required defaultValue={engagement.title} className="h-9" placeholder="AI Quick Wins Sprint" />
        </Field>
        <Field label={copy.engagements.client}>
          <Input name="client" required defaultValue={engagement.client} className="h-9" />
        </Field>
        <Field label={copy.engagements.course} hint={copy.engagements.courseHint}>
          <SelectInput name="course_id" defaultValue={engagement.courseId ?? ""}>
            <option value="">{copy.engagements.courseNone}</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.code} — {course.title}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label={copy.leave.from}>
          <Input name="start_date" type="date" required defaultValue={engagement.start} className="h-9" />
        </Field>
        <Field label={copy.leave.to}>
          <Input name="end_date" type="date" required defaultValue={engagement.end} className="h-9" />
        </Field>
        <Field label={copy.engagements.deliveryMode}>
          <SelectInput name="delivery" defaultValue={engagement.delivery}>
            <option value="onsite">{copy.delivery.onsite}</option>
            <option value="online">{copy.delivery.online}</option>
            <option value="hybrid">{copy.delivery.hybrid}</option>
          </SelectInput>
        </Field>
        <Field label={copy.engagements.where} hint={copy.engagements.whereHint}>
          <Input name="location" defaultValue={engagement.location} className="h-9" />
        </Field>
      </div>
      <Field label={copy.engagements.notes}>
        <Textarea name="notes" defaultValue={engagement.notes} />
      </Field>
      <fieldset>
        <legend className="text-sm font-bold">{copy.engagements.skills}</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {categories.map((category) => (
            <div key={category}>
              <p className="text-xs font-extrabold tracking-wide text-[#7a7a7a] uppercase">{category}</p>
              <div className="mt-1 grid gap-1">
                {skills
                  .filter((skill) => skill.category === category)
                  .map((skill) => (
                    <label key={skill.id} className="flex items-center gap-2 text-sm font-medium">
                      <input
                        type="checkbox"
                        name="skill_id"
                        value={skill.id}
                        defaultChecked={engagement.skillIds.includes(skill.id)}
                        className="size-4 accent-[#1c86cc]"
                      />
                      {skill.name}
                    </label>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </fieldset>
      <div>
        <Button type="submit" className="rounded-full px-4 font-bold">
          {copy.engagements.save}
        </Button>
      </div>
      </form>
  );
}
