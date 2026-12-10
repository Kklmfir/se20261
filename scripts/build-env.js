#!/usr/bin/env node
/* ============================================================
   Let Me Cook — .env to browser configuration generator
   ------------------------------------------------------------
   Reads `.env` and rewrites `assets/js/config.js`.

   Usage:
       npm run env:build

   Accepts both generations of Supabase browser keys:

       SUPABASE_PUBLISHABLE_KEY   sb_publishable_...   (preferred)
       SUPABASE_ANON_KEY          eyJhbGciOi...        (legacy)

   Refuses to emit secret credentials. A `sb_secret_...` key or a
   `SUPABASE_SERVICE_ROLE_KEY` / legacy service_role JWT in `.env` is
   reported and never written, because those bypass Row Level Security.
   ============================================================ */
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const ENV_PATH = path.join(ROOT, ".env");
const OUT_PATH = path.join(ROOT, "assets", "js", "config.js");

const DEFAULT_BUCKET = "recipe-images";

/* ---------------------------------------------------------- parsing */

function parseEnv(text) {
  const out = {};
  const commentedOut = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eq = line.indexOf("=");
    if (eq === -1) continue;

    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    // A value that starts with "#" was commented out by mistake, e.g.
    //   SUPABASE_URL= # https://project.supabase.co
    // Reading it as a literal value produced a confusing URL/key rejection
    // further down. Treat it as unset and report it instead.
    if (value.startsWith("#")) {
      commentedOut.push(key);
      continue;
    }

    out[key] = value;
  }
  out.__commentedOut = commentedOut;
  return out;
}

/* ------------------------------------------------------- validation */

/** A value still carrying a template placeholder. */
function isPlaceholder(value) {
  if (!value) return true;
  return (
    /your-project-ref|your-publishable|your-anon|your-legacy|your-secret/i.test(value) ||
    /^<.*>$/.test(value) ||
    value.includes("xxxx")
  );
}

/** Decode the `role` claim from a legacy JWT, or null. */
function jwtRole(value) {
  if (!value || !value.startsWith("eyJ")) return null;
  const parts = value.split(".");
  if (parts.length < 2) return null;
  try {
    // base64url -> base64
    let payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    while (payload.length % 4) payload += "=";
    const json = Buffer.from(payload, "base64").toString("utf8");
    const claims = JSON.parse(json);
    return typeof claims.role === "string" ? claims.role : null;
  } catch (e) {
    return null;
  }
}

/** Credentials that must never reach a browser. */
function isSecret(value) {
  if (!value) return false;
  if (value.startsWith("sb_secret_")) return true;
  // the legacy service_role JWT carries its role base64-encoded in the payload
  return jwtRole(value) === "service_role";
}

/**
 * Normalise the project URL. The REST path, the dashboard URL, and a
 * trailing slash are common mistakes that produce a config which fails
 * only at runtime, so they are repaired or rejected here.
 */
function normaliseUrl(raw) {
  let url = (raw || "").trim();
  const notes = [];
  if (!url) return { url: "", notes };

  const dash = url.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dash) {
    url = "https://" + dash[1] + ".supabase.co";
    notes.push("project URL was a dashboard link; converted to the API endpoint");
  }

  if (!/^https?:\/\//i.test(url)) {
    url = "https://" + url;
    notes.push("project URL had no scheme; prepended https://");
  }
  if (/^http:\/\//i.test(url)) {
    url = url.replace(/^http:\/\//i, "https://");
    notes.push("project URL used http; changed to https");
  }

  url = url.replace(/\/+$/, "");
  if (/\/(rest|auth|storage)\/v1$/.test(url)) {
    url = url.replace(/\/(rest|auth|storage)\/v1$/, "");
    notes.push("project URL included an API path; trimmed to the base endpoint");
  }

  if (url && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) {
    notes.push("project URL does not match https://<ref>.supabase.co — got " + url);
  }

  return { url, notes };
}

function keyKind(value) {
  if (!value) return "empty";
  if (value.startsWith("sb_publishable_")) return "publishable";
  if (value.startsWith("sb_secret_")) return "secret";
  if (value.startsWith("eyJ")) return "legacy-jwt";
  return "unknown";
}

/* ------------------------------------------------------------ output */

function renderConfig(cfg) {
  return [
    "/* ============================================================",
    "   Let Me Cook — browser configuration",
    "   ------------------------------------------------------------",
    "   GENERATED FILE — do not edit by hand.",
    "",
    "   Source of truth: `.env` (git-ignored), created from `.env.example`.",
    "   Regenerate after changing credentials:",
    "",
    "       npm run env:build",
    "",
    "   Why this file can be committed: the Supabase browser key is a",
    "   public credential by design, whether it is a `sb_publishable_`",
    "   key or the legacy `anon` JWT. Every read and write it permits",
    "   is restricted by Row Level Security as defined in `schema.sql`.",
    "",
    "   Secret credentials — `sb_secret_` keys and the legacy",
    "   `service_role` JWT — bypass row-level security entirely and",
    "   must never appear in this file or anywhere a browser can read.",
    "",
    "   With blank values the application runs in demo mode using local",
    "   sample data, so the UI is fully usable before Supabase has been",
    "   provisioned.",
    "   ============================================================ */",
    "window.LMC_CONFIG = {",
    "  SUPABASE_URL: " + JSON.stringify(cfg.url) + ",",
    "  SUPABASE_ANON_KEY: " + JSON.stringify(cfg.key) + ",",
    "  STORAGE_BUCKET: " + JSON.stringify(cfg.bucket) + ",",
    "  HCAPTCHA_SITE_KEY: " + JSON.stringify(cfg.captcha || "") + ",",
    "};",
    "",
  ].join("\n");
}

/* -------------------------------------------------------------- main */

function main() {
  if (!fs.existsSync(ENV_PATH)) {
    console.error("error: .env not found.");
    console.error("       copy the template first:  cp .env.example .env");
    process.exitCode = 1;
    return;
  }

  const env = parseEnv(fs.readFileSync(ENV_PATH, "utf8"));
  const problems = [];
  const warnings = [];

  /* ---- project URL ---- */
  const rawUrl = (env.SUPABASE_URL || "").trim();
  const urlResult = normaliseUrl(rawUrl);
  let url = urlResult.url;
  urlResult.notes.forEach(function (n) { warnings.push(n); });

  if (!rawUrl) {
    problems.push("SUPABASE_URL is missing; add it to .env");
    url = "";
  } else if (isPlaceholder(url)) {
    url = "";
    warnings.push("SUPABASE_URL is still the template placeholder");
  }

  /* ---- browser key ---- */
  const publishable = env.SUPABASE_PUBLISHABLE_KEY || "";
  const legacy = env.SUPABASE_ANON_KEY || "";
  let key = "";
  let usedKind = "none";

  if (publishable && !isPlaceholder(publishable)) {
    key = publishable.trim();
    usedKind = "publishable";
    if (legacy && !isPlaceholder(legacy)) {
      warnings.push("both SUPABASE_PUBLISHABLE_KEY and SUPABASE_ANON_KEY are set; using the publishable key");
    }
  } else if (legacy && !isPlaceholder(legacy)) {
    key = legacy.trim();
    usedKind = "legacy anon (deprecated, retires early 2027)";
  }

  if (isSecret(key)) {
    problems.push(
      "the supplied browser key is a SECRET credential (sb_secret_ or service_role); " +
      "it bypasses Row Level Security and was not written. Use the publishable key."
    );
    key = "";
    usedKind = "rejected secret";
  }

  ["SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY"].forEach(function (name) {
    if (isSecret(env[name])) {
      warnings.push(name + " found in .env and intentionally NOT written (bypasses Row Level Security)");
    }
  });

  if (key && keyKind(key) === "unknown") {
    problems.push("the browser key format is not recognised (expected sb_publishable_... or a legacy eyJ... JWT); not written");
    key = "";
    usedKind = "rejected format";
  }

  if (!key && isPlaceholder(publishable) && !legacy) {
    warnings.push("no browser key supplied; the app will stay in demo mode");
  }

  /* ---- bucket ---- */
  const bucket = env.SUPABASE_STORAGE_BUCKET || DEFAULT_BUCKET;

  /* ---- hCaptcha site key (optional) ---- */
  /* The site key is public by design and safe in a browser. The matching
     SECRET key belongs in Supabase -> Authentication -> Settings -> Captcha
     and must never be placed in .env or this config. */
  let captcha = (env.HCAPTCHA_SITE_KEY || "").trim();
  if (/your-?site-?key|xxxx/i.test(captcha) || /^<.*>$/.test(captcha)) {
    warnings.push("HCAPTCHA_SITE_KEY is still the template placeholder");
    captcha = "";
  }
  if (captcha && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(captcha)) {
    warnings.push("HCAPTCHA_SITE_KEY does not look like a hCaptcha site key (UUID)");
  }

  /* ---- report ---- */
  if (env.__commentedOut && env.__commentedOut.length) {
    problems.push(
      "these .env values are commented out after the '=' sign: " +
        env.__commentedOut.join(", ") +
        " — remove the leading '#' or comment out the whole line"
    );
  }
  warnings.forEach(function (w) { console.warn("warning: " + w); });
  problems.forEach(function (p) { console.error("error:   " + p); });

  const usable = Boolean(url && key);
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(
    OUT_PATH,
    renderConfig({
      url: usable ? url : "",
      key: usable ? key : "",
      bucket: bucket,
      captcha: captcha,
    }),
    "utf8"
  );

  const mode = usable ? "supabase" : "demo";
  console.log("wrote " + path.relative(ROOT, OUT_PATH) + "  (mode: " + mode + ", key: " + usedKind + ")");
  console.log("       captcha: " + (captcha ? "enabled" : "off (no HCAPTCHA_SITE_KEY)"));
  if (!usable) {
    console.log("       the application will start in demo mode until the values above are fixed");
  }

  if (problems.length) process.exitCode = 1;
}

main();
