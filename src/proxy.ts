import type { NextMiddleware } from "next/server";
import { auth, authSecretMissing } from "@/lib/auth";

/**
 * Sends anonymous visitors to the sign-in page. Module permissions are
 * checked again in the desk layout and in every server action. A proxy
 * redirect is not the security boundary.
 */
const sessionProxy = auth((req) => {
  const path = req.nextUrl.pathname;
  if (path.startsWith("/api/auth") || path === "/signin") return;
  if (req.auth) return;
  const url = req.nextUrl.clone();
  url.pathname = "/signin";
  url.search = "";
  url.searchParams.set("callbackUrl", `${req.nextUrl.pathname}${req.nextUrl.search}`);
  return Response.redirect(url);
}) as unknown as NextMiddleware;

export const proxy: NextMiddleware = (request, event) => {
  if (authSecretMissing()) {
    if (request.nextUrl.pathname === "/signin") return;
    const url = request.nextUrl.clone();
    url.pathname = "/signin";
    url.search = "";
    url.searchParams.set("error", "secret");
    return Response.redirect(url);
  }
  return sessionProxy(request, event);
};

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
