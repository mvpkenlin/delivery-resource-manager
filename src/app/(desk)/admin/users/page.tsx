import { FormNotice } from "@/components/notice";
import { PageHeader } from "@/components/page-header";
import { Avatar } from "@/components/avatar";
import { Field, SelectInput } from "@/components/field";
import { Button } from "@/components/ui/button";
import { saveAccessAction } from "@/lib/auth-actions";
import { MODULE_IDS, firstAllowedPath, isPending } from "@/lib/access";
import { requireActor } from "@/lib/auth";
import { redirect } from "next/navigation";
import { countActiveAdmins, listAudit, listUsers } from "@/lib/db/users";
import { one } from "@/lib/format";
import { copy } from "@/lib/i18n";

export const metadata = { title: "Users & Access" };

function providerLabel(provider: string): string {
  if (provider === "google") return copy.access.providers.google;
  if (provider === "dev") return copy.access.providers.dev;
  return copy.access.providers.microsoft;
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-HK", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default async function UsersAccessPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireActor();
  if (!actor.isAdmin) redirect(firstAllowedPath(actor));
  const params = await searchParams;
  const users = listUsers();
  const activeAdmins = countActiveAdmins();
  const audit = listAudit();

  return (
    <>
      <PageHeader eyebrow={copy.access.adminEyebrow} title={copy.access.adminTitle} intro={copy.access.adminIntro} />
      <FormNotice code={one(params.error)} />
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-[#5c5c5c]">{copy.access.adminNote}</p>
      <p className="mb-5 max-w-3xl text-sm leading-relaxed text-[#5c5c5c]">{copy.access.bootstrapHint}</p>
      {users.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#e4e7ea] bg-white px-4 py-10 text-center text-sm text-[#5c5c5c]">
          {copy.access.empty}
        </p>
      ) : (
        <ul className="grid gap-4">
          {users.map((user) => {
            const onlyAdmin = user.isAdmin && !user.disabled && activeAdmins <= 1;
            const waiting = isPending(user);
            return (
              <li key={user.id} className="rounded-2xl border border-[#e4e7ea] bg-white p-4 md:p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar name={user.name} photoUrl={user.image} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-[#262626]">{user.name}</span>
                      {user.id === actor.id ? (
                        <span className="rounded-full bg-[#e8f6ff] px-2 py-0.5 text-xs font-extrabold text-[#1c86cc]">
                          {copy.auth.you}
                        </span>
                      ) : null}
                      {user.isAdmin ? (
                        <span className="rounded-full bg-[#f3f6dc] px-2 py-0.5 text-xs font-extrabold text-[#3f4a12]">
                          {copy.access.adminLabel}
                        </span>
                      ) : null}
                      {user.disabled ? (
                        <span className="rounded-full bg-[#fff0f6] px-2 py-0.5 text-xs font-extrabold text-[#9d1248]">
                          {copy.access.disabledLabel}
                        </span>
                      ) : null}
                      {waiting ? (
                        <span className="rounded-full bg-[#fff4e0] px-2 py-0.5 text-xs font-extrabold text-[#8a5a00]">
                          {copy.access.waiting}
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-sm text-[#5c5c5c]">{user.email}</p>
                    <p className="text-xs font-semibold text-[#7a7a7a]">
                      {copy.access.signedInWith} {providerLabel(user.provider)}
                      {" · "}
                      {copy.access.lastSignIn} {formatWhen(user.lastSignInAt)}
                    </p>
                  </div>
                </div>
                <form action={saveAccessAction} className="mt-4 grid gap-4">
                  <input type="hidden" name="user_id" value={user.id} />
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2 text-sm font-bold">
                      {onlyAdmin ? <input type="hidden" name="is_admin" value="yes" /> : null}
                      <input
                        type="checkbox"
                        name="is_admin"
                        value="yes"
                        defaultChecked={user.isAdmin}
                        disabled={onlyAdmin}
                        className="size-4 accent-[#1c86cc]"
                      />
                      {copy.access.adminLabel}
                    </label>
                    <label className="flex items-center gap-2 text-sm font-bold">
                      <input
                        type="checkbox"
                        name="disabled"
                        value="yes"
                        defaultChecked={user.disabled}
                        disabled={onlyAdmin}
                        className="size-4 accent-[#1c86cc]"
                      />
                      {copy.access.disabledLabel}
                    </label>
                  </div>
                  {onlyAdmin ? <p className="text-sm font-semibold text-[#8a5a00]">{copy.access.onlyAdmin}</p> : null}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {MODULE_IDS.map((module) => (
                      <Field key={module} label={copy.access.modules[module]}>
                        <SelectInput name={`perm_${module}`} defaultValue={user.permissions[module]}>
                          <option value="none">{copy.access.levelNone}</option>
                          <option value="view">{copy.access.levelView}</option>
                          <option value="edit">{copy.access.levelEdit}</option>
                        </SelectInput>
                      </Field>
                    ))}
                  </div>
                  <div>
                    <Button type="submit" className="rounded-full font-bold">
                      {copy.access.save}
                    </Button>
                  </div>
                </form>
              </li>
            );
          })}
        </ul>
      )}

      <section className="mt-8 rounded-2xl border border-[#e4e7ea] bg-white p-4 md:p-5">
        <h2 className="text-lg font-extrabold">{copy.access.auditTitle}</h2>
        {audit.length === 0 ? (
          <p className="mt-2 text-sm text-[#5c5c5c]">{copy.access.auditEmpty}</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#eef1f3]">
            {audit.map((entry) => (
              <li key={entry.id} className="py-3 text-sm">
                <p className="font-bold text-[#262626]">
                  {entry.actorEmail} → {entry.targetEmail}
                </p>
                <p className="text-[#5c5c5c]">{formatWhen(entry.at)}</p>
                <p className="mt-1 font-mono text-xs leading-relaxed text-[#474747]">{entry.summary}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
