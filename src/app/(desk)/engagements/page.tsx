import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { KindPill, StatusPill } from "@/components/status-pill";
import { buttonVariants } from "@/components/ui/button";
import { canEdit, canView, firstAllowedPath } from "@/lib/access";
import { requireActor } from "@/lib/auth";
import { redirect } from "next/navigation";
import { listEngagements } from "@/lib/db/queries";
import { formatRange, one } from "@/lib/format";
import { copy } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { EngagementKind, EngagementStatus } from "@/lib/scheduling";

export const metadata = { title: "Projects and classes" };

const KINDS: (EngagementKind | "all")[] = ["all", "project", "training"];
const STATUSES: (EngagementStatus | "all")[] = ["all", "planned", "confirmed", "in_progress", "completed", "cancelled"];

export default async function EngagementsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireActor();
  const seeProjects = canView(actor, "projects");
  const seeTraining = canView(actor, "training");
  if (!seeProjects && !seeTraining) redirect(firstAllowedPath(actor));
  const canAdd = canEdit(actor, "projects") || canEdit(actor, "training");
  const params = await searchParams;
  const kindParam = one(params.kind);
  const statusParam = one(params.status);
  const kind = kindParam === "project" || kindParam === "training" ? kindParam : "all";
  const status = STATUSES.includes(statusParam as EngagementStatus) ? (statusParam as EngagementStatus) : "all";
  const rows = listEngagements().filter((row) => {
    if (row.kind === "project" && !seeProjects) return false;
    if (row.kind === "training" && !seeTraining) return false;
    if (kind !== "all" && row.kind !== kind) return false;
    if (status !== "all" && row.status !== status) return false;
    return true;
  });

  return (
    <>
      <PageHeader
        eyebrow={copy.engagements.eyebrow}
        title={copy.engagements.title}
        intro={copy.engagements.intro}
        action={
          canAdd ? (
            <Link href="/engagements/new" className={cn(buttonVariants(), "rounded-full px-4 font-bold")}>
              {copy.engagements.add}
            </Link>
          ) : undefined
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {KINDS.filter((value) => value === "all" || (value === "project" ? seeProjects : seeTraining)).map((value) => {
          const active = kind === value;
          const href = new URLSearchParams();
          if (value !== "all") href.set("kind", value);
          if (status !== "all") href.set("status", status);
          const query = href.toString();
          return (
            <Link
              key={value}
              href={query ? `/engagements?${query}` : "/engagements"}
              className={cn(
                buttonVariants({ variant: active ? "default" : "outline" }),
                "rounded-full font-bold",
                !active && "bg-white",
              )}
            >
              {value === "all" ? copy.engagements.filterAll : copy.engagementKind[value]}
            </Link>
          );
        })}
        {STATUSES.filter((value) => value !== "all").map((value) => {
          const active = status === value;
          const href = new URLSearchParams();
          if (kind !== "all") href.set("kind", kind);
          if (!active) href.set("status", value);
          const query = href.toString();
          return (
            <Link
              key={value}
              href={query ? `/engagements?${query}` : "/engagements"}
              className={cn(
                buttonVariants({ variant: active ? "default" : "outline" }),
                "rounded-full font-bold",
                !active && "bg-white",
              )}
            >
              {copy.engagementStatus[value]}
            </Link>
          );
        })}
      </div>
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#e4e7ea] bg-white px-4 py-10 text-center text-sm text-[#5c5c5c]">
          {copy.engagements.empty}
        </p>
      ) : (
        <ul className="grid gap-3">
          {rows.map((row) => (
            <li key={row.id}>
              <Link href={`/engagements/${row.id}`} className="block rounded-2xl border border-[#e4e7ea] bg-white p-4 hover:border-[#33b1ff]">
                <span className="flex flex-wrap items-center gap-2">
                  <KindPill kind={row.kind} />
                  <StatusPill status={row.status} />
                  {row.courseCode ? (
                    <span className="rounded-full bg-[#f3f6dc] px-2 py-0.5 text-xs font-extrabold text-[#3f4a12]">{row.courseCode}</span>
                  ) : null}
                  {row.warnings > 0 ? (
                    <span className="rounded-full bg-[#fff0f6] px-2 py-0.5 text-xs font-extrabold text-[#9d1248]">
                      {row.warnings} {copy.dashboard.warnings.toLowerCase()}
                    </span>
                  ) : null}
                </span>
                <span className="mt-2 block text-lg font-extrabold">{row.title}</span>
                <span className="mt-1 block text-sm text-[#5c5c5c]">
                  {row.client}
                  {" · "}
                  {formatRange(row.start, row.end)}
                  {" · "}
                  {copy.delivery[row.delivery]}
                  {row.location ? ` · ${row.location}` : ""}
                  {" · "}
                  {row.people} {copy.nav.people.toLowerCase()}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
