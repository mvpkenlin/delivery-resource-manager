import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth-frame";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/auth-actions";
import { firstAllowedPath, isPending } from "@/lib/access";
import { getActor } from "@/lib/auth";
import { copy } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: "Waiting for access" };

export default async function PendingPage() {
  const actor = await getActor();
  if (!actor) redirect("/signin");
  if (actor.disabled) redirect("/disabled");
  if (!isPending(actor)) redirect(firstAllowedPath(actor));

  return (
    <AuthFrame>
      <div className="flex items-center gap-3">
        <Avatar name={actor.name} photoUrl={actor.image} />
        <div className="min-w-0">
          <p className="truncate font-extrabold text-[#262626]">{actor.name}</p>
          <p className="truncate text-sm text-[#5c5c5c]">{actor.email}</p>
        </div>
      </div>
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#262626]">{copy.pending.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#5c5c5c]">{copy.pending.body}</p>
      <form action={signOutAction} className="mt-5">
        <Button type="submit" variant="outline" className="rounded-full bg-white font-bold">
          {copy.auth.signOut}
        </Button>
      </form>
    </AuthFrame>
  );
}
