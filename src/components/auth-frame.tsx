import type { ReactNode } from "react";
import { copy } from "@/lib/i18n";

/** The card around sign-in, waiting, and disabled screens. */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f8fa] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1c86cc] text-sm font-extrabold text-white">
            PA
          </span>
          <span>
            <span className="block text-sm font-extrabold tracking-tight text-[#262626]">{copy.product}</span>
            <span className="block text-xs font-bold tracking-[0.16em] text-[#1c86cc] uppercase">
              {copy.productLine}
            </span>
          </span>
        </div>
        <div className="rounded-2xl border border-[#e4e7ea] bg-white p-6 shadow-sm">{children}</div>
      </div>
    </div>
  );
}
