import type { NextConfig } from "next";

const config: NextConfig = {
  // The test database on a developer's computer. It loads its own files, so it can't be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default config;
