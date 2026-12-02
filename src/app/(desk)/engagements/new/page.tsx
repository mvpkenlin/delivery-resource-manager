import Link from "next/link";
import { EngagementForm } from "@/components/engagement-form";
import { FormNotice } from "@/components/notice";
import { PageHeader } from "@/components/page-header";
import { listCourses, listSkills } from "@/lib/db/queries";
import { one } from "@/lib/format";
import { copy } from "@/lib/i18n";

export const metadata = { title: "New engagement" };

export default async function NewEngagementPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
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
      <EngagementForm courses={listCourses()} skills={listSkills()} />
    </>
  );
}
