#!/usr/bin/env node
/* ============================================================
   Let Me Cook — enable a Supabase auth provider
   ------------------------------------------------------------
   Flips `external_<provider>_enabled` on the project through the
   Supabase Management API, so Google sign-in stops returning
   "Unsupported provider".

   Usage
       # 1. put a Personal Access Token in .env (git-ignored)
       SUPABASE_PAT=sbp_xxx

       # 2. create the OAuth client at
       #    https://console.cloud.google.com/apis/credentials
       #    with the redirect URI printed below, then:

       node scripts/enable-provider.js google <client-id> <client-secret>

   The PAT and the OAuth secret are read from argv / .env only. They
   are never written to disk and never printed.
   ============================================================ */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const https = require("node:https");

const ROOT = path.resolve(__dirname, "..");
const ENV_PATH = path.join(ROOT, ".env");

/* Redirect URI Google must be configured with. */
function callbackUrl(ref) {
  return "https://" + ref + ".supabase.co/auth/v1/callback";
}

function readEnv() {
  const out = {};
  if (!fs.existsSync(ENV_PATH)) return out;
  for (const raw of fs.readFileSync(ENV_PATH, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[line.slice(0, eq).trim()] = v;
  }
  return out;
}

function projectRef() {
  const env = readEnv();
  const url = (env.SUPABASE_URL || "").trim();
  const m = url.match(/^https?:\/\/([a-z0-9-]+)\.supabase\.co$/i);
  return m ? m[1] : "";
}

function req(method, urlPath, token, body) {
  return new Promise(function (resolve, reject) {
    const payload = body ? JSON.stringify(body) : null;
    const r = https.request(
      "https://api.supabase.com" + urlPath,
      {
        method: method,
        headers: Object.assign(
          {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          payload ? { "Content-Length": Buffer.byteLength(payload) } : {}
        ),
      },
      function (res) {
        let data = "";
        res.on("data", function (c) { data += c; });
        res.on("end", function () {
          resolve({ status: res.statusCode, body: data });
        });
      }
    );
    r.on("error", reject);
    if (payload) r.write(payload);
    r.end();
  });
}

async function main() {
  const args = process.argv.slice(2);
  const provider = (args[0] || "google").toLowerCase();
  const clientId = args[1] || "";
  const clientSecret = args[2] || "";

  const env = readEnv();
  const token = (env.SUPABASE_PAT || "").trim();
  const ref = projectRef();

  if (!ref) {
    console.error("error: SUPABASE_URL in .env is not a https://<ref>.supabase.co URL");
    process.exitCode = 1;
    return;
  }
  if (!token) {
    console.error("error: SUPABASE_PAT is missing from .env");
    console.error("       create one at https://supabase.com/dashboard/account/tokens");
    process.exitCode = 1;
    return;
  }
  if (provider !== "google") {
    console.error("error: only 'google' is wired up in this script");
    process.exitCode = 1;
    return;
  }
  if (!clientId || !clientSecret) {
    console.error("error: usage: node scripts/enable-provider.js google <client-id> <client-secret>");
    console.error("");
    console.error("       Google needs an OAuth 2.0 client first:");
    console.error("         1. https://console.cloud.google.com/apis/credentials");
    console.error("         2. Create credentials -> OAuth client ID -> Web application");
    console.error("         3. Authorised redirect URI:");
    console.error("              " + callbackUrl(ref));
    console.error("         4. Copy the client ID and secret into this command");
    process.exitCode = 1;
    return;
  }

  /* Supabase expects the OAuth secret in a secret store; sending it
     inline is accepted and stored encrypted. */
  const res = await req(
    "PATCH",
    "/v1/projects/" + ref + "/config/auth",
    token,
    {
      external_google_enabled: true,
      external_google_client_id: clientId,
      external_google_secret: clientSecret,
    }
  );

  if (res.status >= 200 && res.status < 300) {
    console.log("google provider enabled on " + ref);
    console.log("redirect URI registered: " + callbackUrl(ref));
    console.log("");
    console.log("next: reload the app — the sign-in screen now shows the Google button");
    return;
  }

  console.error("error: Management API returned " + res.status);
  if (res.status === 401) {
    console.error("       the SUPABASE_PAT is invalid or expired");
  } else if (res.status === 403) {
    console.error("       the token lacks access to this project");
  } else {
    console.error("       " + res.body.slice(0, 400));
  }
  process.exitCode = 1;
}

main().catch(function (e) {
  console.error("error: " + e.message);
  process.exitCode = 1;
});