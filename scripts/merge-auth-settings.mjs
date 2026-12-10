/**
 * Builds the Bicep parameters file for sign-in settings.
 *
 * Existing Web App settings are kept when the matching environment variable
 * is unset. AUTH_SECRET is generated when both are empty. The secret is
 * written only into the parameters file. It is not printed.
 *
 * Usage:
 *   node scripts/merge-auth-settings.mjs <current-settings.json> <out.json>
 *
 * current-settings.json is the array from
 * `az webapp config appsettings list -o json`, or [].
 */

import crypto from "node:crypto";
import fs from "node:fs";

const [currentPath, outPath] = process.argv.slice(2);
if (!currentPath || !outPath) {
  console.error("Usage: node scripts/merge-auth-settings.mjs <current-settings.json> <out.json>");
  process.exit(1);
}

const currentList = JSON.parse(fs.readFileSync(currentPath, "utf8"));
const current = new Map(
  (Array.isArray(currentList) ? currentList : []).map((item) => [item.name, item.value ?? ""]),
);

function pick(name) {
  const fromEnv = process.env[name];
  if (typeof fromEnv === "string" && fromEnv.trim() !== "") return fromEnv.trim();
  return current.get(name) ?? "";
}

let authSecret = pick("AUTH_SECRET");
let generated = false;
if (!authSecret) {
  authSecret = crypto.randomBytes(32).toString("base64url");
  generated = true;
}

const parameters = {
  $schema: "https://schema.management.azure.com/schemas/2019-04-01/deploymentParameters.json#",
  contentVersion: "1.0.0.0",
  parameters: {
    authSecret: { value: authSecret },
    authMicrosoftEntraIdId: { value: pick("AUTH_MICROSOFT_ENTRA_ID_ID") },
    authMicrosoftEntraIdSecret: { value: pick("AUTH_MICROSOFT_ENTRA_ID_SECRET") },
    authGoogleId: { value: pick("AUTH_GOOGLE_ID") },
    authGoogleSecret: { value: pick("AUTH_GOOGLE_SECRET") },
    adminEmails: { value: pick("ADMIN_EMAILS") },
    authAllowedTenantIds: { value: pick("AUTH_ALLOWED_TENANT_IDS") },
  },
};

fs.writeFileSync(outPath, JSON.stringify(parameters));
if (generated) {
  console.log("AUTH_SECRET was not set. A new one was generated for the Web App. It is not printed.");
} else {
  console.log("AUTH_SECRET is already set, or it was taken from the environment. It is not printed.");
}
