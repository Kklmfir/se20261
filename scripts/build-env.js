#!/usr/bin/env node
/* ============================================================
   Let Me Cook — .env to browser config generator
   ------------------------------------------------------------
   Reads `.env` and rewrites `assets/js/config.js`.

   Usage:
       npm run env:build

   The emitted file contains only browser-safe values. A
   `SUPABASE_SERVICE_ROLE_KEY` in `.env` is detected and reported
   but never written, because that key bypasses Row Level
   Security and must stay server-side.
   ============================================================ */
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const ENV_PATH = path.join(ROOT, ".env");
const OUT_PATH = path.join(ROOT, "assets", "js", "config.js");

const DEFAULT_BUCKET = "recipe-images";

function parseEnv(text) {
  const out = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eq = line.indexOf("=");
    if (eq === -1) continue;

    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();

    // strip matching surrounding quotes
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

function isPlaceholder(value) {
  if (!value) return true;
  return (
    /your-project-ref|your-anon-public-key|^<.*>$/.test(value) ||
    value.includes("xxxx")
  );
}

function main() {
  if (!fs.existsSync(ENV_PATH)) {
    console.error("error: .env not found.");
    console.error("       copy the template first:  cp .env.example .env");
    process.exitCode = 1;
    return;
  }

  const env = parseEnv(fs.readFileSync(ENV_PATH, "utf8"));

  if (env.SUPABASE_SERVICE_ROLE_KEY) {
    console.warn(
      "warning: SUPABASE_SERVICE_ROLE_KEY found in .env and intentionally NOT written to config.js.\n" +
      "         That key bypasses Row Level Security and must never reach the browser."
    );
  }

  const url = env.SUPABASE_URL || "";
  const anon = env.SUPABASE_ANON_KEY || "";
  const bucket = env.SUPABASE_STORAGE_BUCKET || DEFAULT_BUCKET;

  if (isPlaceholder(url) || isPlaceholder(anon)) {
    console.warn(
      "warning: SUPABASE_URL and/or SUPABASE_ANON_KEY still look like placeholders.\n" +
      "         config.js will be written blank, so the app stays in demo mode."
    );
  }

  const body = `/* ============================================================
   Let Me Cook — browser configuration
   ------------------------------------------------------------
   GENERATED FILE — do not edit by hand.

   Source of truth: \`.env\` (git-ignored), created from \`.env.example\`.
   Regenerate after changing credentials:

       npm run env:build

   Why this file can be committed: the Supabase anon key is a
   public, browser-scoped credential by design. Every read and
   write it permits is restricted by Row Level Security in
   \`schema.sql\`. The \`service_role\` key bypasses RLS and must
   never appear here — see \`.env.example\`.

   With blank values the application runs in demo mode using
   local sample data, so the UI is fully usable before Supabase
   has been provisioned.
   ============================================================ */
window.LMC_CONFIG = {
  SUPABASE_URL: ${JSON.stringify(isPlaceholder(url) ? "" : url)},
  SUPABASE_ANON_KEY: ${JSON.stringify(isPlaceholder(anon) ? "" : anon)},
  STORAGE_BUCKET: ${JSON.stringify(bucket)},
};
`;

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, body, "utf8");

  const mode = isPlaceholder(url) || isPlaceholder(anon) ? "demo" : "supabase";
  console.log(`wrote ${path.relative(ROOT, OUT_PATH)}  (mode: ${mode})`);
}

main();
