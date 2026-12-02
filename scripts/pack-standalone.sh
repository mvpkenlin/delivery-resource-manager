#!/usr/bin/env bash
# Copy the Next.js standalone build into ./deploy so Azure can run `node server.js`.
# Run `npm run build` first. This script does not build.

set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

if [[ ! -f .next/standalone/server.js ]]; then
  echo "Missing .next/standalone/server.js. Run npm run build first." >&2
  exit 1
fi

rm -rf deploy
mkdir -p deploy

# -L follows symlinks so the folder still works after it is zipped.
cp -aL .next/standalone/. deploy/
mkdir -p deploy/.next
cp -a .next/static deploy/.next/static

if [[ -d public ]]; then
  cp -a public deploy/public
fi

if ! find deploy/node_modules/better-sqlite3 -name '*.node' -print -quit | grep -q .; then
  echo "Standalone bundle is missing the better-sqlite3 native addon. Copying it in." >&2
  mkdir -p deploy/node_modules
  cp -aL node_modules/better-sqlite3 deploy/node_modules/
fi

if ! find deploy/node_modules/better-sqlite3 -name '*.node' -print -quit | grep -q .; then
  echo "better-sqlite3 still has no compiled .node file. npm rebuild better-sqlite3, then rebuild." >&2
  exit 1
fi

echo "Packed deploy/ (node server.js)."
