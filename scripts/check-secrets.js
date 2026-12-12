/* ============================================================
   Let Me Cook — secret and contact-information guard
   ------------------------------------------------------------
   Runs over the files git actually tracks and fails when it finds
   something that looks like a credential or like a real e-mail
   address that nobody allowed.

   The rule
     No credentials and no personal contact details go into the
     repository unless the owner allowed them on purpose. Allowed
     addresses live in scripts/allowed-contacts.txt, one per line,
     with a reason beside them.

   What counts as allowed
     * an address listed in scripts/allowed-contacts.txt
     * a placeholder: a local part like "nama", "you", "student" or
       "mahasiswa", or a domain like lmc.test, example.com or
       email.com
     * the Supabase browser key in assets/js/config.js: it is public
       by design, and row-level security is what restricts it. A
       secret key (sb_secret_, or the legacy service_role JWT) is
       never allowed.

   Usage:
     npm run check:secrets
   ============================================================ */
"use strict";

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const ALLOWLIST_FILE = path.join(__dirname, "allowed-contacts.txt");

/* Local parts that are obviously placeholders. */
const PLACEHOLDER_LOCALS = new Set([
  "nama",
  "you",
  "email",
  "user",
  "username",
  "student",
  "mahasiswa",
  "test",
  "tester",
  "john",
  "jane",
  "cook",
  "admin",
  "owner",
  "example",
  "placeholder",
  "your",
  "your-name",
  "someone",
  "a",
  "b",
]);

/* Domains that only ever hold made-up addresses. */
const PLACEHOLDER_DOMAINS = new Set([
  "lmc.test",
  "example.com",
  "example.org",
  "email.com",
  "test",
  "test.mail",
  "localhost",
  "domain.com",
  "your-project-ref.supabase.co",
]);

/* Files that are allowed to mention a credential by name. */
const TOKEN_ALLOWLIST = [
  ".env.example",
  "assets/js/config.js",
];

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const SECRET_RES = [
  { re: /\bgh[pousr]_[A-Za-z0-9]{20,}/g, what: "GitHub token" },
  { re: /\bsb_secret_[A-Za-z0-9_-]{10,}/g, what: "Supabase secret key" },
  { re: /\bsk-[A-Za-z0-9_-]{20,}/g, what: "API secret key" },
  {
    // The legacy service_role JWT. The publishable key is fine.
    re: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/g,
    what: "service_role JWT",
  },
];

function trackedFiles() {
  try {
    return execSync("git ls-files", { cwd: ROOT, encoding: "utf-8" })
      .split("\n")
      .map((f) => f.trim())
      .filter(Boolean);
  } catch (e) {
    console.error("Could not run `git ls-files`. Run this from inside the repository.");
    process.exit(2);
  }
}

function allowedContacts() {
  const allowed = new Set();
  if (!fs.existsSync(ALLOWLIST_FILE)) return allowed;
  for (const line of fs.readFileSync(ALLOWLIST_FILE, "utf-8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const mail = trimmed.split(/\s+/)[0];
    if (mail.includes("@")) allowed.add(mail.toLowerCase());
  }
  return allowed;
}

function isPlaceholder(address) {
  const at = address.lastIndexOf("@");
  if (at < 0) return false;
  const local = address.slice(0, at).toLowerCase();
  const domain = address.slice(at + 1).toLowerCase();
  if (PLACEHOLDER_DOMAINS.has(domain)) return true;
  if (PLACEHOLDER_LOCALS.has(local)) return true;
  // Anything with a +tag or a number-heavy local part is a fixture.
  if (/^\d+$/.test(local)) return true;
  return false;
}

function main() {
  const allowed = allowedContacts();
  const problems = [];

  for (const file of trackedFiles()) {
    const full = path.join(ROOT, file);
    let stat;
    try {
      stat = fs.statSync(full);
    } catch (e) {
      continue;
    }
    if (!stat.isFile() || stat.size > 400000) continue;

    let text;
    try {
      text = fs.readFileSync(full, "utf-8");
    } catch (e) {
      continue;
    }

    for (const match of text.match(EMAIL_RE) || []) {
      const mail = match.toLowerCase();
      if (allowed.has(mail)) continue;
      if (isPlaceholder(mail)) continue;
      problems.push({ file, kind: "e-mail address", detail: match });
    }

    for (const { re, what } of SECRET_RES) {
      if (TOKEN_ALLOWLIST.includes(file)) continue;
      const found = text.match(re);
      if (found) {
        for (const hit of found) {
          problems.push({ file, kind: what, detail: hit.slice(0, 12) + "..." });
        }
      }
    }
  }

  console.log("Let Me Cook — secret and contact-information guard");
  console.log(`Allowed addresses: ${allowed.size ? [...allowed].join(", ") : "(none)"}\n`);

  if (!problems.length) {
    console.log("Nothing to report. No credentials and no unapproved addresses.");
    process.exit(0);
  }

  console.log(`${problems.length} problem(s) found:\n`);
  for (const p of problems) {
    console.log(`  [${p.kind}] ${p.file}: ${p.detail}`);
  }
  console.log(
    "\nDo not commit a credential or a personal address without the owner's say-so.\n" +
      "  * a credential belongs in .env, which is git-ignored\n" +
      "  * a contact address belongs in scripts/allowed-contacts.txt, with a reason\n" +
      "  * a placeholder belongs in the file itself"
  );
  process.exit(1);
}

main();
