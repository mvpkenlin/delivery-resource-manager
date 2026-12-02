import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { copy } from "@/lib/i18n";
import { describeConflict, formatRange, weekdayShort } from "@/lib/format";
import type { AssignmentView } from "@/lib/db/queries";
import { cn } from "@/lib/utils";

type Leave = { start: string; end: string; reason: string };

type Row = {
  id: number;
  name: string;
  leave: Leave[];
  assignments: AssignmentView[];
};

function clip(start: string, end: string, days: string[]) {
  const viewStart = days[0];
  const viewEnd = days[days.length - 1];
  const from = start < viewStart ? viewStart : start;
  const to = end > viewEnd ? viewEnd : end;
  return { start: days.indexOf(from), end: days.indexOf(to) };
}

/** Stack overlapping bars so a double-booking is visible instead of hidden. */
function laneNumbers(spans: { start: number; end: number }[]): number[] {
  const order = spans
    .map((span, index) => ({ ...span, index }))
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const laneEnds: number[] = [];
  const lanes = new Array<number>(spans.length).fill(0);
  for (const span of order) {
    let lane = laneEnds.findIndex((end) => end < span.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(span.end);
    } else {
      laneEnds[lane] = span.end;
    }
    lanes[span.index] = lane;
  }
  return lanes;
}

export function ScheduleBoard({
  days,
  rows,
  today,
  dense,
}: {
  days: string[];
  rows: Row[];
  today: string;
  dense: boolean;
}) {
  const minWidth = dense ? 180 + days.length * 34 : 720;
  return (
    <div className="overflow-x-auto rounded-2xl border border-[#e4e7ea] bg-white">
      <div style={{ minWidth }}>
        <div
          className="grid border-b border-[#e4e7ea] bg-[#f6f8fa]"
          style={{ gridTemplateColumns: `11.5rem repeat(${days.length}, minmax(0, 1fr))` }}
        >
          <div className="sticky left-0 z-20 bg-[#f6f8fa] px-3 py-2 text-xs font-extrabold tracking-wide text-[#7a7a7a] uppercase">
            {copy.schedule.person}
          </div>
          {days.map((day) => (
            <div
              key={day}
              className={cn(
                "border-l border-[#e4e7ea] px-1 py-2 text-center",
                day === today && "bg-[#e8f6ff]",
              )}
            >
              <div className="text-[10px] font-bold tracking-wide text-[#7a7a7a] uppercase">
                {weekdayShort(day)}
              </div>
              <div className={cn("text-sm font-extrabold", day === today ? "text-[#1c86cc]" : "text-[#262626]")}>
                {Number(day.slice(8))}
              </div>
            </div>
          ))}
        </div>
        {rows.map((row) => {
          const spans = row.assignments.map((item) => clip(item.start, item.end, days));
          const lanes = laneNumbers(spans);
          // Lane numbers start at 0, so two stacked bars need a row two bands tall.
          const laneCount = lanes.length === 0 ? 1 : Math.max(...lanes) + 1;
          const band = dense ? 1.85 : 2.45;
          return (
            <div
              key={row.id}
              className="relative grid border-b border-[#eef1f3] last:border-b-0"
              style={{
                gridTemplateColumns: `11.5rem repeat(${days.length}, minmax(0, 1fr))`,
                minHeight: `${laneCount * band + 0.7}rem`,
              }}
            >
              <div className="sticky left-0 z-20 flex items-center border-r border-[#eef1f3] bg-white px-3">
                <Link href={`/people/${row.id}`} className="truncate text-sm font-extrabold text-[#262626] hover:text-[#1c86cc]">
                  {row.name}
                </Link>
              </div>
              {days.map((day) => {
                const away = row.leave.find((leave) => day >= leave.start && day <= leave.end);
                return (
                  <div
                    key={day}
                    title={away ? `${copy.schedule.leave}: ${away.reason}` : undefined}
                    className={cn(
                      "border-l border-[#eef1f3]",
                      away && "hatch",
                      day === today && !away && "bg-[#e8f6ff]/60",
                    )}
                  />
                );
              })}
              {/* Bars sit over the day columns, not in the grid flow, so they can span days. */}
              <div className="pointer-events-none absolute inset-y-0 right-0 left-[11.5rem]">
                {row.assignments.map((item, index) => {
                  const span = spans[index];
                  if (span.start < 0 || span.end < 0) return null;
                  const warn = item.warnings.length > 0;
                  const training = item.kind === "training";
                  const left = (span.start / days.length) * 100;
                  const width = ((span.end - span.start + 1) / days.length) * 100;
                  return (
                    <Link
                      key={item.id}
                      href={`/engagements/${item.engagementId}`}
                      title={`${item.title} · ${item.client}${warn ? ` — ${item.warnings.map(describeConflict).join(" ")}` : ""}`}
                      className={cn(
                        "pointer-events-auto absolute flex items-center gap-1 truncate rounded-lg border px-1.5 text-[11px] font-bold",
                        dense ? "h-6" : "h-8",
                        training
                          ? "border-[#c5d46a] bg-[#f3f6dc] text-[#3f4a12]"
                          : "border-[#9ed7ff] bg-[#e8f6ff] text-[#1c86cc]",
                        warn && "border-[#f71e76] ring-2 ring-[#f71e76]/40",
                      )}
                      style={{
                        left: `calc(${left}% + 2px)`,
                        width: `calc(${width}% - 4px)`,
                        top: `${0.3 + lanes[index] * band}rem`,
                      }}
                    >
                      {warn ? <AlertTriangle className="size-3 shrink-0" /> : null}
                      <span className="truncate">{dense ? item.client : item.title}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ScheduleLegend() {
  return (
    <div className="mb-3 flex flex-wrap gap-3 text-xs font-bold text-[#5c5c5c]">
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded border border-[#9ed7ff] bg-[#e8f6ff]" />
        {copy.schedule.project}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded border border-[#c5d46a] bg-[#f3f6dc]" />
        {copy.schedule.training}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="hatch h-3 w-3 rounded border border-[#e4e7ea]" />
        {copy.schedule.leave}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded border-2 border-[#f71e76]" />
        {copy.dashboard.warnings}
      </span>
    </div>
  );
}

export function formatWindow(start: string, end: string) {
  return formatRange(start, end);
}
