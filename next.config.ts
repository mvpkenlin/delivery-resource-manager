import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A self-contained folder (.next/standalone) that Azure runs with
  // `node server.js`. It does not need a full node_modules install on the server.
  output: "standalone",
  // The desk reads a SQLite file on every request. Cache Components would
  // try to prerender those pages and could show yesterday's schedule.
  // The native SQLite addon has to stay outside the bundler, and the tracer
  // must still copy its compiled .node file into the standalone folder.
  serverExternalPackages: ["better-sqlite3"],
  outputFileTracingIncludes: {
    "/*": ["./node_modules/better-sqlite3/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
