import { AuthFrame } from "@/components/auth-frame";
import { Button } from "@/components/ui/button";
import {
  signInDevAdminAction,
  signInDevViewerAction,
  signInGoogleAction,
  signInMicrosoftAction,
} from "@/lib/auth-actions";
import { authSecretMissing } from "@/lib/auth";
import { currentDevLoginEnabled, googleConfigured, microsoftConfigured, safeCallbackPath } from "@/lib/access";
import { copy } from "@/lib/i18n";
import { one } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

function signInMessage(code: string | undefined): string | null {
  if (!code) return null;
  if (code === "tenant") return copy.auth.errorTenant;
  if (code === "email") return copy.auth.errorEmail;
  if (code === "secret") return copy.auth.missingSecret;
  return copy.auth.errorGeneric;
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const error = signInMessage(one(params.error));
  const callbackUrl = safeCallbackPath(one(params.callbackUrl));
  const microsoft = microsoftConfigured();
  const google = googleConfigured();
  const dev = currentDevLoginEnabled();
  const secretMissing = authSecretMissing();
  const nothingToPress = secretMissing || (!microsoft && !google && !dev);

  return (
    <AuthFrame>
      <h1 className="text-2xl font-extrabold tracking-tight text-[#262626]">{copy.auth.signInTitle}</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#5c5c5c]">{copy.auth.signInIntro}</p>
      {error ? (
        <p role="alert" className="mt-4 rounded-xl border border-[#f71e76]/30 bg-[#fff0f6] px-3 py-2 text-sm font-semibold text-[#9d1248]">
          {error}
        </p>
      ) : null}
      {nothingToPress ? (
        <div className="mt-5 rounded-xl bg-[#f6f8fa] px-3 py-3">
          <p className="font-extrabold text-[#262626]">{copy.auth.notConfiguredTitle}</p>
          <p className="mt-1 text-sm leading-relaxed text-[#5c5c5c]">
            {secretMissing ? copy.auth.missingSecret : copy.auth.notConfiguredBody}
          </p>
        </div>
      ) : (
        <div className="mt-5 grid gap-3">
          {microsoft ? (
            <form action={signInMicrosoftAction}>
              <input type="hidden" name="callbackUrl" value={callbackUrl} />
              <Button type="submit" className="h-11 w-full rounded-full bg-[#1c86cc] font-extrabold text-white hover:bg-[#166fae]">
                {copy.auth.microsoft}
              </Button>
              <p className="mt-1 text-center text-xs font-semibold text-[#7a7a7a]">{copy.auth.microsoftHint}</p>
            </form>
          ) : null}
          {google ? (
            <form action={signInGoogleAction}>
              <input type="hidden" name="callbackUrl" value={callbackUrl} />
              <Button type="submit" variant="outline" className="h-11 w-full rounded-full bg-white font-extrabold">
                {copy.auth.google}
              </Button>
              <p className="mt-1 text-center text-xs font-semibold text-[#7a7a7a]">{copy.auth.googleHint}</p>
            </form>
          ) : null}
          {dev ? (
            <div className="rounded-xl border border-[#ffa60e] bg-[#fff4e0] p-3">
              <p className="font-extrabold text-[#8a5a00]">{copy.auth.devTitle}</p>
              <p className="mt-1 text-sm leading-relaxed text-[#6a4a10]">{copy.auth.devBody}</p>
              <div className="mt-3 grid gap-2">
                <form action={signInDevAdminAction}>
                  <Button type="submit" className="h-10 w-full rounded-full font-extrabold">
                    {copy.auth.devAdmin}
                  </Button>
                  <p className="mt-1 text-center text-xs font-semibold text-[#8a5a00]">{copy.auth.devAdminHint}</p>
                </form>
                <form action={signInDevViewerAction}>
                  <Button type="submit" variant="outline" className="h-10 w-full rounded-full bg-white font-extrabold">
                    {copy.auth.devViewer}
                  </Button>
                  <p className="mt-1 text-center text-xs font-semibold text-[#8a5a00]">{copy.auth.devViewerHint}</p>
                </form>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </AuthFrame>
  );
}
