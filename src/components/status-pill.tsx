import { cn } from "@/lib/utils";
import { devStatusLabel, engagementStatusLabel, roleLabel } from "@/lib/format";
import type { DevStatus, EngagementKind, EngagementStatus, Role } from "@/lib/scheduling";
import { copy } from "@/lib/i18n";

export function RolePill({ role }: { role: Role }) {
  return (
    <span className="inline-flex rounded-full bg-[#e8f6ff] px-2 py-0.5 text-xs font-bold text-[#1c86cc]">
      {roleLabel(role)}
    </span>
  );
}

export function KindPill({ kind }: { kind: EngagementKind }) {
  const training = kind === "training";
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-bold",
        training ? "bg-[#f3f6dc] text-[#3f4a12]" : "bg-[#e8f6ff] text-[#1c86cc]",
      )}
    >
      {training ? copy.engagementKind.training : copy.engagementKind.project}
    </span>
  );
}

const STATUS: Record<EngagementStatus, string> = {
  planned: "bg-[#f6f8fa] text-[#474747]",
  confirmed: "bg-[#e8f6ff] text-[#1c86cc]",
  in_progress: "bg-[#f3f6dc] text-[#3f4a12]",
  completed: "bg-[#eef1f3] text-[#5c5c5c]",
  cancelled: "bg-[#fde8ee] text-[#9d1248]",
};

export function StatusPill({ status }: { status: EngagementStatus }) {
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-bold", STATUS[status])}>
      {engagementStatusLabel(status)}
    </span>
  );
}

const DEV: Record<DevStatus, string> = {
  not_started: "bg-[#f6f8fa] text-[#474747]",
  in_progress: "bg-[#e8f6ff] text-[#1c86cc]",
  exam_booked: "bg-[#fff4e0] text-[#8a5a00]",
  passed: "bg-[#f3f6dc] text-[#3f4a12]",
  failed: "bg-[#fde8ee] text-[#9d1248]",
};

export function DevPill({ status }: { status: DevStatus }) {
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-bold", DEV[status])}>
      {devStatusLabel(status)}
    </span>
  );
}
