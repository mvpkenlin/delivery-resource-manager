"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  CalendarDays,
  LayoutDashboard,
  Library,
  ShieldCheck,
  UserSearch,
  Users,
} from "lucide-react";
import type { NavModule } from "@/lib/access";
import { cn } from "@/lib/utils";

const ICONS = {
  dashboard: LayoutDashboard,
  people: Users,
  catalog: Library,
  engagements: Briefcase,
  schedule: CalendarDays,
  finder: UserSearch,
  admin: ShieldCheck,
  projects: Briefcase,
  training: Briefcase,
} as const;

export function SideNav({ items }: { items: { id: NavModule; href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-col md:px-3 md:py-4">
      {items.map((link) => {
        const active =
          link.href === "/"
            ? pathname === "/"
            : pathname === link.href || pathname.startsWith(`${link.href}/`);
        const Icon = ICONS[link.id];
        return (
          <Link
            key={link.id}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-sm font-bold text-[#474747] hover:bg-[#f6f8fa] md:rounded-xl",
              active && "bg-[#e8f6ff] text-[#1c86cc]",
            )}
          >
            <Icon className="size-4" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
