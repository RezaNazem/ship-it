#!/usr/bin/env node
/**
 * shipit CLI - Global executable entry point
 * 
 * Installed via: npm install -g shipit
 * Usage: shipit [command] [options]
 * Example: shipit --help, shipit shipit --help, shipit mms -e w53
 */

const { spawnSync } = require("node:child_process");
const path = require("node:path");

const result = spawnSync(
  process.execPath,
  [
    "--experimental-strip-types",
    path.join(__dirname, "..", "src", "index.ts"),
    ...process.argv.slice(2),
  ],
  { stdio: "inherit" }
);

process.exit(result.status || 0);
