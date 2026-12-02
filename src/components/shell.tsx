import type { ReactNode } from "react";
import Link from "next/link";
import { markLiveAction, resetSampleAction } from "@/lib/actions";
import { getCurrentUser } from "@/lib/auth";
import { copy } from "@/lib/i18n";
import { SideNav } from "@/components/nav";
import { Button } from "@/components/ui/button";

/**
 * The frame around every screen: brand, navigation, and who is signed in.
 * Sign-in is a placeholder until Entra ID is added. See `src/lib/auth.ts`.
 */
export function Shell({
  sample,
  children,
}: {
  sample: boolean;
  children: ReactNode;
}) {
  const user = getCurrentUser();
  return (
    <div className="min-h-screen bg-[#f6f8fa] md:pl-64">
      <aside className="z-30 border-b border-[#e4e7ea] bg-white md:fixed md:inset-y-0 md:left-0 md:flex md:w-64 md:flex-col md:border-r md:border-b-0">
        <Link href="/" className="flex items-center gap-3 px-4 py-4">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1c86cc] text-sm font-extrabold text-white">
            PA
          </span>
          <span>
            <span className="block text-sm font-extrabold tracking-tight text-[#262626]">
              {copy.product}
            </span>
            <span className="block text-xs font-bold tracking-[0.16em] text-[#1c86cc] uppercase">
              {copy.productLine}
            </span>
          </span>
        </Link>
        <SideNav />
        <div className="mt-auto hidden border-t border-[#e4e7ea] px-4 py-4 md:block">
          <p className="text-xs font-bold text-[#7a7a7a]">{copy.session.signedIn}</p>
          <p className="text-sm font-extrabold text-[#262626]">{user.name}</p>
          <p className="mt-1 text-xs leading-snug text-[#5c5c5c]">{copy.session.demo}</p>
        </div>
      </aside>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
        {sample ? (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#becf35] bg-[#f3f6dc] px-4 py-3 text-sm text-[#3f4a12]">
            <p className="max-w-3xl leading-relaxed">
              <span className="font-extrabold">{copy.sample.title}</span> {copy.sample.body}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <form action={resetSampleAction}>
                <Button type="submit" variant="outline" className="rounded-full bg-white font-bold">
                  {copy.sample.reset}
                </Button>
              </form>
              <form action={markLiveAction}>
                <Button type="submit" variant="ghost" className="rounded-full font-bold">
                  {copy.sample.live}
                </Button>
              </form>
            </div>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}
