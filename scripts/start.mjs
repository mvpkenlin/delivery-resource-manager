/**
 * Local production start (`npm start`).
 *
 * Listens on PORT if it is set, otherwise 4721. Azure does not use this
 * file. App Service runs the standalone build with `node server.js`, which
 * reads PORT itself. See scripts/pack-standalone.sh.
 */

import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const port = process.env.PORT || "4721";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");

const child = spawn(
  process.execPath,
  [nextBin, "start", "--hostname", "0.0.0.0", "--port", String(port)],
  { stdio: "inherit", cwd: root },
);

child.on("exit", (code) => process.exit(code ?? 1));
