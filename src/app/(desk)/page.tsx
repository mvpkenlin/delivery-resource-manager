import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { KindPill } from "@/components/status-pill";
import { canView } from "@/lib/access";
import { requireView } from "@/lib/auth";
import { getDashboard } from "@/lib/db/queries";
import { copy } from "@/lib/i18n";
import { describeConflict, devStatusLabel, formatLongDate, formatRange, roleLabel } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const actor = await requireView("dashboard");
  const seeSchedule = canView(actor, "schedule");
  const desk = getDashboard();
  const month = new Intl.DateTimeFormat("en-HK", { month: "long", year: "numeric" }).format(
    new Date(Number(desk.today.slice(0, 4)), Number(desk.today.slice(5, 7)) - 1, 1),
  );

  const stats = [
    {
      label: copy.dashboard.bookedThisWeek,
      value: desk.bookedThisWeek,
      hint: copy.dashboard.bookedHint,
      hot: false,
    },
    {
      label: copy.dashboard.warnings,
      value: desk.warningCount,
      hint: copy.dashboard.warningsHint,
      hot: desk.warningCount > 0,
    },
    {
      label: copy.dashboard.overdue,
      value: desk.overdueItems.length,
      hint: copy.dashboard.overdueHint,
      hot: desk.overdueItems.length > 0,
    },
    {
      label: copy.dashboard.certs,
      value: desk.certs.length,
      hint: copy.dashboard.certsHint,
      hot: desk.certs.some((cert) => cert.state === "expired"),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={copy.dashboard.eyebrow}
        title={formatLongDate(desk.today)}
        intro={copy.dashboard.intro}
        action={
          seeSchedule ? (
            <Link href="/schedule" className={buttonVariants({ variant: "outline", className: "rounded-full bg-white font-bold" })}>
              {copy.dashboard.viewSchedule}
            </Link>
          ) : undefined
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article key={stat.label} className="rounded-2xl border border-[#e4e7ea] bg-white px-4 py-4">
            <p className="text-xs font-extrabold tracking-wide text-[#7a7a7a] uppercase">{stat.label}</p>
            <p className={`mt-2 text-4xl font-extrabold tracking-tight ${stat.hot ? "text-[#c2185b]" : "text-[#262626]"}`}>
              {stat.value}
            </p>
            <p className="mt-1 text-sm text-[#5c5c5c]">{stat.hint}</p>
          </article>
        ))}
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <article className="rounded-2xl border border-[#e4e7ea] bg-white">
          <header className="border-b border-[#eef1f3] px-4 py-3">
            <h2 className="text-lg font-extrabold">{copy.dashboard.upcoming}</h2>
          </header>
          {desk.upcoming.length === 0 ? (
            <p className="px-4 py-8 text-sm text-[#5c5c5c]">{copy.dashboard.upcomingEmpty}</p>
          ) : (
            <ul className="divide-y divide-[#eef1f3]">
              {desk.upcoming.map((item) => (
                <li key={item.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/engagements/${item.engagementId}`} className="font-extrabold text-[#262626] hover:text-[#1c86cc]">
                      {item.title}
                    </Link>
                    <KindPill kind={item.kind} />
                    {item.warnings.length > 0 ? (
                      <AlertTriangle className="size-4 text-[#f71e76]" aria-label={copy.dashboard.warnings} />
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-[#5c5c5c]">
                    <Link href={`/people/${item.personId}`} className="font-bold text-[#262626] hover:text-[#1c86cc]">
                      {item.personName}
                    </Link>
                    {" · "}
                    {item.client}
                    {" · "}
                    {formatRange(item.start, item.end)}
                    {item.roleLabel ? ` · ${item.roleLabel}` : ""}
                  </p>
                  {item.warnings.slice(0, 1).map((warning, index) => (
                    <p key={index} className="mt-1 text-sm font-semibold text-[#9d1248]">
                      {describeConflict(warning)}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="rounded-2xl border border-[#e4e7ea] bg-white">
          <header className="border-b border-[#eef1f3] px-4 py-3">
            <h2 className="text-lg font-extrabold">{copy.dashboard.attention}</h2>
          </header>
          {desk.overdueItems.length === 0 && desk.certs.length === 0 ? (
            <p className="px-4 py-8 text-sm text-[#5c5c5c]">{copy.dashboard.attentionEmpty}</p>
          ) : (
            <ul className="divide-y divide-[#eef1f3]">
              {desk.overdueItems.map((item) => (
                <li key={`dev-${item.id}`} className="bg-[#fff4e0] px-4 py-3">
                  <p className="text-xs font-extrabold tracking-wide text-[#8a5a00] uppercase">{copy.development.overdue}</p>
                  <Link href={`/people/${item.personId}`} className="font-extrabold hover:text-[#1c86cc]">
                    {item.personName}
                  </Link>
                  <p className="text-sm text-[#474747]">
                    {item.title}
                    {" · "}
                    {devStatusLabel(item.status)}
                    {" · "}
                    {formatRange(item.targetDate, item.targetDate)}
                  </p>
                </li>
              ))}
              {desk.certs.map((cert) => (
                <li key={`cert-${cert.id}`} className="px-4 py-3">
                  <p className={`text-xs font-extrabold tracking-wide uppercase ${cert.state === "expired" ? "text-[#9d1248]" : "text-[#8a5a00]"}`}>
                    {cert.state === "expired" ? copy.certs.expired : copy.certs.soon}
                  </p>
                  <Link href={`/people/${cert.personId}`} className="font-extrabold hover:text-[#1c86cc]">
                    {cert.personName}
                  </Link>
                  <p className="text-sm text-[#474747]">
                    {cert.code} · {cert.name} · {formatRange(cert.expiresOn, cert.expiresOn)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      <section className="mt-6 rounded-2xl border border-[#e4e7ea] bg-white p-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold">{copy.dashboard.utilization}</h2>
            <p className="mt-1 max-w-2xl text-sm text-[#5c5c5c]">
              {month}. {copy.dashboard.utilizationHint}
            </p>
          </div>
        </div>
        <ul className="mt-4 grid gap-3">
          {desk.utilization.map((person) => (
            <li key={person.personId} className="grid items-center gap-2 md:grid-cols-[14rem_1fr_auto]">
              <div className="min-w-0">
                <Link href={`/people/${person.personId}`} className="font-extrabold hover:text-[#1c86cc]">
                  {person.name}
                </Link>
                <p className="text-xs font-semibold text-[#7a7a7a]">{roleLabel(person.role)}</p>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#eef1f3]">
                <div
                  className={`h-full rounded-full ${person.overAllocated > 0 ? "bg-[#f71e76]" : "bg-[#33b1ff]"}`}
                  style={{ width: `${Math.min(person.percent, 100)}%` }}
                />
              </div>
              <p className="text-sm font-bold text-[#474747] md:text-right">
                {person.percent}%
                {person.overAllocated > 0 ? (
                  <span className="ml-2 font-semibold text-[#9d1248]">
                    {copy.dashboard.overAllocated(person.overAllocated)}
                  </span>
                ) : null}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
