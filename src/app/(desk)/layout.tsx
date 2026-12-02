import type { ReactNode } from "react";
import { Shell } from "@/components/shell";
import { isSampleDataset } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default function DeskLayout({ children }: { children: ReactNode }) {
  return <Shell sample={isSampleDataset()}>{children}</Shell>;
}
