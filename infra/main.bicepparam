using './main.bicep'

// This is the file to edit.
// The public address is https://<appName>.azurewebsites.net
// If Azure says the name is taken, change it. Letters, numbers, and hyphens only.
param appName = 'prime-amigos-delivery'

// eastasia is Hong Kong.
param location = 'eastasia'

// F1 is free, and it is the default on purpose.
// Limits: no Always On (the site sleeps after about 20 idle minutes),
// 60 CPU minutes per day, then it stops until tomorrow, one small instance.
// Change this to 'B1' when someone needs the site to stay awake.
// Allowed: F1, B1, B2, B3, S1, S2, S3, P0v3, P1v3, P2v3, P3v3, P1v2, P2v2, P3v2.
// After you change it, run: ./scripts/deploy-azure.sh --infra-only
param skuName = 'F1'

// App Service Node stack. Do not write NODE| here.
// 22-lts matches the Node version this repo is built with.
// 24-lts is the newer long-term release. Try a local production build on 24 before switching.
param nodeVersion = '22-lts'
