/**
 * Who is using the desk.
 *
 * v1 has no sign-in. Every request is treated as an internal user so Ken can
 * run the app on his own machine without an Azure tenant.
 *
 * On Azure you can require a Microsoft login without editing this file.
 * App Service Easy Auth sits in front of the whole site. The README section
 * "Deploy to Azure" has the clicks. The name inside the app stays this demo
 * user until you replace getCurrentUser().
 *
 * Adding sign-in inside the app later (outline, not implemented):
 * 1. Register an app registration in Entra ID. Redirect URI:
 *    `{origin}/api/auth/callback/microsoft-entra-id`
 * 2. Add Auth.js (`next-auth`) with the Microsoft Entra ID provider.
 * 3. Store AUTH_SECRET, AUTH_MICROSOFT_ENTRA_ID_ID, and
 *    AUTH_MICROSOFT_ENTRA_ID_SECRET in the environment. Do not put secrets
 *    in this file.
 * 4. Replace `getCurrentUser()` with the real session. Gate
 *    `src/app/(desk)/layout.tsx` so unsigned visitors see a sign-in page.
 * 5. Optional: match the signed-in email to a row in `people` for "my week".
 */

export type SessionUser = {
  name: string;
  email: string;
};

export function getCurrentUser(): SessionUser {
  return {
    name: "Ken Lin",
    email: "ken.lin@primeamigos.com",
  };
}
