import Link from "next/link";
import { ScheduleBoard, ScheduleLegend, formatWindow } from "@/components/schedule-board";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { requireView } from "@/lib/auth";
import { getSchedule } from "@/lib/db/queries";
import { describeConflict, one } from "@/lib/format";
import { copy } from "@/lib/i18n";
import { addDays, addMonths, todayIso } from "@/lib/scheduling";
import { cn } from "@/lib/utils";

export const metadata = { title: "Schedule" };

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireView("schedule");
  const params = await searchParams;
  const view = one(params.view) === "month" ? "month" : "week";
  const requested = one(params.date) ?? "";
  const anchor = /^\d{4}-\d{2}-\d{2}$/.test(requested) ? requested : todayIso();
  const today = todayIso();
  const board = getSchedule(anchor, view);
  const prev = view === "week" ? addDays(board.start, -7) : addMonths(board.start, -1);
  const next = view === "week" ? addDays(board.start, 7) : addMonths(board.start, 1);
  const href = (date: string, nextView = view) => `/schedule?view=${nextView}&date=${date}`;

  return (
    <>
      <PageHeader eyebrow={copy.schedule.eyebrow} title={copy.schedule.title} intro={copy.schedule.intro} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={href(prev)} className={cn(buttonVariants({ variant: "outline" }), "rounded-full bg-white font-bold")}>
          ← {copy.schedule.previous}
        </Link>
        <Link href={href(today)} className={cn(buttonVariants({ variant: "outline" }), "rounded-full bg-white font-bold")}>
          {copy.actions.today}
        </Link>
        <Link href={href(next)} className={cn(buttonVariants({ variant: "outline" }), "rounded-full bg-white font-bold")}>
          {copy.schedule.next} →
        </Link>
        <span className="px-1 text-sm font-extrabold">{formatWindow(board.start, board.end)}</span>
        <span className="ml-auto flex gap-2">
          <Link
            href={href(anchor, "week")}
            className={cn(
              buttonVariants({ variant: view === "week" ? "default" : "outline" }),
              "rounded-full font-bold",
              view !== "week" && "bg-white",
            )}
          >
            {copy.schedule.week}
          </Link>
          <Link
            href={href(anchor, "month")}
            className={cn(
              buttonVariants({ variant: view === "month" ? "default" : "outline" }),
              "rounded-full font-bold",
              view !== "month" && "bg-white",
            )}
          >
            {copy.schedule.month}
          </Link>
        </span>
      </div>
      <ScheduleLegend />
      <ScheduleBoard days={board.days} rows={board.rows} today={today} dense={view === "month"} />

      <section className="mt-4 rounded-2xl border border-[#e4e7ea] bg-white p-4">
        <h2 className="text-lg font-extrabold">{copy.schedule.warnings}</h2>
        {board.warnings.length === 0 ? (
          <p className="mt-2 text-sm text-[#5c5c5c]">{copy.schedule.warningsEmpty}</p>
        ) : (
          <ul className="mt-3 grid gap-3">
            {board.warnings.map((item) => (
              <li key={item.id}>
                <Link href={`/engagements/${item.engagementId}`} className="font-extrabold hover:text-[#1c86cc]">
                  {item.personName} · {item.title}
                </Link>
                <ul className="mt-1 grid gap-1">
                  {item.warnings.map((warning, index) => (
                    <li key={index} className="text-sm font-semibold text-[#9d1248]">
                      {describeConflict(warning)}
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
