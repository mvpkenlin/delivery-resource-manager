# Prime Amigos Delivery Resource Manager

A small desk for Ken Lin to see who can deliver consulting work and who can teach a class. It keeps people, the course catalog, projects, training classes, and the assignment calendar in one place.

The app is English. The wording lives in one file so Traditional Chinese can be added later without hunting through the screens.

## Run it locally

You need Node.js 22 or newer.

```bash
git clone https://github.com/mvpkenlin/delivery-resource-manager.git
cd delivery-resource-manager
npm install
npm run dev
```

Open [http://127.0.0.1:4721](http://127.0.0.1:4721).

The first launch creates `data/prime-amigos.sqlite` and fills it with sample data. That file is not committed. Your edits stay in it across restarts.

To put the file somewhere else, set `DATABASE_PATH` to the full file path, or `DATA_DIR` to a folder. Azure uses `DATABASE_PATH=/home/data/prime-amigos.sqlite` so deploys do not wipe it.

Other commands:

```bash
npm test          # conflict and availability rules
npm run lint
npm run build
npm start         # production server. Uses PORT if set, otherwise 4721
```

To throw away your edits and load the sample roster again, use **Reset sample data** on any page, or delete `data/prime-amigos.sqlite` and restart.

## What you can do

- **People.** Add, edit, and remove consultants and trainers. Each person has a role, email, notes, an initials avatar (or a photo URL), skills with a level from 1 to 5, certifications, the courses they are signed off to teach, days they are away, and a development plan.
- **Catalog.** Courses (code, title, days, required skills, related certificate codes) and the skill list.
- **Projects and classes.** Engagements have a type, client, dates, on-site / online / hybrid, a status, and optional required skills. A class can point at a course.
- **Schedule.** Week and month. Assign someone for a date range. The desk warns, and still lets you save, when they are already booked, when the dates hit leave, or when a class is one they are not qualified to teach.
- **Who's free?** Pick dates and, if you need one, a skill or a course. People who match and are clear show first. Qualified people who are booked or away are listed with the reason.
- **Dashboard.** Coming up, overdue study items, certificates that have expired or expire within 90 days, and how full each person's month is.

Overdue means the target date is before today and the item is still Not started, In progress, or Exam booked. Passed and failed are finished, so they are not marked overdue.

## Sample story

The roster mixes the four people named on the public Prime Amigos site (Ken Lin, Leslie Yeung, Bernard Ling, Matt Duckworth) with four fictional colleagues. A few bookings are awkward on purpose:

- Ken teaches the AB-900 public class on a day he is also on the Lan Kwai Chambers project.
- Leslie's SC-300 class overlaps her annual leave.
- Matt's Sydney sprint overlaps two days he is marked out of office.
- Oscar is assigned to AI-103, which he is not signed off to teach. Who's free for that course on those dates should show Ken.

## How the code is laid out

```
src/app/(desk)/          screens. One folder per area.
src/components/          shared layout, forms, and the calendar.
src/components/ui/       buttons, inputs, dialogs (shadcn/ui).
src/lib/scheduling.ts    date overlap, clashes, who's free, utilization.
src/lib/db/              SQLite: tables, seed data, reads, writes.
src/lib/actions.ts       form handlers. The screens post here.
src/lib/i18n/en.ts       every sentence the UI shows.
src/lib/auth.ts          who is "signed in". No real sign-in yet.
infra/                   Azure plan and Web App (Bicep). Edit main.bicepparam.
scripts/deploy-azure.sh  one-shot create and deploy.
.github/workflows/       deploy to Azure on push to main.
tests/scheduling.test.ts the rules, without the database.
```

A request works like this:

1. The browser asks for a page, or submits a form.
2. A server component in `src/app` reads SQLite through `src/lib/db/queries.ts`.
3. Clash checks call `src/lib/scheduling.ts`. Those functions do not know about the database, which is why the tests can call them directly.
4. A form posts to a function in `src/lib/actions.ts`, which writes through `src/lib/db/mutations.ts` and reloads the page.

Dates are stored as `YYYY-MM-DD`. A range includes both ends: a class that ends on Friday overlaps a leave day that starts on Friday. A booking that starts the next day does not overlap.

"Qualified to teach" is an explicit list on the person. Holding the exam is not the same thing, and the certificate codes on a course are notes for the catalog. They do not qualify anyone by themselves.

Utilization counts weekdays in the current month. A weekend booking does not fill the bar. Two bookings on the same weekday count once toward the percentage and are also flagged as double-booked.

## Adding Traditional Chinese later

1. Copy `src/lib/i18n/en.ts` to `src/lib/i18n/zh-Hant.ts`.
2. Translate the strings. Keep the function shapes (`(name) => ...`) the same.
3. In `src/lib/i18n/index.ts`, export the new catalog as `copy`.
4. Set `locale` to `zh-Hant`. The `<html lang>` attribute follows that value.
5. Date formatting uses `en-HK` in `src/lib/format.ts`. Change `LOCALE` there when the language changes.

## Adding Microsoft Entra ID sign-in later

v1 has no login inside the app. `getCurrentUser()` in `src/lib/auth.ts` always returns Ken, and the sidebar says it is a local demo.

On Azure, turn on App Service Authentication (Easy Auth) first. That asks for a Microsoft account before any page loads, and it does not need a code change. The steps are in [Deploy to Azure](#deploy-to-azure). The name shown inside the app stays Ken until you change `getCurrentUser()`.

To show the real person inside the app later:

1. Register an app registration in Entra ID. Redirect URI: `{origin}/api/auth/callback/microsoft-entra-id`
2. Add Auth.js (`next-auth`) with the Microsoft Entra ID provider.
3. Store `AUTH_SECRET`, `AUTH_MICROSOFT_ENTRA_ID_ID`, and `AUTH_MICROSOFT_ENTRA_ID_SECRET` in the environment. Do not put secrets in source.
4. Replace `getCurrentUser()` with the real session. Gate `src/app/(desk)/layout.tsx`.
5. Optional: match the signed-in email to a row in `people` for "my week".

## Deploy to Azure

The hosted app is a Linux Web App on App Service, Node 22. The plan defaults to **F1 (Free)**. The SQLite file is stored at `/home/data/prime-amigos.sqlite`, which App Service keeps across deploys and restarts. The first request on an empty file loads the sample roster, same as on your laptop.

You need:

- An Azure subscription. A free account is enough for F1.
- [Azure CLI](https://learn.microsoft.com/cli/azure/install-azure-cli) (`az`) and `az login` once.
- Node.js 22 or newer, and `zip` (GitHub's runners already have it).
- This repo on GitHub if you want every push to `main` to deploy.

### 1. Pick a name

Open `infra/main.bicepparam`. `appName` becomes the public address:

`https://prime-amigos-delivery.azurewebsites.net`

Azure web app names are global. If that one is taken, change `appName`. Use letters, numbers, and hyphens, 2 to 34 characters. `location` is `eastasia` (Hong Kong). Leave `skuName` as `F1` until you know you need it awake.

### 2. Deploy once from your machine

```bash
az login
chmod +x scripts/deploy-azure.sh scripts/pack-standalone.sh
./scripts/deploy-azure.sh
```

That command creates a resource group named `rg-<appName>`, the App Service plan, the Web App, then builds the app and uploads it. The first open of the site can take a minute on F1 while the process wakes and creates the database.

To choose the resource group name yourself:

```bash
RESOURCE_GROUP=rg-prime-amigos ./scripts/deploy-azure.sh
```

### 3. What F1 will and will not do

F1 costs nothing. It also sleeps after about 20 minutes with no visitors, allows about 60 CPU minutes per day, and then stops until the next day. It cannot use Always On. That is fine for trying the desk. It is a poor fit if the team has it open all day.

### 4. Move from F1 to B1

1. In `infra/main.bicepparam`, set `param skuName = 'B1'`.
2. Run `./scripts/deploy-azure.sh --infra-only`.

B1 supports Always On, and the template turns it on for every SKU except F1. You do not edit the app. Other sizes you can type there: `B2`, `B3`, `S1`, `S2`, `S3`, `P0v3`, `P1v3`, `P2v3`, `P3v3`, `P1v2`, `P2v2`, `P3v2`. To add another, put it in the `@allowed` list and in `skuTiers` in `infra/main.bicep`.

The database file stays where it is. Changing the plan does not wipe `/home`.

### 5. Deploy on every push to main

Recommended: OpenID Connect. GitHub gets a short-lived token. You do not paste a password into GitHub.

Do this once, after the first deploy. The subscription id is yours (`az account show --query id -o tsv`). The GitHub repository in the credential below is this one.

```bash
APP_ID=$(az ad app create --display-name prime-amigos-delivery-github --query appId -o tsv)
az ad sp create --id "$APP_ID"
SUBSCRIPTION_ID=$(az account show --query id -o tsv)
TENANT_ID=$(az account show --query tenantId -o tsv)
GROUP="rg-prime-amigos-delivery"   # or rg-<your appName>

az role assignment create \
  --role contributor \
  --assignee "$APP_ID" \
  --scope "/subscriptions/$SUBSCRIPTION_ID/resourceGroups/$GROUP"

az ad app federated-credential create --id "$APP_ID" --parameters '{
  "name": "github-main",
  "issuer": "https://token.actions.githubusercontent.com",
  "subject": "repo:mvpkenlin/delivery-resource-manager:ref:refs/heads/main",
  "audiences": ["api://AzureADTokenExchange"]
}'

echo "AZURE_CLIENT_ID=$APP_ID"
echo "AZURE_TENANT_ID=$TENANT_ID"
echo "AZURE_SUBSCRIPTION_ID=$SUBSCRIPTION_ID"
```

In GitHub: **Settings → Secrets and variables → Actions → New repository secret**. Add `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, and `AZURE_SUBSCRIPTION_ID` with those values.

The workflow does not create the resource group or the plan. Run the script above once so the Web App exists. After that, `.github/workflows/azure-deploy.yml` runs the tests, builds, and deploys on every push to `main`. You can also run it by hand from the Actions tab. If the role assignment says the principal does not exist, wait a minute and run that one command again.

Publish profile (simpler, weaker): in the Azure portal open the Web App and choose **Download publish profile**. In GitHub, create a secret named `AZURE_WEBAPP_PUBLISH_PROFILE` and paste the whole XML file. Then follow the comment at the top of the workflow file: remove the OIDC login step and pass `publish-profile` into `azure/webapps-deploy`. That XML is a password. Prefer OIDC. You can also print the XML with:

```bash
az webapp deployment list-publishing-profiles \
  --resource-group rg-prime-amigos-delivery \
  --name prime-amigos-delivery \
  --xml
```

### 6. Require a Microsoft login (Easy Auth)

This sits in front of the site. Anonymous visitors never reach the app. No code change.

In the Azure portal: Web App → **Authentication** → **Add identity provider** → **Microsoft**. Leave the defaults (create a new app registration, require authentication, redirect unsigned users to the Microsoft login). Save.

Or with the CLI, after you have an app registration client id and secret:

```bash
az webapp auth microsoft update \
  --resource-group rg-prime-amigos-delivery \
  --name prime-amigos-delivery \
  --client-id "<application-client-id>" \
  --client-secret "<client-secret>" \
  --issuer "https://login.microsoftonline.com/<tenant-id>/v2.0" \
  --yes
```

People in your tenant can sign in. The sidebar will still say Ken until the in-app session is wired up. That later step is above.

### 7. Rough cost

List prices in US dollars, before tax, and East Asia can differ. Check the [pricing calculator](https://azure.microsoft.com/pricing/calculator/) with region East Asia before you leave F1.

| Plan | About | What you get |
| --- | --- | --- |
| F1 | $0 | Sleeps, 60 CPU minutes a day, one small instance |
| B1 | $13 a month | Stays awake (Always On). The usual next step |
| B2 | $26 a month | Twice the CPU and RAM of B1 |
| S1 | $70 a month | Staging slots and autoscale |
| P0v3 | about $60–80 a month | Newer Premium size. Faster than B1, more than a demo needs |

The SQLite file is tiny. You are paying for the plan, not for a database server.

### 8. If you need a clean database on Azure

Use **Reset sample data** in the app. That rewrites the same file under `/home`. To delete the file yourself, open Advanced Tools (Kudu) for the Web App and remove `/home/data/prime-amigos.sqlite`. The next request creates it and seeds it again.

## Stack

- [Next.js](https://nextjs.org/) (App Router) and React
- TypeScript
- Tailwind CSS and [shadcn/ui](https://ui.shadcn.com/)
- SQLite through [better-sqlite3](https://github.com/WiseLibs/better-sqlite3), one file on disk
- Node's built-in test runner for the scheduling rules

There is no account system and no separate database server.
