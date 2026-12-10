/**
 * Sign-in for the desk.
 *
 * Microsoft Entra ID uses the "common" endpoint, so one app registration
 * accepts personal Microsoft accounts and work or school accounts. Google is
 * a second button. Sessions are JWTs. The person row, admin flag, and module
 * levels live in SQLite and are read on each request.
 *
 * When neither provider is configured, `npm run dev` offers two pretend
 * accounts. That path is refused when NODE_ENV is production.
 *
 * Do not turn on App Service Easy Auth in front of this. The two logins
 * would fight, and the OAuth redirect would never reach the app.
 */

import NextAuth, { customFetch } from "next-auth";
import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import { redirect } from "next/navigation";
import {
  type AccessLevel,
  type ModuleId,
  blankPermissions,
  currentDevLoginEnabled,
  devLoginEnabled,
  displayName,
  emailFromIdentity,
  googleConfigured,
  isBootstrapAdmin,
  microsoftConfigured,
  parseEmailList,
  parseTenantAllowList,
  tenantAllowed,
  tenantIdFrom,
  viewAllPermissions,
  canEdit,
  canView,
  firstAllowedPath,
  isPending,
  moduleForEngagementKind,
} from "@/lib/access";
import type { UpsertSignIn, UserRecord } from "@/lib/db/users";

export type Actor = UserRecord;

const DEV_SECRET = "prime-amigos-development-secret-not-for-production";

function resolveSecret(): string | undefined {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") return undefined;
  return DEV_SECRET;
}

/**
 * Microsoft's discovery document contains the issuer template
 * `https://login.microsoftonline.com/{tenantid}/v2.0`. Auth.js 5.0.0-beta.32
 * fills `{tenantid}` from the configured issuer, which stays "common" even
 * when it repeats discovery for the signed-in tenant. That check then fails
 * for every real account. Fill the tenant from the discovery URL instead.
 */
function microsoftProvider() {
  const provider = MicrosoftEntraID({
    clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
    clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
    issuer:
      process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER?.trim() ||
      "https://login.microsoftonline.com/common/v2.0",
  });
  const patched = provider as typeof provider & {
    [customFetch]: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  };
  patched[customFetch] = async (input, init) => {
    const href = input instanceof Request ? input.url : String(input);
    const url = new URL(href);
    if (!url.pathname.endsWith(".well-known/openid-configuration")) return fetch(input, init);
    const response = await fetch(input, init);
    const json = (await response.json()) as { issuer?: unknown };
    const tenant = url.href.match(/microsoftonline\.com\/([^/]+)\/v2\.0/i)?.[1] ?? "common";
    if (typeof json.issuer === "string") json.issuer = json.issuer.replace(/\{tenantid\}/g, tenant);
    return Response.json(json);
  };
  return patched;
}

function devProviders() {
  return [
    Credentials({
      id: "dev-admin",
      name: "Development admin",
      credentials: {},
      authorize: async () => authorizeDev("dev-admin"),
    }),
    Credentials({
      id: "dev-viewer",
      name: "Development viewer",
      credentials: {},
      authorize: async () => authorizeDev("dev-viewer"),
    }),
  ];
}

async function authorizeDev(kind: "dev-admin" | "dev-viewer") {
  if (!currentDevLoginEnabled()) return null;
  const { upsertSignedInUser } = await import("@/lib/db/users");
  const admin = kind === "dev-admin";
  const row = upsertSignedInUser({
    email: admin ? "dev-admin@localhost" : "dev-viewer@localhost",
    name: admin ? "Dev Admin" : "Dev Viewer",
    image: null,
    provider: "dev",
    providerAccountId: kind,
    bootstrapAdmin: false,
    devAdmin: admin,
    initialPermissions: admin ? blankPermissions() : viewAllPermissions(),
  });
  return { id: String(row.id), email: row.email, name: row.name };
}

function buildConfig(): NextAuthConfig {
  const providers: NextAuthConfig["providers"] = [];
  if (microsoftConfigured()) providers.push(microsoftProvider());
  if (googleConfigured()) providers.push(Google);
  if (currentDevLoginEnabled()) providers.push(...devProviders());

  return {
    secret: resolveSecret(),
    trustHost: true,
    basePath: "/api/auth",
    session: { strategy: "jwt" },
    pages: { signIn: "/signin", error: "/signin" },
    providers,
    callbacks: {
      async signIn({ user, account, profile }) {
        if (account?.provider === "dev-admin" || account?.provider === "dev-viewer") {
          return devLoginEnabled({
            nodeEnv: process.env.NODE_ENV,
            microsoftConfigured: microsoftConfigured(),
            googleConfigured: googleConfigured(),
          });
        }
        const email = emailFromIdentity(user.email, profile);
        if (!email) return "/signin?error=email";
        if (account?.provider === "google" && profile && "email_verified" in profile && profile.email_verified === false) {
          return "/signin?error=email";
        }
        if (account?.provider === "microsoft-entra-id") {
          const allowed = parseTenantAllowList(process.env.AUTH_ALLOWED_TENANT_IDS);
          const tid = tenantIdFrom(profile, account.id_token);
          if (!tenantAllowed(tid, allowed)) return "/signin?error=tenant";
        }
        return true;
      },
      async jwt({ token, user, account, profile }) {
        if (!user) return token;
        const provider = storedProvider(account?.provider);
        const email =
          provider === "dev"
            ? emailFromIdentity(user.email, null)
            : emailFromIdentity(user.email, profile);
        if (!email) return token;
        const name = displayName(user.name, profile, email);
        token.email = email;
        token.name = name;
        token.provider = provider;
        const { upsertSignedInUser } = await import("@/lib/db/users");
        const row = upsertSignedInUser(signInRow(email, name, user.image, provider, account));
        token.uid = row.id;
        return token;
      },
      async session({ session, token }) {
        if (session.user) {
          if (typeof token.email === "string") session.user.email = token.email;
          if (typeof token.name === "string") session.user.name = token.name;
          if (typeof token.uid === "number") session.user.id = String(token.uid);
        }
        return session;
      },
    },
  };
}

function storedProvider(provider: string | undefined): string {
  if (provider === "google") return "google";
  if (provider === "dev" || provider === "dev-admin" || provider === "dev-viewer") return "dev";
  return "microsoft-entra-id";
}

function signInRow(
  email: string,
  name: string,
  image: string | null | undefined,
  provider: string,
  account: { provider?: string; providerAccountId?: string } | null | undefined,
): UpsertSignIn {
  const devAdmin = account?.provider === "dev-admin";
  return {
    email,
    name,
    image: image ?? null,
    provider,
    providerAccountId: account?.providerAccountId ?? account?.provider ?? "",
    bootstrapAdmin: isBootstrapAdmin(email, parseEmailList(process.env.ADMIN_EMAILS)),
    devAdmin,
    initialPermissions: account?.provider === "dev-viewer" ? viewAllPermissions() : blankPermissions(),
  };
}

// A plain object, not a factory. Auth.js only returns a middleware function
// from `auth(callback)` when the config was an object. A factory makes that
// call return a Promise, and the proxy cannot invoke it.
export const { handlers, auth, signIn, signOut } = NextAuth(buildConfig());

export function authSecretMissing(): boolean {
  return process.env.NODE_ENV === "production" && !process.env.AUTH_SECRET?.trim();
}

export async function getActor(): Promise<Actor | null> {
  if (authSecretMissing()) return null;
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return null;
  const { getUserByEmail } = await import("@/lib/db/users");
  const user = getUserByEmail(email);
  if (!user) return null;
  if (process.env.NODE_ENV === "production" && user.provider === "dev") return null;
  return user;
}

export async function requireActor(): Promise<Actor> {
  const actor = await getActor();
  if (!actor) redirect("/signin");
  if (actor.disabled) redirect("/disabled");
  return actor;
}

export async function requireView(module: ModuleId): Promise<Actor> {
  const actor = await requireActor();
  if (!canView(actor, module)) redirect(firstAllowedPath(actor));
  return actor;
}

export async function requireEdit(module: ModuleId): Promise<Actor> {
  const actor = await requireActor();
  if (!canEdit(actor, module)) redirect("/forbidden");
  return actor;
}

export async function requireAdmin(): Promise<Actor> {
  const actor = await requireActor();
  if (!actor.isAdmin) redirect("/forbidden");
  return actor;
}

export async function requireEngagementView(kind: string): Promise<Actor> {
  const area = moduleForEngagementKind(kind);
  if (!area) redirect("/forbidden");
  return requireView(area);
}

export async function requireEngagementEdit(kind: string): Promise<Actor> {
  const area = moduleForEngagementKind(kind);
  if (!area) redirect("/forbidden");
  return requireEdit(area);
}

export function gateDesk(actor: Actor | null): asserts actor is Actor {
  if (!actor) redirect("/signin");
  if (actor.disabled) redirect("/disabled");
  if (isPending(actor)) redirect("/pending");
}

export type { AccessLevel };
