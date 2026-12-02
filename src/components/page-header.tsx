import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  intro,
  action,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <p className="text-xs font-extrabold tracking-[0.18em] text-[#1c86cc] uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#262626]">{title}</h1>
        {intro ? <p className="mt-2 text-[15px] leading-relaxed text-[#5c5c5c]">{intro}</p> : null}
      </div>
      {action}
    </header>
  );
}
