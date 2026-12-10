import { signOutAction } from "@/lib/auth-actions";
import type { Actor } from "@/lib/auth";
import { copy } from "@/lib/i18n";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";

/** Name, email, and photo, with Sign out. Works without client JavaScript. */
export function UserMenu({ user }: { user: Actor }) {
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2">
        <Avatar name={user.name} photoUrl={user.image} size="sm" />
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#7a7a7a]">{copy.session.signedIn}</p>
          <p className="truncate text-sm font-extrabold text-[#262626]">{user.name}</p>
          <p className="break-all text-xs leading-snug text-[#5c5c5c]">{user.email}</p>
        </div>
      </div>
      <form action={signOutAction}>
        <Button type="submit" variant="outline" size="sm" className="w-full rounded-full bg-white font-bold">
          {copy.auth.signOut}
        </Button>
      </form>
    </div>
  );
}
