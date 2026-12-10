#!/usr/bin/env bash
# Create the Azure resources and deploy this app.
#
#   ./scripts/deploy-azure.sh              # plan, web app, build, and upload
#   ./scripts/deploy-azure.sh --infra-only # plan and web app only (use this to change F1 to B1)
#
# Edit infra/main.bicepparam first (app name, region, SKU).
# You must already be logged in: az login

set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

infra_only=0
if [[ "${1:-}" == "--infra-only" ]]; then
  infra_only=1
elif [[ -n "${1:-}" ]]; then
  echo "Unknown argument: $1" >&2
  echo "Usage: ./scripts/deploy-azure.sh [--infra-only]" >&2
  exit 1
fi

if ! command -v az >/dev/null 2>&1; then
  echo "Azure CLI is not installed. Install it from https://learn.microsoft.com/cli/azure/install-azure-cli" >&2
  exit 1
fi

app_name="$(node scripts/read-param.mjs appName)"
location="$(node scripts/read-param.mjs location)"
group="${RESOURCE_GROUP:-rg-${app_name}}"

echo "Resource group: $group ($location)"
echo "Web app:        $app_name"

# Keep sign-in secrets that are already on the Web App unless this shell
# exported a new value. Generate AUTH_SECRET once. Nothing secret is printed.
current_settings="$(mktemp)"
auth_params="$(mktemp)"
trap 'rm -f "$current_settings" "$auth_params"' EXIT
echo '[]' >"$current_settings"
if az webapp show --resource-group "$group" --name "$app_name" --output none 2>/dev/null; then
  az webapp config appsettings list --resource-group "$group" --name "$app_name" --output json >"$current_settings"
fi
node scripts/merge-auth-settings.mjs "$current_settings" "$auth_params"

az group create --name "$group" --location "$location" --output none

echo "Deploying Bicep..."
az deployment group create \
  --resource-group "$group" \
  --name prime-amigos-delivery \
  --template-file infra/main.bicep \
  --parameters infra/main.bicepparam \
  --parameters "$auth_params" \
  --output none

if [[ "$infra_only" -eq 1 ]]; then
  echo "Infrastructure updated. Code was not rebuilt."
  echo "Site: https://${app_name}.azurewebsites.net"
  exit 0
fi

if ! command -v zip >/dev/null 2>&1; then
  echo "Install zip first (for example: sudo apt-get install zip)." >&2
  exit 1
fi

echo "Installing, testing, and building..."
npm ci
npm test
npm run build
bash scripts/pack-standalone.sh

rm -f deploy.zip
(cd deploy && zip -qr ../deploy.zip .)

echo "Uploading the build..."
az webapp deploy \
  --resource-group "$group" \
  --name "$app_name" \
  --src-path deploy.zip \
  --type zip \
  --output none

echo
echo "Deployed."
echo "Site: https://${app_name}.azurewebsites.net"
echo "On the Free plan the first request can take a minute while the app wakes up and creates the database."
