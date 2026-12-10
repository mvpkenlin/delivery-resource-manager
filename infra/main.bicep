// Prime Amigos delivery desk on Azure App Service (Linux).
//
// This file is deployed INTO a resource group. It does not create the group.
// scripts/deploy-azure.sh creates the group, then deploys this file.
//
// Ken edits infra/main.bicepparam, not this file, unless a new SKU is needed.
// To add a SKU: put it in `allowed` below and in `skuTiers`.

@description('Globally unique. Becomes https://<appName>.azurewebsites.net. Max 34 characters because the plan name is <appName>-plan.')
@minLength(2)
@maxLength(34)
param appName string

@description('Azure region. eastasia is Hong Kong.')
param location string = 'eastasia'

// F1 is the Free plan.
// - No Always On. The site sleeps after about 20 idle minutes. The next
//   request can take half a minute or more while it wakes.
// - 60 CPU minutes per day. After that the site stops until the next day.
// - About 1 GB of RAM and 1 GB of disk, which is enough for this SQLite file.
// - One instance only. Do not scale out: there is a single database file.
// B1 is the cheapest plan that stays awake. Change skuName in the parameters file.
@description('App Service plan size. F1 is free. B1 stays awake. See the comment above.')
@allowed([
  'F1'
  'B1'
  'B2'
  'B3'
  'S1'
  'S2'
  'S3'
  'P0v3'
  'P1v3'
  'P2v3'
  'P3v3'
  'P1v2'
  'P2v2'
  'P3v2'
])
param skuName string = 'F1'

@description('Node stack without the NODE| prefix. 22-lts matches this repo. 24-lts is the newer LTS once you have built the app on it.')
param nodeVersion string = '22-lts'

@description('Auth.js cookie secret. scripts/deploy-azure.sh generates one when this is empty and the Web App does not already have AUTH_SECRET. Do not commit the value.')
@secure()
param authSecret string = ''

@description('Entra app (client) ID. Empty until you register the app. See docs/AUTH.md.')
param authMicrosoftEntraIdId string = ''

@description('Entra client secret value. Empty until you create one. Do not commit it.')
@secure()
param authMicrosoftEntraIdSecret string = ''

@description('Google OAuth client ID. Empty until you create credentials. See docs/AUTH.md.')
param authGoogleId string = ''

@description('Google OAuth client secret. Empty until you create credentials. Do not commit it.')
@secure()
param authGoogleSecret string = ''

@description('Comma-separated emails that become administrators each time they sign in. Example: ken@contoso.com')
param adminEmails string = ''

@description('Comma-separated Entra tenant IDs. Empty allows every work, school, and personal Microsoft account.')
param authAllowedTenantIds string = ''

// Map a SKU name to the tier Azure expects. Keys match the allowed list.
var skuTiers = {
  F1: 'Free'
  B1: 'Basic'
  B2: 'Basic'
  B3: 'Basic'
  S1: 'Standard'
  S2: 'Standard'
  S3: 'Standard'
  P0v3: 'PremiumV3'
  P1v3: 'PremiumV3'
  P2v3: 'PremiumV3'
  P3v3: 'PremiumV3'
  P1v2: 'PremiumV2'
  P2v2: 'PremiumV2'
  P3v2: 'PremiumV2'
}

var skuTier = skuTiers[skuName]

// Free (and Shared/D1, which this template does not offer) reject alwaysOn: true.
var alwaysOn = skuName != 'F1'

var planName = '${appName}-plan'

resource plan 'Microsoft.Web/serverfarms@2024-11-01' = {
  name: planName
  location: location
  kind: 'linux'
  sku: {
    name: skuName
    tier: skuTier
    // One worker. A second instance would be a second writer on the same SQLite file.
    capacity: 1
  }
  properties: {
    reserved: true // Linux. Without this Azure creates a Windows plan.
  }
}

resource app 'Microsoft.Web/sites@2024-11-01' = {
  name: appName
  location: location
  kind: 'app,linux'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
  }
}

resource siteConfig 'Microsoft.Web/sites/config@2024-11-01' = {
  parent: app
  name: 'web'
  properties: {
    linuxFxVersion: 'NODE|${nodeVersion}'
    alwaysOn: alwaysOn
    // Set HOSTNAME only for the Node process. Azure uses the HOSTNAME app
    // setting for the container, and Next's server.js binds to HOSTNAME.
    // If we left Azure's value, the server would not listen on the port App Service probes.
    appCommandLine: 'HOSTNAME=0.0.0.0 node server.js'
    ftpsState: 'Disabled'
    minTlsVersion: '1.2'
    http20Enabled: true
  }
}

resource appSettings 'Microsoft.Web/sites/config@2024-11-01' = {
  parent: app
  name: 'appsettings'
  properties: {
    // Prebuilt in GitHub Actions or by scripts/deploy-azure.sh. Do not build again on the server.
    SCM_DO_BUILD_DURING_DEPLOYMENT: 'false'
    // Keeps /home mounted. The database file lives there, not in wwwroot.
    WEBSITES_ENABLE_APP_SERVICE_STORAGE: 'true'
    DATABASE_PATH: '/home/data/prime-amigos.sqlite'
    NODE_ENV: 'production'
    NEXT_TELEMETRY_DISABLED: '1'
    // Sign-in. Secrets are parameters so they are not stored in git.
    // The issuer stays on /common/ so one app registration accepts personal
    // Microsoft accounts and work or school accounts. Limit companies with
    // AUTH_ALLOWED_TENANT_IDS, not by changing this issuer.
    AUTH_SECRET: authSecret
    AUTH_TRUST_HOST: 'true'
    AUTH_URL: 'https://${app.properties.defaultHostName}'
    AUTH_MICROSOFT_ENTRA_ID_ID: authMicrosoftEntraIdId
    AUTH_MICROSOFT_ENTRA_ID_SECRET: authMicrosoftEntraIdSecret
    AUTH_MICROSOFT_ENTRA_ID_ISSUER: 'https://login.microsoftonline.com/common/v2.0'
    AUTH_GOOGLE_ID: authGoogleId
    AUTH_GOOGLE_SECRET: authGoogleSecret
    ADMIN_EMAILS: adminEmails
    AUTH_ALLOWED_TENANT_IDS: authAllowedTenantIds
  }
}

output webAppName string = app.name
output webAppUrl string = 'https://${app.properties.defaultHostName}'
output planName string = plan.name
output alwaysOn bool = alwaysOn
output resourceGroupName string = resourceGroup().name
