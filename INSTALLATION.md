# Installation Guide — Let Me Cook

SE20261 final project · President University

This guide takes a fresh machine from nothing to a running copy of
*Let Me Cook*. It covers both operating modes:

- **Demo mode** — the whole application runs in the browser with sample
  data. No accounts, no backend, no credentials.
- **Live mode** — the application talks to a real Supabase project with
  authentication, a PostgreSQL database, and file storage.

Choose demo mode if you only want to look at the application or work on
the interface. Choose live mode if you need real accounts, real data, or
deployment.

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

Check your Node.js version:

```bash
node --version
```

If the command is not found, install Node.js from <https://nodejs.org>
and restart your terminal.

---

## 2. Get the source code

```bash
git clone https://github.com/Kklmfir/se20261.git
cd se20261
```

The repository contains no `node_modules` and no build output. There is
no dependency to install for the application itself: React, htm, and the
Supabase JavaScript SDK are loaded from a CDN at runtime.

The only npm dependency in `package.json` is the Vercel Analytics
snippet, and it is optional.

---

## 3. Demo mode

Demo mode needs no configuration at all.

### Option A — development server (recommended)

```bash
npm run dev
```

The script serves the repository on `http://localhost:5173`. Open that
address in your browser.

`npm run dev` downloads a small static file server the first time it
runs, so it needs an internet connection once.

### Option B — any static server

```bash
npx --yes serve . -l 5173
```

Or with Python:

```bash
python3 -m http.server 5173
```

### Option C — open the file directly

Double-click `index.html`, or drag it into a browser window.

This works, but some browsers restrict features such as camera access
on `file://` pages. Use a local server for media features.

### What demo mode gives you

- Eight sample recipes with photos, ingredients, and cooking steps
- Full navigation, search, filters, themes, and both languages
- A local account you can create, comment from, and delete
- Sample data stored in the browser's `localStorage`

To restore the original sample data, clear the site's local storage for
`localhost:5173` in the browser's developer tools.

---

## 4. Live mode

Live mode connects the application to a real Supabase project. It has
four steps.

### Step 1 — Create the Supabase project

1. Sign in at <https://supabase.com> and create a project.
2. Wait for the database to finish provisioning.
3. Open **Project Settings → Data API** (older dashboards: **Settings →
   API**) and copy:
   - the **Project URL**, shaped like `https://abcdefghijklmnopqrst.supabase.co`
   - the **browser key** from **Project Settings → API Keys**

The browser key is either:

- a **publishable key**, shaped like `sb_publishable_…` (current, recommended), or
- a legacy **`anon`** key, shaped like `eyJhbGciOi…` (still accepted).

Both are public credentials by design. Every request they permit is
restricted by the row-level security policies in `schema.sql`. Never use
the **secret key** (`sb_secret_…`) or the legacy **`service_role`** key
in the browser — they bypass row-level security entirely.

### Step 2 — Create the database

Open **SQL Editor → New query** in the Supabase dashboard, paste the
whole content of [`schema.sql`](schema.sql), and run it.

The file is idempotent, so running it again is safe and repairs a
database that was created from an older version of the file.

If the project already existed, run the two repair scripts in this
order as well. Both are idempotent, so running them twice is harmless:

1. `supabase/migrations/20261210_live_schema_repair.sql` — adds the
   columns and the `notifications` table, and points the functions that
   use `crypt()` at the `extensions` schema where Supabase keeps
   pgcrypto.
2. `supabase/migrations/20261211_image_captcha.sql` — adds the captcha
   picture: the `captcha_glyphs` and `captcha_challenges` tables and the
   `captcha_new()` and `captcha_verify()` functions.
3. `supabase/migrations/20261212_blacklist_guard.sql` — puts the
   deleted-account blacklist under a trigger on `auth.users`, so an
   account removed from the Supabase dashboard is blocked just like one
   removed through the application. It also backfills the addresses that
   were deleted before the trigger existed.
4. `supabase/migrations/20261213_password_flow.sql` — repairs the password
   change (it read a column that does not exist) and adds the picture-based
   password reset: `begin_password_reset()` and `finish_password_reset()`.
   It also revokes the permissions on the functions that must not be
   reachable with the anon key.

To confirm the result, run the verification query at the end of
[`supabase/migrations/20261210_live_schema_repair.sql`](supabase/migrations/20261210_live_schema_repair.sql).
### Turning off the e-mail confirmation

Supabase can ask a new account to confirm its address by e-mail before it
may sign in. The built-in SMTP only delivers to project team members, so
for everybody else the mail never arrives and signing up is impossible.

In the dashboard: **Authentication → Sign In / Providers → Email**, turn
**Confirm email** off, and save.

With it off, the picture captcha is the only gate on a new account.

### Restoring an address that was blocked

Deleting an account burns its address for good: a tombstone is written
and the address can never register again. That is the point of the
feature, but it also means an address you deleted while testing is gone
from your reach.

To give an address back, remove its tombstone in the Supabase SQL Editor:

```sql
delete from public.deleted_accounts
 where lower(email) = lower('<the address>');
```

The address can then register again from scratch. The profile is gone;
the recipes and comments that account left behind survive without a
name.

Run this only for an address you own, and never paste a real address
into a file in the repository.

### Step 3 — Configure the browser

1. Copy the environment template:

   ```bash
   cp .env.example .env
   ```

   On Windows Command Prompt:

   ```bat
   copy .env.example .env
   ```

2. Open `.env` and fill in three lines:

   ```text
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
   SUPABASE_STORAGE_BUCKET=recipe-images
   ```

   `SUPABASE_STORAGE_BUCKET` stays `recipe-images` unless you renamed
   the bucket in the Supabase dashboard. If you did, update the storage
   policies in `schema.sql` to match.

   The sign-in and sign-up forms are protected by a captcha picture that
   the database draws itself. It needs no key and no third-party
   account: `schema.sql` creates everything it uses.

   `HCAPTCHA_SITE_KEY` is optional and only applies to the older
   third-party widget, which is off by default.

   > **Watch out.** Write the value directly after the `=`. A value that
   > starts with `#` is treated as a comment, and the generator now
   > reports that case explicitly instead of silently falling back to
   > demo mode.

3. Generate the browser configuration:

   ```bash
   npm run env:build
   ```

   The script writes `assets/js/config.js` and prints the resulting mode:

   ```text
   wrote assets\js\config.js  (mode: supabase, key: publishable)
          captcha: off (no HCAPTCHA_SITE_KEY)
   ```

   If it reports `mode: demo`, the credentials were not read. Read the
   error message — it names the exact problem.

Full detail, including key rotation and every optional setting, is in
[CONFIGURATION.md](CONFIGURATION.md).

### Step 4 — Run it

```bash
npm run dev
```

Open `http://localhost:5173`. The application now signs in against
Supabase, stores recipes in PostgreSQL, and uploads photos and videos to
the `recipe-images` bucket.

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

---

## 6. Deployment

The application is a static site. It can be hosted on Vercel, Netlify,
GitHub Pages, or any static file host.

### Vercel

1. Import the GitHub repository.
2. Select **Other** as the framework.
3. Set the build command to `npm run env:build` and the output
   directory to the repository root.
4. Add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` as project
   environment variables in **Settings → Environment Variables**.
5. Deploy.

The build step writes `assets/js/config.js` with the environment values,
so the published site connects to the same Supabase project.

Without the build command and the environment variables, the published
site still works, but it runs in demo mode with sample data.

### Supabase redirect URLs

After deploying, add the production origin to **Authentication → URL
Configuration → Redirect URLs** so that sign-in and password reset
return to the deployed site.

### Google sign-in

If you want Google sign-in, enable the provider under
**Authentication → Providers → Google**, then set the authorised
redirect URL to your production origin. The button appears in the sign-in
dialog on its own once the provider is enabled.

---

## 7. Troubleshooting

**The site shows sample data even though you configured Supabase.**

`assets/js/config.js` holds empty values. Run `npm run env:build` again
and check the printed mode. If it says `mode: demo`, the credentials in
`.env` were not read — the most common cause is a value that starts with
`#`.

**The feed is empty in live mode.**

The database schema does not match the application. Check the
`recipes` table in the Supabase table editor; if the `cook_minutes` or
`video_url` column is missing, re-run `schema.sql` in the SQL Editor.

**Uploads fail with a storage error.**

Confirm the bucket named in `SUPABASE_STORAGE_BUCKET` exists and is
public, and that the storage policies in `schema.sql` were applied.

**The camera or microphone does not work.**

Browsers only grant camera and microphone access on a secure origin.
`http://localhost` counts as secure, but `http://192.168.x.x` does not.
Use `localhost`, or serve the site over HTTPS.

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
| [USER_GUIDE.md](USER_GUIDE.md) | How to use the application |
| [CONFIGURATION.md](CONFIGURATION.md) | Every environment variable in detail |
| [DEVELOPER.md](DEVELOPER.md) | Architecture and coding conventions |
| [AI_GUIDE.md](AI_GUIDE.md) | Rules for AI assistants working on the project |
| [schema.sql](schema.sql) | Database source of truth |
