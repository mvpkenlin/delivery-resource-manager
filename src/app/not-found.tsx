import Link from "next/link";
import { copy } from "@/lib/i18n";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
      <p className="text-xs font-extrabold tracking-[0.18em] text-[#1c86cc] uppercase">{copy.product}</p>
      <h1 className="mt-2 text-3xl font-extrabold">{copy.missing.title}</h1>
      <p className="mt-2 text-[#5c5c5c]">{copy.missing.body}</p>
      <Link href="/" className={`${buttonVariants()} mt-4 w-fit rounded-full font-bold`}>
        {copy.missing.home}
      </Link>
    </div>
  );
}
