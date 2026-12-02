import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { copy } from "@/lib/i18n";

export default function DeskNotFound() {
  return (
    <div className="rounded-2xl border border-[#e4e7ea] bg-white px-6 py-10">
      <h1 className="text-2xl font-extrabold">{copy.missing.title}</h1>
      <p className="mt-2 text-[#5c5c5c]">{copy.missing.body}</p>
      <Link href="/" className={`${buttonVariants()} mt-4 inline-flex rounded-full font-bold`}>
        {copy.missing.home}
      </Link>
    </div>
  );
}
