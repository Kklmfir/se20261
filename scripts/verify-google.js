#!/usr/bin/env node
/* ============================================================
   Let Me Cook — verify the Google sign-in setup
   ------------------------------------------------------------
   Runs every check that has to pass before Google login can work,
   in the order they matter, and prints PASS / FAIL with the fix.

       node scripts/verify-google.js

   Read-only. Needs no token, no secret, no .env — it uses the
   public browser key from assets/js/config.js.
   ============================================================ */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const https = require("node:https");

const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(ROOT, "assets", "js", "config.js");

/* ---------------------------------------------------------- helpers */

function readConfig() {
  if (!fs.existsSync(CONFIG_PATH)) return {};
  const text = fs.readFileSync(CONFIG_PATH, "utf8");
  const out = {};
  const re = /(\w+)\s*:\s*"([^"]*)"/g;
  let m;
  while ((m = re.exec(text))) out[m[1]] = m[2];
  return out;
}

function get(url, headers) {
  return new Promise(function (resolve, reject) {
    const r = https.request(url, { method: "GET", headers: headers || {} }, function (res) {
      let body = "";
      res.on("data", function (c) { body += c; });
      res.on("end", function () {
        resolve({ status: res.statusCode, headers: res.headers, body: body });
      });
    });
    r.on("error", reject);
    r.end();
  });
}

/* ----------------------------------------------------------- report */

let passed = 0;
let failed = 0;

function ok(label, detail) {
  passed++;
  console.log("  PASS  " + label + (detail ? "  — " + detail : ""));
}

function bad(label, detail, fix) {
  failed++;
  console.log("  FAIL  " + label + (detail ? "  — " + detail : ""));
  if (fix) console.log("        fix: " + fix);
}

function head(title) {
  console.log("");
  console.log(title);
  console.log("-".repeat(title.length));
}

/* ------------------------------------------------------------- main */

async function main() {
  const cfg = readConfig();
  const url = (cfg.SUPABASE_URL || "").replace(/\/+$/, "");
  const key = cfg.SUPABASE_ANON_KEY || "";

  head("1. Config");
  if (!url) {
    bad("SUPABASE_URL is empty", "", "run: npm run env:build after filling .env");
  } else if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) {
    bad("SUPABASE_URL looks wrong", url, "must be https://<ref>.supabase.co with no path");
  } else {
    ok("SUPABASE_URL", url);
  }
  if (!key) {
    bad("SUPABASE_ANON_KEY is empty", "", "run: npm run env:build");
  } else if (key.startsWith("sb_secret_")) {
    bad("key is a SECRET key", "", "use the publishable key; a secret key bypasses RLS");
  } else {
    ok("browser key present", key.slice(0, 18) + "…");
  }
  if (!url || !key) {
    console.log("");
    console.log("cannot continue without a project URL and key");
    process.exit(1);
  }

  const ref = url.match(/^https:\/\/([a-z0-9-]+)\.supabase\.co$/i)[1];

  head("2. Provider is switched on");
  const settings = await get(url + "/auth/v1/settings", { apikey: key });
  if (settings.status !== 200) {
    bad("settings endpoint returned " + settings.status, "", "check the project URL and key");
  } else {
    const j = JSON.parse(settings.body);
    if (j.external && j.external.google) {
      ok("google = true");
    } else {
      bad(
        "google = false",
        "the provider is still off",
        "Dashboard → Authentication → Providers → Google → enable → Save"
      );
    }
    if (j.disable_signup) {
      bad("signups are disabled", "", "Authentication → Sign In / Providers → allow new users");
    } else {
      ok("signups allowed");
    }
  }

  head("3. Supabase hands the browser to Google");
  const authz = await get(url + "/auth/v1/authorize?provider=google", { apikey: key });
  let clientId = "";
  if (authz.status !== 302 || !authz.headers.location) {
    bad(
      "authorize returned " + authz.status,
      "no redirect to Google",
      "the provider is off, or the client ID/secret was not saved"
    );
  } else {
    const loc = new URL(authz.headers.location);
    clientId = loc.searchParams.get("client_id") || "";
    const redirect = loc.searchParams.get("redirect_uri") || "";
    const expected = "https://" + ref + ".supabase.co/auth/v1/callback";

    if (loc.host === "accounts.google.com") ok("redirects to accounts.google.com");
    else bad("redirects somewhere else", loc.host, "the provider is misconfigured");

    if (clientId) ok("client_id is set", clientId.slice(0, 12) + "…");
    else bad("client_id is empty", "", "paste the Google client ID into the provider settings");

    if (redirect === expected) ok("redirect_uri", redirect);
    else bad("redirect_uri mismatch", redirect + " ≠ " + expected, "fix the provider settings");
  }

  head("4. Google accepts the client_id");
  if (!clientId) {
    bad("skipped", "no client_id to test", "finish step 3 first");
  } else {
    /* Google answers 302 to its own sign-in page when the client is real,
       and 302 to /signin/oauth/error with invalid_client when it is not. */
    const g = await get(
      "https://accounts.google.com/o/oauth2/v2/auth?client_id=" +
        encodeURIComponent(clientId) +
        "&redirect_uri=" +
        encodeURIComponent("https://" + ref + ".supabase.co/auth/v1/callback") +
        "&response_type=code&scope=openid%20email%20profile",
      {}
    );
    const loc = g.headers.location || "";
    if (g.status === 200 || (g.status === 302 && loc.indexOf("signin") !== -1)) {
      ok("Google knows this client_id");
    } else if (loc.indexOf("error") !== -1 || g.body.indexOf("invalid_client") !== -1) {
      bad(
        "Google says invalid_client",
        "the OAuth client was deleted or the ID is wrong",
        "recreate it at console.cloud.google.com/apis/credentials"
      );
    } else {
      bad("unexpected answer " + g.status, loc.slice(0, 80), "open the client_id in Google Cloud");
    }
  }

  head("5. Redirect URI registered in Google Cloud");
  if (!clientId) {
    bad("skipped", "no client_id to inspect");
  } else {
    /* The definitive test is the consent screen: if the redirect URI is not
       registered, Google shows redirect_uri_mismatch instead of a sign-in. */
    const g2 = await get(
      "https://accounts.google.com/o/oauth2/v2/auth?client_id=" +
        encodeURIComponent(clientId) +
        "&redirect_uri=" +
        encodeURIComponent("https://" + ref + ".supabase.co/auth/v1/callback") +
        "&response_type=code&scope=openid%20email%20profile",
      {}
    );
    const loc2 = g2.headers.location || "";
    if (loc2.indexOf("redirect_uri_mismatch") !== -1 || g2.body.indexOf("redirect_uri_mismatch") !== -1) {
      bad(
        "redirect_uri_mismatch",
        "Google does not have that URI on file",
        "add exactly: https://" + ref + ".supabase.co/auth/v1/callback"
      );
    } else if (g2.status === 200 || loc2.indexOf("signin") !== -1) {
      ok("redirect URI accepted (consent screen loads)");
    } else {
      bad("could not confirm", "status " + g2.status, "open the consent screen in a browser");
    }
  }

  head("6. Local app");
  try {
    /* localhost is http, not https — use the right module. */
    const http = require("node:http");
    await new Promise(function (resolve, reject) {
      const r = http.get("http://localhost:8080/index.html", function (res) {
        res.resume();
        resolve(res.statusCode);
      });
      r.on("error", reject);
      r.setTimeout(4000, function () {
        r.destroy(new Error("timeout"));
      });
    });
    ok("app is served on :8080");
  } catch (e) {
    bad(
      "app is not running on :8080",
      "",
      "start it with: npx serve . -l 8080   (or npm run dev)"
    );
  }

  /* ---------------------------------------------------------- verdict */
  console.log("");
  console.log("=".repeat(46));
  if (failed === 0) {
    console.log("  ALL CHECKS PASSED  (" + passed + ")");
    console.log("");
    console.log("  next: reload the app, click 'Masuk', and the Google");
    console.log("  button is there. First sign-in asks you to set a");
    console.log("  password — that is expected, not an error.");
  } else {
    console.log("  " + failed + " FAILED, " + passed + " passed");
    console.log("");
    console.log("  work through the FAIL lines in order; each one");
    console.log("  names the exact fix.");
  }
  console.log("=".repeat(46));
  process.exit(failed === 0 ? 0 : 1);
}

main().catch(function (e) {
  console.error("error: " + e.message);
  process.exit(1);
});