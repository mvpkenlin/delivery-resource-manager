import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The desk reads a SQLite file on every request. Cache Components would
  // try to prerender those pages and could show yesterday's schedule.
  // The native SQLite addon has to stay outside the bundler.
  serverExternalPackages: ["better-sqlite3"],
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
