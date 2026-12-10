import Link from "next/link";
import { AddPersonDialog } from "@/components/add-person-dialog";
import { ReadOnlyNote } from "@/components/read-only-note";
import { Avatar } from "@/components/avatar";
import { FormNotice } from "@/components/notice";
import { PageHeader } from "@/components/page-header";
import { RolePill } from "@/components/status-pill";
import { canEdit } from "@/lib/access";
import { requireView } from "@/lib/auth";
import { listPeople } from "@/lib/db/queries";
import { one, proficiencyLabel } from "@/lib/format";
import { copy } from "@/lib/i18n";

export const metadata = { title: "People" };

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireView("people");
  const editable = canEdit(actor, "people");
  const params = await searchParams;
  const people = listPeople();
  return (
    <>
      {editable ? null : <ReadOnlyNote />}
      <PageHeader
        eyebrow={copy.people.eyebrow}
        title={copy.people.title}
        intro={copy.people.intro}
        action={editable ? <AddPersonDialog /> : undefined}
      />
      <FormNotice code={one(params.error)} />
      {people.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#e4e7ea] bg-white px-4 py-10 text-center text-sm text-[#5c5c5c]">
          {copy.people.empty}
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {people.map((person) => (
            <li key={person.id}>
              <Link
                href={`/people/${person.id}`}
                className="flex h-full gap-3 rounded-2xl border border-[#e4e7ea] bg-white p-4 hover:border-[#33b1ff]"
              >
                <Avatar name={person.name} photoUrl={person.photoUrl} />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-[#262626]">{person.name}</span>
                    <RolePill role={person.role} />
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-[#5c5c5c]">{person.email}</span>
                  <span className="mt-2 flex flex-wrap gap-1">
                    {person.skills.slice(0, 4).map((skill) => (
                      <span key={skill.name} className="rounded-full bg-[#f6f8fa] px-2 py-0.5 text-xs font-bold text-[#474747]">
                        {skill.name} · {proficiencyLabel(skill.proficiency)}
                      </span>
                    ))}
                    {person.skills.length > 4 ? (
                      <span className="rounded-full bg-[#f6f8fa] px-2 py-0.5 text-xs font-bold text-[#7a7a7a]">
                        +{person.skills.length - 4}
                      </span>
                    ) : null}
                  </span>
                  {person.qualifiedCodes.length > 0 ? (
                    <span className="mt-2 block text-xs font-semibold text-[#3f4a12]">
                      {copy.people.qualified}: {person.qualifiedCodes.join(", ")}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
