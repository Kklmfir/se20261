# User Manual - How to Install

*Let Me Cook* — SE20261 final project · President University

This guide takes a fresh machine from nothing to a running copy of
*Let Me Cook*. It covers both operating modes:

- **Demo mode** — the whole application runs in the browser with sample
  data. No accounts, no backend, no credentials.
- **Live mode** — the application talks to a real Supabase project with
  authentication, a PostgreSQL database, and file storage.

Choose demo mode if you only want to look at the application or work on
the interface. Choose live mode if you need real accounts, real data, or
deployment.

## Document control

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 11 December 2026 | Keefi Almer Firdaus | First release for the final project |

| Document distribution | Copies | Description |
|---|---|---|
| Course group archive | 1 set | Working copy for the team |
| Lecturer review | 1 set | Review copy for the final assessment |

## Table of contents

1. [Requirements](#1-requirements)
2. [Get the source code](#2-get-the-source-code)
3. [Demo mode](#3-demo-mode)
4. [Live mode](#4-live-mode)
5. [Verify the installation](#5-verify-the-installation)
6. [Deployment](#6-deployment)
7. [Troubleshooting](#7-troubleshooting)
8. [Related documents](#8-related-documents)

---

## 1. Requirements

| Requirement | Version | Needed for |
|---|---|---|
| A modern browser | Chrome, Firefox, Safari, or Edge, current version | Everything |
| Node.js | 18 or newer | The environment generator and the local server |
| npm | Comes with Node.js | Running the scripts |
| A Supabase project | Free tier is enough | Live mode only |

Node.js is **not** required if you only open `index.html` directly in a
browser. It is required for `npm run env:build` and for the local
development server.

| Step | Action / Procedure |
|---|---|
| 1 | Check your Node.js version with `node --version`. |
| 2 | If the command is not found, install Node.js from <https://nodejs.org> and restart your terminal. |
| 3 | Confirm the version is 18 or newer. |

---

## 2. Get the source code

```bash
git clone https://github.com/Kklmfir/se20261.git
cd se20261
```

The repository contains no `node_modules` and no build output. There is no
dependency to install for the application itself: React, htm, and the
Supabase JavaScript SDK are loaded from a CDN at runtime.

The only npm dependency in `package.json` is the Vercel Analytics snippet,
and it is optional.

| Step | Action / Procedure |
|---|---|
| 1 | Clone the repository with `git clone`. |
| 2 | Enter the folder with `cd se20261`. |
| 3 | Do not run `npm install` for the app to work; only the optional analytics package is declared. |

---

## 3. Demo mode

Demo mode needs no configuration at all.

### 3.1 Option A — development server (recommended)

| Step | Action / Procedure |
|---|---|
| 1 | Run `npm run dev` in the project folder. |
| 2 | Open `http://localhost:5173` in your browser. |

The script serves the repository on `http://localhost:5173`. `npm run dev`
downloads a small static file server the first time it runs, so it needs an
internet connection once.

### 3.2 Option B — any static server

| Step | Action / Procedure |
|---|---|
| 1 | Run `npx --yes serve . -l 5173`, or `python3 -m http.server 5173`. |
| 2 | Open `http://localhost:5173`. |

### 3.3 Option C — open the file directly

| Step | Action / Procedure |
|---|---|
| 1 | Double-click `index.html`, or drag it into a browser window. |

This works, but some browsers restrict features such as camera access on
`file://` pages. Use a local server for media features.

### 3.4 What demo mode gives you

- Eight sample recipes with photos, ingredients, and cooking steps
- Full navigation, search, filters, themes, and both languages
- A local account you can create, comment from, and delete
- Sample data stored in the browser's `localStorage`

To restore the original sample data, clear the site's local storage for
`localhost:5173` in the browser's developer tools.

---

## 4. Live mode

Live mode connects the application to a real Supabase project. It has four
steps.

### 4.1 Step 1 — Create the Supabase project

| Step | Action / Procedure |
|---|---|
| 1 | Sign in at <https://supabase.com> and create a project. |
| 2 | Wait for the database to finish provisioning. |
| 3 | Open **Project Settings → Data API** (older dashboards: **Settings → API**) and copy the **Project URL**, shaped like `https://abcdefghijklmnopqrst.supabase.co`. |
| 4 | Copy the **browser key** from **Project Settings → API Keys**. |

The browser key is either:

- a **publishable key**, shaped like `sb_publishable_…` (current, recommended), or
- a legacy **`anon`** key, shaped like `eyJhbGciOi…` (still accepted).

Both are public credentials by design. Every request they permit is
restricted by the row-level security policies in `schema.sql`. Never use the
**secret key** (`sb_secret_…`) or the legacy **`service_role`** key in the
browser — they bypass row-level security entirely.

### 4.2 Step 2 — Create the database

Open **SQL Editor → New query** in the Supabase dashboard, paste the whole
content of [`schema.sql`](schema.sql), and run it.

The file is idempotent, so running it again is safe and repairs a database
that was created from an older version of the file.

`schema.sql` is self-sufficient: it creates the whole database and it also
repairs a database that was created from an older version of the file. The
four repair scripts below are therefore not needed to get the structure
right — they re-apply what `schema.sql` already contains. Run them when the
database is already in production and you want the repair applied step by
step, or when you want the verification query at the end of one of them.
All of them are idempotent, so running them twice is harmless:

1. `supabase/migrations/20261210_live_schema_repair.sql` — adds the columns
   and the `notifications` table, and points the functions that use
   `crypt()` at the `extensions` schema where Supabase keeps pgcrypto.
2. `supabase/migrations/20261211_image_captcha.sql` — adds the captcha
   picture: the `captcha_glyphs` and `captcha_challenges` tables and the
   `captcha_new()` and `captcha_verify()` functions.
3. `supabase/migrations/20261212_blacklist_guard.sql` — puts the
   deleted-account blacklist under a trigger on `auth.users`, so an account
   removed from the Supabase dashboard is blocked just like one removed
   through the application. It also backfills the addresses that were
   deleted before the trigger existed.
4. `supabase/migrations/20261213_password_flow.sql` — repairs the password
   change (it read a column that does not exist) and adds the picture-based
   password reset: `begin_password_reset()` and `finish_password_reset()`.
   It also revokes the permissions on the functions that must not be
   reachable with the anon key.

To confirm the result, run the verification query at the end of
[`supabase/migrations/20261210_live_schema_repair.sql`](supabase/migrations/20261210_live_schema_repair.sql).

#### Step 3 — Fill the database with sample data (optional)

The scripts in `supabase/seed/` add content you can test against. They are
optional: the application works with an empty database, it just shows an
empty feed.

| Order | File | What it adds |
|---|---|---|
| 1 | [`supabase/seed/20261212_dummy_users.sql`](supabase/seed/20261212_dummy_users.sql) | Ten sample accounts with a complete biodata, so the feed has ten different authors. |
| 2 | [`supabase/seed/20261210_sample_content.sql`](supabase/seed/20261210_sample_content.sql) | Eight sample recipes with their ingredients, comments, and likes. |
| 3 | [`supabase/seed/20261213_dummy_activity.sql`](supabase/seed/20261213_dummy_activity.sql) | Activity for the ten sample accounts: twenty recipes of their own, forty likes, twenty comments, and twenty bookmarks. |

Run the accounts first: the recipes belong to a profile, so the content
script refuses to run while `public.profiles` is empty.

The same ten accounts are listed in
[`supabase/seed/dummy-users.csv`](supabase/seed/dummy-users.csv) for the
report. The password of each account follows the pattern
`<first name>.<last name>-<number>`.

The full list of database files and the order to run them in is in
[`supabase/README.md`](supabase/README.md).

> **Warning — check the permissions before handing the project in.** The
> repair scripts revoke the execution rights on the functions that must not
> be reachable with the anon key. A database that was never given
> `supabase/migrations/20261213_password_flow.sql` still allows the anon
> key to ask for a password-reset code for any address, which takes over
> that account. Confirm the revokes with the query at the end of that
> script.

#### Turning off the e-mail confirmation

Supabase can ask a new account to confirm its address by e-mail before it
may sign in. The built-in SMTP only delivers to project team members, so
for everybody else the mail never arrives and signing up is impossible.

| Step | Action / Procedure |
|---|---|
| 1 | In the dashboard, open **Authentication → Sign In / Providers → Email**. |
| 2 | Turn **Confirm email** off and save. |

With it off, the picture captcha is the only gate on a new account.

#### Restoring an address that was blocked

Deleting an account burns its address for good: a tombstone is written and
the address can never register again. That is the point of the feature, but
it also means an address you deleted while testing is gone from your reach.

| Step | Action / Procedure |
|---|---|
| 1 | Open the Supabase SQL Editor. |
| 2 | Run `delete from public.deleted_accounts where lower(email) = lower('<the address>');`. |
| 3 | Register again from scratch. |

The address can then register again. The profile is gone; the recipes and
comments that account left behind survive without a name. Run this only for
an address you own, and never paste a real address into a file in the
repository.

### 4.3 Step 3 — Configure the browser

| Step | Action / Procedure |
|---|---|
| 1 | Copy the environment template: `cp .env.example .env` (on Windows Command Prompt: `copy .env.example .env`). |
| 2 | Open `.env` and fill in three lines: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_STORAGE_BUCKET=recipe-images`. |
| 3 | Run `npm run env:build` and check the printed mode. |

The bucket stays `recipe-images` unless you renamed it in the Supabase
dashboard. If you did, update the storage policies in `schema.sql` to match.

The sign-in and sign-up forms are protected by a captcha picture that the
database draws itself. It needs no key and no third-party account:
`schema.sql` creates everything it uses.

`HCAPTCHA_SITE_KEY` is optional and only applies to the older third-party
widget, which is off by default.

> **Watch out.** Write the value directly after the `=`. A value that starts
> with `#` is treated as a comment, and the generator now reports that case
> explicitly instead of silently falling back to demo mode.

`npm run env:build` writes `assets/js/config.js` and prints the resulting
mode:

```text
wrote assets\js\config.js  (mode: supabase, key: publishable)
       captcha: off (no HCAPTCHA_SITE_KEY)
```

If it reports `mode: demo`, the credentials were not read. Read the error
message — it names the exact problem.

Full detail, including key rotation and every optional setting, is in
[CONFIGURATION.md](CONFIGURATION.md).

### 4.4 Step 4 — Run it

| Step | Action / Procedure |
|---|---|
| 1 | Run `npm run dev`. |
| 2 | Open `http://localhost:5173`. |
| 3 | Sign up or sign in and check that the app talks to Supabase, not to the demo store. |

The application now signs in against Supabase, stores recipes in PostgreSQL,
and uploads photos and videos to the `recipe-images` bucket.

---

## 5. Verify the installation

Work through this list before you rely on the setup.

**Demo mode**

- [ ] The feed shows eight sample recipes
- [ ] Search filters the list as you type
- [ ] The ingredient filter row appears above the grid
- [ ] Clicking a recipe opens the detail page with ingredients and steps
- [ ] Switching the theme and the language updates every screen

**Live mode**

- [ ] Signing up creates an account and a row in `profiles`
- [ ] Publishing a recipe stores it in the `recipes` table
- [ ] The published recipe appears in the feed of a signed-out visitor
- [ ] Uploading a photo stores a file in the `recipe-images` bucket
- [ ] A comment on somebody else's recipe creates a `notifications` row
- [ ] Editing a recipe updates it and keeps its ingredient list

**Both modes**

- [ ] The interface is readable in Indonesian and in English
- [ ] The layout works on a desktop, a tablet, and a phone width
- [ ] The layout works in light, dark, and system themes

| Step | Action / Procedure |
|---|---|
| 1 | Work through the lists above in order. |
| 2 | Record a pass or a fail for every line. |
| 3 | A fail on any line blocks the deployment until it is fixed. |

---

## 6. Deployment

The application is a static site. It can be hosted on Vercel, Netlify,
GitHub Pages, or any static file host.

### 6.1 Vercel

| Step | Action / Procedure |
|---|---|
| 1 | Import the GitHub repository. |
| 2 | Select **Other** as the framework. |
| 3 | Set the build command to `npm run env:build` and the output directory to the repository root. |
| 4 | Add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` as project environment variables in **Settings → Environment Variables**. |
| 5 | Deploy. |

The build step writes `assets/js/config.js` with the environment values, so
the published site connects to the same Supabase project.

Without the build command and the environment variables, the published site
still works, but it runs in demo mode with sample data.

### 6.2 Supabase redirect URLs

After deploying, add the production origin to **Authentication → URL
Configuration → Redirect URLs** so that sign-in and password reset return to
the deployed site.

### 6.3 Google sign-in

If you want Google sign-in, enable the provider under **Authentication →
Providers → Google**, then set the authorised redirect URL to your production
origin. The button appears in the sign-in dialog on its own once the provider
is enabled.

---

## 7. Troubleshooting

**The site shows sample data even though you configured Supabase.**

`assets/js/config.js` holds empty values. Run `npm run env:build` again and
check the printed mode. If it says `mode: demo`, the credentials in `.env`
were not read — the most common cause is a value that starts with `#`.

**The feed is empty in live mode.**

The database schema does not match the application. Check the `recipes` table
in the Supabase table editor; if the `cook_minutes` or `video_url` column is
missing, re-run `schema.sql` in the SQL Editor.

**Uploads fail with a storage error.**

Confirm the bucket named in `SUPABASE_STORAGE_BUCKET` exists and is public,
and that the storage policies in `schema.sql` were applied.

**The camera or microphone does not work.**

Browsers only grant camera and microphone access on a secure origin.
`http://localhost` counts as secure, but `http://192.168.x.x` does not. Use
`localhost`, or serve the site over HTTPS.

**Port 5173 is already in use.**

```bash
npx --yes serve . -l 5174
```

**You want the original sample data back in demo mode.**

Clear the site's local storage in the browser developer tools, or run
`window.LMC.db.demo.reset()` in the console.

---

## 8. Related documents

| Document | Purpose |
|---|---|
| [README.md](README.md) | Project overview and feature list |
| [User Manual - How to Use](USER_GUIDE.md) | How to use the application |
| [CONFIGURATION.md](CONFIGURATION.md) | Every environment variable in detail |
| [DEVELOPER.md](DEVELOPER.md) | Architecture and coding conventions |
| [AI_GUIDE.md](AI_GUIDE.md) | Rules for AI assistants working on the project |
| [schema.sql](schema.sql) | Database source of truth |