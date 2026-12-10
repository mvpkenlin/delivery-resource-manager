import Link from "next/link";
import { redirect } from "next/navigation";
import { EngagementForm } from "@/components/engagement-form";
import { FormNotice } from "@/components/notice";
import { PageHeader } from "@/components/page-header";
import { canEdit, firstAllowedPath } from "@/lib/access";
import { requireActor } from "@/lib/auth";
import { listCourses, listSkills } from "@/lib/db/queries";
import { one } from "@/lib/format";
import { copy } from "@/lib/i18n";
import type { EngagementKind } from "@/lib/scheduling";

export const metadata = { title: "New engagement" };

export default async function NewEngagementPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireActor();
  const kinds: EngagementKind[] = [];
  if (canEdit(actor, "projects")) kinds.push("project");
  if (canEdit(actor, "training")) kinds.push("training");
  if (kinds.length === 0) redirect(firstAllowedPath(actor));
  const params = await searchParams;
  return (
    <>
      <p>
        <Link href="/engagements" className="text-sm font-bold text-[#1c86cc] hover:underline">
          ← {copy.engagements.title}
        </Link>
      </p>
      <PageHeader eyebrow={copy.engagements.eyebrow} title={copy.engagements.add} />
      <FormNotice code={one(params.error)} />
      <EngagementForm courses={listCourses()} skills={listSkills()} kinds={kinds} />
    </>
  );
}
