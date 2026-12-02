"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { copy } from "@/lib/i18n";

export default function DeskError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="rounded-2xl border border-[#e4e7ea] bg-white px-6 py-10">
      <h1 className="text-2xl font-extrabold">{copy.failure.title}</h1>
      <p className="mt-2 max-w-xl text-sm text-[#5c5c5c]">{copy.failure.body}</p>
      <Button type="button" onClick={reset} className="mt-4 rounded-full font-bold">
        {copy.actions.tryAgain}
      </Button>
    </div>
  );
}
