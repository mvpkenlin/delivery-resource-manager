import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared look for native selects, which post their value with the form. */
export const controlClass =
  "h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("grid gap-1.5 text-sm font-bold text-foreground", className)}>
      <span>{label}</span>
      {children}
      {hint ? <span className="text-xs font-medium text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

export function SelectInput(props: React.ComponentProps<"select">) {
  return <select {...props} className={cn(controlClass, props.className)} />;
}
