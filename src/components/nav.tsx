"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  CalendarDays,
  LayoutDashboard,
  Library,
  UserSearch,
  Users,
} from "lucide-react";
import { copy } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: copy.nav.dashboard, icon: LayoutDashboard },
  { href: "/people", label: copy.nav.people, icon: Users },
  { href: "/catalog", label: copy.nav.catalog, icon: Library },
  { href: "/engagements", label: copy.nav.engagements, icon: Briefcase },
  { href: "/schedule", label: copy.nav.schedule, icon: CalendarDays },
  { href: "/finder", label: copy.nav.finder, icon: UserSearch },
];

export function SideNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-col md:px-3 md:py-4">
      {LINKS.map((link) => {
        const active =
          link.href === "/"
            ? pathname === "/"
            : pathname === link.href || pathname.startsWith(`${link.href}/`);
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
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
