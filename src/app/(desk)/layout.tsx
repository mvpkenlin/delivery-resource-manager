import type { ReactNode } from "react";
import { Shell } from "@/components/shell";
import { gateDesk, getActor } from "@/lib/auth";
import { isSampleDataset } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function DeskLayout({ children }: { children: ReactNode }) {
  const actor = await getActor();
  gateDesk(actor);
  return (
    <Shell sample={isSampleDataset()} actor={actor}>
      {children}
    </Shell>
  );
}
