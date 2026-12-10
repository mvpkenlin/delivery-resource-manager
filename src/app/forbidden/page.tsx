import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth-frame";
import { Button, buttonVariants } from "@/components/ui/button";
import { signOutAction } from "@/lib/auth-actions";
import { firstAllowedPath } from "@/lib/access";
import { getActor } from "@/lib/auth";
import { copy } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Not allowed" };

export default async function ForbiddenPage() {
  const actor = await getActor();
  if (!actor) redirect("/signin");
  const home = actor.disabled ? "/disabled" : firstAllowedPath(actor);

  return (
    <AuthFrame>
      <h1 className="text-2xl font-extrabold tracking-tight text-[#262626]">{copy.forbidden.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#5c5c5c]">{copy.forbidden.body}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href={home} className={cn(buttonVariants({ variant: "outline" }), "rounded-full bg-white font-bold")}>
          {copy.forbidden.home}
        </Link>
        <form action={signOutAction}>
          <Button type="submit" variant="ghost" className="rounded-full font-bold">
            {copy.auth.signOut}
          </Button>
        </form>
      </div>
    </AuthFrame>
  );
}
