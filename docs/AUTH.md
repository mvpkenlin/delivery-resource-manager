# Sign-in and access

People sign in inside the app. There are three ways:

- A **personal Microsoft account** (outlook.com, hotmail.com, live.com, and the same accounts in the Microsoft login window).
- A **work or school account** (Microsoft Entra ID).
- A **Google account** (Gmail or Google Workspace).

After the first sign-in, an administrator decides what each person can open. **View** can look. **Edit** can change. **No access** hides that module. Administrators can open and change everything, and they can open **Users & Access**.

You do **not** turn on App Service Authentication (Easy Auth). That is a second login in front of the site. It blocks the redirect this app needs. If that blade is already on, the last section of this page tells you how to turn it off.

You can ignore this whole page until you want a real login. On your own computer, `npm run dev` shows a development sign-in. See [Run it on your computer first](#1-run-it-on-your-computer-first).

## The values, in one list

| Name | What it is | Example |
| --- | --- | --- |
| `AUTH_SECRET` | A long random password for the sign-in cookie. Not a Microsoft or Google secret. | Generated. Do not invent a short one. |
| `AUTH_URL` | The address people type in the browser, with no path on the end. | `http://localhost:4721` or `https://prime-amigos-delivery.azurewebsites.net` |
| `AUTH_TRUST_HOST` | Always `true` for this app. | `true` |
| `AUTH_MICROSOFT_ENTRA_ID_ID` | Application (client) ID from the Entra app registration. | A GUID |
| `AUTH_MICROSOFT_ENTRA_ID_SECRET` | The client **secret value** from that app. Not the secret ID. | A long string |
| `AUTH_MICROSOFT_ENTRA_ID_ISSUER` | Leave this as the common address below. | `https://login.microsoftonline.com/common/v2.0` |
| `AUTH_GOOGLE_ID` | Google OAuth client ID | Ends in `.apps.googleusercontent.com` |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret | A string from Google |
| `ADMIN_EMAILS` | Emails that become administrators when they sign in. Commas between them. | `ken.lin@primeamigos.com` |
| `AUTH_ALLOWED_TENANT_IDS` | Optional. Which Microsoft organizations may sign in. Empty means all of them, including personal accounts. | Your Directory (tenant) ID |

The issuer stays on `common`. That one setting is what lets personal Microsoft accounts and work accounts use the same app registration. To keep a stranger's company out, fill in `AUTH_ALLOWED_TENANT_IDS`. Do not swap `common` for your tenant id, or personal accounts stop working.

Personal Microsoft accounts belong to this tenant id:

`9188040d-6c67-4c5b-b112-36a304b66dad`

If you allow only your company tenant, add that id as well when you still want outlook.com / hotmail.com / live.com to work.

## 1. Run it on your computer first

You do not need an Azure app or a Google client for this.

```bash
npm install
npm run dev
```

Open [http://localhost:4721](http://localhost:4721).

You should see **Development sign-in**. It is labelled as development. It exists only while `npm run dev` is running and Microsoft and Google are both still blank. It is not present when the app runs in production (`npm start`, or the Azure site).

- **Sign in as dev admin** opens the whole desk, including **Users & Access**.
- **Sign in as dev viewer** can open every module and cannot save changes.

Sign out is on the account row in the sidebar (your name, email, and **Sign out**).

When you are ready for a real account, keep going. The development buttons disappear as soon as either Microsoft or Google has both an id and a secret in `.env.local`.

## 2. Make a local file for the secrets

In the project folder, copy the example file:

```bash
cp .env.example .env.local
```

`.env.local` stays on your machine. Git does not commit it.

Generate a secret and paste it as `AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Set `ADMIN_EMAILS` to the email you will actually click on the Microsoft or Google screen. If you will use a work account, use that work email. If you will use Gmail, use that Gmail address. The match ignores capital letters.

Leave the Microsoft and Google lines blank until the next sections give you the values. Save the file. Restart `npm run dev` after you change it (Ctrl+C, then `npm run dev` again).

## 3. Register the Microsoft app

You need to be signed into the [Azure portal](https://portal.azure.com) as a user who can create app registrations. A Global Admin can do this.

The same app is used on your laptop and on the Azure website. You do not create two apps.

### 3.1 Create the registration

1. In the portal search box, type **App registrations** and open it.
2. Click **New registration**.
3. Name: `Prime Amigos Delivery`.
4. Supported account types: **Accounts in any organizational directory (Any Microsoft Entra ID tenant - Multitenant) and personal Microsoft accounts (e.g. Skype, Xbox)**.
   This is the option that includes work accounts and outlook.com / hotmail.com / live.com. The other options are too narrow.
5. Redirect URI: choose platform **Web**. Paste this for your laptop:

   `http://localhost:4721/api/auth/callback/microsoft-entra-id`

6. Click **Register**.

### 3.2 Copy the client ID

On the app's **Overview** page, copy **Application (client) ID**. Put it in `.env.local` as `AUTH_MICROSOFT_ENTRA_ID_ID`.

Leave **Directory (tenant) ID** for later only if you want to restrict organizations. Do not put the tenant id into the issuer.

### 3.3 Add the other redirect URIs

1. Open **Authentication**.
2. Under **Web**, click **Add URI** and add:

   `http://127.0.0.1:4721/api/auth/callback/microsoft-entra-id`

   `https://prime-amigos-delivery.azurewebsites.net/api/auth/callback/microsoft-entra-id`

   If you changed `appName` in `infra/main.bicepparam`, use that name instead of `prime-amigos-delivery`. The address is `https://<appName>.azurewebsites.net/api/auth/callback/microsoft-entra-id`.

3. Leave **Access tokens** and **ID tokens** (implicit grant) **unchecked**. This app uses the normal web sign-in, not the old implicit flow.
4. Leave **Allow public client flows** on **No**.
5. Click **Save**.

### 3.4 Create the client secret

1. Open **Certificates & secrets**.
2. **Client secrets** → **New client secret**.
3. Description: `delivery-desk`. Pick an expiry you will remember (24 months is fine). Add.
4. Copy the **Value** column immediately. The portal hides it when you leave the page. The **Secret ID** is not the secret.
5. Put that value in `.env.local` as `AUTH_MICROSOFT_ENTRA_ID_SECRET`.

### 3.5 Ask for the email

1. Open **Token configuration**.
2. **Add optional claim** → token type **ID** → check **email** → Add.
3. If it asks to turn on the Microsoft Graph email permission, agree.

The app also requests the `email` scope. This step covers work accounts that would otherwise sign in with no email address. Without an email, the desk cannot store the person or match `ADMIN_EMAILS`.

### 3.6 Check the issuer line

In `.env.local`, this line should still say:

```
AUTH_MICROSOFT_ENTRA_ID_ISSUER=https://login.microsoftonline.com/common/v2.0
```

Restart `npm run dev`. Open [http://localhost:4721](http://localhost:4721) (use `localhost`, not `127.0.0.1`, the first time). Click **Continue with Microsoft** and sign in with the account whose email is in `ADMIN_EMAILS`.

You should land on the desk, and **Users & Access** should be in the sidebar. If you land on **Waiting for access**, the email Microsoft sent does not match `ADMIN_EMAILS`. Sign out, fix the email in `.env.local`, restart, and sign in again.

## 4. Create the Google client

Skip this if you only want Microsoft. The desk works with either button, or both.

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Create a project, or pick one you already use. The name can be `Prime Amigos Delivery`.
3. Open **APIs & Services** → **OAuth consent screen**.
   - User type: **External** (this allows Gmail, not only accounts inside a Google Workspace).
   - App name: `Prime Amigos Delivery`.
   - User support email: your email.
   - Developer contact: your email.
   - Save.
4. While the app is in **Testing**, only people you list can sign in. Open **Audience** (or **Test users**) and add each Gmail address, including yours.
5. Open **APIs & Services** → **Credentials** → **Create credentials** → **OAuth client ID**.
6. Application type: **Web application**. Name: `Prime Amigos Delivery`.
7. **Authorized JavaScript origins**:

   `http://localhost:4721`

   `https://prime-amigos-delivery.azurewebsites.net`

8. **Authorized redirect URIs**:

   `http://localhost:4721/api/auth/callback/google`

   `http://127.0.0.1:4721/api/auth/callback/google`

   `https://prime-amigos-delivery.azurewebsites.net/api/auth/callback/google`

   Change the Azure host if your `appName` is different.

9. Create. Copy the **Client ID** into `AUTH_GOOGLE_ID` and the **Client secret** into `AUTH_GOOGLE_SECRET`.
10. Restart `npm run dev`. **Continue with Google** should appear.

If your Gmail address is the one in `ADMIN_EMAILS`, that sign-in is an administrator too.

## 5. Put the same values on Azure

The website is still the Linux Web App from the README. The plan stays **F1** unless you change it yourself.

Sign-in will not work on the public site until these settings exist there. A blank `AUTH_SECRET` in production shows a setup message instead of a development login.

### 5.1 From your machine (this keeps secrets out of git)

From the project folder, with `az login` already done:

```bash
export AUTH_SECRET="paste-the-same-secret-as-.env.local"
export AUTH_MICROSOFT_ENTRA_ID_ID="paste-the-application-client-id"
export AUTH_MICROSOFT_ENTRA_ID_SECRET="paste-the-secret-value"
export AUTH_GOOGLE_ID="paste-the-google-client-id"
export AUTH_GOOGLE_SECRET="paste-the-google-client-secret"
export ADMIN_EMAILS="ken.lin@primeamigos.com"
# Optional. Leave unset to allow every Microsoft account.
# export AUTH_ALLOWED_TENANT_IDS="your-tenant-id,9188040d-6c67-4c5b-b112-36a304b66dad"

./scripts/deploy-azure.sh --infra-only
```

You can omit any `export` you are not ready to set. The script keeps the value already stored on the Web App. The first time `AUTH_SECRET` is missing, the script generates one and does not print it. Use the same secret locally and on Azure if you want to understand the cookie, but they can also differ. A different secret only signs everyone out.

`--infra-only` updates the plan and the settings. It does not rebuild the app. Use `./scripts/deploy-azure.sh` with no flag when you also want to upload the code.

The script sets:

- `AUTH_URL` to `https://<appName>.azurewebsites.net`
- `AUTH_TRUST_HOST` to `true`
- `AUTH_MICROSOFT_ENTRA_ID_ISSUER` to the common address

### 5.2 From the Azure portal

If you would rather click:

1. Open the Web App → **Environment variables** (older portals call this **Configuration** → **Application settings**).
2. Add each name from the table at the top. Secrets are the values, not the names.
3. Apply / Save. The site restarts. On F1 the next open can take a minute.

Do this instead of the script, or after it. A later `./scripts/deploy-azure.sh` keeps portal values unless you exported a new one in the terminal.

### 5.3 From GitHub Actions (optional)

The deploy workflow does not need these secrets to ship code. If you add them, each deploy refreshes the Web App settings. In the GitHub repo: **Settings → Secrets and variables → Actions → New repository secret**. Use the same names: `AUTH_SECRET`, `AUTH_MICROSOFT_ENTRA_ID_ID`, `AUTH_MICROSOFT_ENTRA_ID_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ADMIN_EMAILS`, `AUTH_ALLOWED_TENANT_IDS`.

If a secret is not in GitHub, the workflow leaves the current Web App value alone. It still fills `AUTH_URL`, `AUTH_TRUST_HOST`, and the common issuer. If `AUTH_SECRET` was never set, the workflow generates one and does not print it.

## 6. Make yourself an administrator

1. Put your sign-in email in `ADMIN_EMAILS` locally and on Azure. One email is enough. Several emails are separated by commas.
2. Sign in with that account (Microsoft or Google).
3. Open **Users & Access**.

That email is promoted again on every sign-in. To stop that, remove it from `ADMIN_EMAILS` and restart or redeploy the setting. Then you can turn Admin off on the Users & Access page. You cannot turn off or disable the last administrator. Add another admin first.

Someone who is not in `ADMIN_EMAILS` can still sign in. Their first visit shows **Waiting for access**. They see their name and **Sign out**, and nothing else, until you give them a module.

## 7. Give someone else access

1. Ask them to open the site and sign in once. They will see **Waiting for access**. That creates their row.
2. You open **Users & Access**.
3. Find them. Set each module to **No access**, **View**, or **Edit**.
4. Click **Save access**.

What the modules are:

| Module | What it covers |
| --- | --- |
| Dashboard | The today page |
| People | Profiles, skills on a person, certificates, leave, development plans |
| Skills & courses | The catalog |
| Projects | Consulting engagements |
| Training classes | Classes. Projects and classes share one screen. Each still has its own level. |
| Schedule | The calendar, and assigning or removing someone on an engagement |
| Who's free? | The finder |

**Edit** on Schedule is what lets someone assign a person. **Edit** on Projects or Training classes is what lets them change that engagement. An administrator does not need those boxes ticked. Admin already includes every module. The boxes are what remains if you turn Admin off.

**Disabled** blocks the account even if they are an admin. They see a short "turned off" page and can sign out.

Changes apply on their next click. They do not have to sign in again. The bottom of the page keeps a short log of who changed what.

**Reset sample data** and **This is my own data** are on the green sample banner, and only an administrator sees those buttons.

## 8. Do not turn on Easy Auth

App Service has a menu called **Authentication**. Leave it off.

Easy Auth asks for a Microsoft login before this app runs. The sign-in buttons in the app then never complete, because Microsoft redirects to a page Easy Auth swallowed.

If it is already on:

1. Web App → **Authentication**.
2. Remove the identity provider, or set unauthenticated access to allow anonymous requests.
3. Save.

The in-app sign-in on this page is the one to use. It is the only one that knows about Google, module access, and the waiting page.

## When something fails

**The Microsoft or Google page says the redirect URI does not match.**  
The address in the browser must be one you registered, character for character. `localhost` and `127.0.0.1` are different. `http` and `https` are different. Open `http://localhost:4721` locally. On Azure the URI must be `https://<appName>.azurewebsites.net/api/auth/callback/microsoft-entra-id` or `.../callback/google`.

**Microsoft says the client secret is invalid.**  
You copied the Secret ID, or the secret expired. Create a new client secret, copy the **Value**, and update `AUTH_MICROSOFT_ENTRA_ID_SECRET` in `.env.local` and on the Web App.

**A work account signs in and comes back to an error about email.**  
Do section 3.5 again (optional ID token claim `email`), then try once more.

**A personal Microsoft account is refused, and the message talks about an allowed organization.**  
`AUTH_ALLOWED_TENANT_IDS` is set and does not include `9188040d-6c67-4c5b-b112-36a304b66dad`. Add it, or clear the setting to allow every tenant.

**Google says the app is in testing.**  
Add that Gmail address as a test user on the OAuth consent screen, or publish the consent screen.

**You are signed in but the sidebar has no Users & Access.**  
`ADMIN_EMAILS` does not match the email on the account menu. Fix the setting, restart locally or save the Azure setting, sign out, and sign in again.

**The Azure site has no development buttons.**  
That is correct. Production never shows them. Use Microsoft or Google, and set `AUTH_SECRET` first.
