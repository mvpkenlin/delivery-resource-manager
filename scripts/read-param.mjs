/**
 * Prints one value from infra/main.bicepparam.
 * Usage: node scripts/read-param.mjs appName
 *
 * The parameters file is the place Ken edits. The deploy script and the
 * GitHub workflow read the app name from there so it is not copied into
 * a second config.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const name = process.argv[2];
if (!name) {
  console.error("Usage: node scripts/read-param.mjs <paramName>");
  process.exit(1);
}

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "infra", "main.bicepparam");
const text = fs.readFileSync(file, "utf8");
const match = text.match(new RegExp(String.raw`param\s+${name}\s*=\s*'([^']*)'`));
if (!match) {
  console.error(`Could not find param ${name} in infra/main.bicepparam`);
  process.exit(1);
}

process.stdout.write(match[1]);
