#!/usr/bin/env bash
# Puts sign-in settings on an existing Web App without wiping the others.
#
# Used by GitHub Actions. The first deploy from scripts/deploy-azure.sh
# writes the same settings through Bicep.
#
# Non-empty environment variables override what is already on the app.
# AUTH_SECRET is generated only when the app does not have one yet.
# The secret is never printed.

set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

app_name="$(node scripts/read-param.mjs appName)"
group="$(az webapp list --query "[?name=='${app_name}'].resourceGroup | [0]" -o tsv)"
if [[ -z "$group" ]]; then
  echo "Could not find a Web App named ${app_name}. Run scripts/deploy-azure.sh once first." >&2
  exit 1
fi

current="$(mktemp)"
params="$(mktemp)"
trap 'rm -f "$current" "$params"' EXIT

az webapp config appsettings list --resource-group "$group" --name "$app_name" --output json >"$current"
node scripts/merge-auth-settings.mjs "$current" "$params"

# Read the merged values in Node and apply them with az. stdout of az is discarded
# so a secret is not printed. Node does not print the values either.
node --input-type=module - "$group" "$app_name" "$params" <<'EOF'
import fs from "node:fs";
import { spawnSync } from "node:child_process";

const [, , group, app, paramsPath] = process.argv;
const file = JSON.parse(fs.readFileSync(paramsPath, "utf8"));
const values = file.parameters;
const settings = [
  `AUTH_SECRET=${values.authSecret.value}`,
  `AUTH_TRUST_HOST=true`,
  `AUTH_URL=https://${app}.azurewebsites.net`,
  `AUTH_MICROSOFT_ENTRA_ID_ISSUER=https://login.microsoftonline.com/common/v2.0`,
  `AUTH_MICROSOFT_ENTRA_ID_ID=${values.authMicrosoftEntraIdId.value}`,
  `AUTH_MICROSOFT_ENTRA_ID_SECRET=${values.authMicrosoftEntraIdSecret.value}`,
  `AUTH_GOOGLE_ID=${values.authGoogleId.value}`,
  `AUTH_GOOGLE_SECRET=${values.authGoogleSecret.value}`,
  `ADMIN_EMAILS=${values.adminEmails.value}`,
  `AUTH_ALLOWED_TENANT_IDS=${values.authAllowedTenantIds.value}`,
];
const result = spawnSync(
  "az",
  ["webapp", "config", "appsettings", "set", "--resource-group", group, "--name", app, "--output", "none", "--settings", ...settings],
  { stdio: ["ignore", "ignore", "inherit"] },
);
if (result.status !== 0) process.exit(result.status ?? 1);
EOF

echo "Sign-in settings are on ${app_name}. Secrets were not printed."
