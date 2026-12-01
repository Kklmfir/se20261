# Configuration Guide

How to fill in `.env` for Let Me Cook, and what each value must look like.

Only **two values are required**. Everything else has a working default.

---

## 1. Create the file

From the repository root:

```bash
cp .env.example .env
```

`.env` is listed in `.gitignore` and will never be committed. `.env.example`
contains placeholders only and is safe to publish.

---

## 2. Required value 1 of 2: `SUPABASE_URL`

**Where to find it**

Supabase Dashboard → select your project → **Settings** → **Data API**
(on older dashboards: **Settings** → **API**).

**What it must look like**

```
https://<project-ref>.supabase.co
```

The project reference is the identifier in your dashboard project URL:

```
https://supabase.com/dashboard/project/<project-ref>
```

**Example**

```dotenv
SUPABASE_URL=https://abcdefghijklmnopqrst.supabase.co
```

**Common mistakes**

| Mistake | Example | Result |
|---|---|---|
| Dashboard URL instead of API endpoint | `https://supabase.com/dashboard/project/abc` | Converted automatically, with a warning |
| REST path appended | `https://abc.supabase.co/rest/v1` | Trimmed automatically, with a warning |
| Trailing slash | `https://abc.supabase.co/` | Removed automatically |
| No scheme | `abc.supabase.co` | `https://` prepended automatically |
| `http` instead of `https` | `http://abc.supabase.co` | Upgraded automatically |
| Wrong value entirely | a key, or an unrelated URL | Warning that the shape is unexpected |

The generator repairs all of these, but the repaired form is what gets written,
so it is worth entering the value correctly the first time.

---

## 3. Required value 2 of 2: the browser key

**Where to find it**

Supabase Dashboard → **Settings** → **API Keys**.

Supabase currently issues two generations of keys. Both work; the first is the
one to use.

### Option A: publishable key (current)

Format:

```
sb_publishable_<random>_<checksum>
```

This is the key Supabase issues to new projects. It is safe to expose in a
browser by design, and is governed entirely by the row-level security policies
created by `schema.sql`.

If your dashboard shows a **Create new API keys** button, your project is still
on legacy keys only. Create the new keys first, then copy the `default`
publishable key.

```dotenv
SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxxxxxxxx_xxxxxxxx
```

### Option B: legacy `anon` key (deprecated)

Format: a JSON Web Token, beginning with `eyJ`.

```dotenv
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYm...
```

This is the older equivalent of the publishable key, with the same low
privileges. Supabase has announced its retirement in early 2027. Use it only if
no publishable key is available to you.

### Which line to fill

Fill exactly one, and comment out or delete the other. If both are present the
generator prefers the publishable key and says so.

```dotenv
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
# SUPABASE_ANON_KEY=eyJhbGciOi...
```

### Never put these in `.env` as the browser key

| Value | Format | Why |
|---|---|---|
| Secret key | `sb_secret_...` | Bypasses row-level security; grants full data access |
| Legacy service role key | `eyJ...` whose payload has `"role": "service_role"` | Same |

The generator decodes the JWT payload, detects a `service_role` claim, refuses
to write it, and exits with an error. Do not rely on that guard as your only
protection.

Storing a secret key under its own variable name (`SUPABASE_SERVICE_ROLE_KEY`,
`SUPABASE_SECRET_KEY`) is permitted for server-side use, but the generator
reports it and still does not copy it into the browser configuration.

---

## 4. Optional value: `SUPABASE_STORAGE_BUCKET`

Default: `recipe-images`.

`schema.sql` creates this bucket and its access policies. Change the value only
if you renamed the bucket in the dashboard. In that case, also update the bucket
id in the storage policies at the end of `schema.sql`, and re-run that file.

```dotenv
SUPABASE_STORAGE_BUCKET=recipe-images
```

---

## 5. Optional value: `HCAPTCHA_SITE_KEY`

Default: empty, which turns the captcha off.

The captcha gate uses **hCaptcha**, whose free tier has no request cap (unlike
reCAPTCHA's 10k/month), which is why it was chosen.

1. Create a free account at <https://hcaptcha.com/signup>.
2. Add your domain (for local work add `localhost`).
3. Copy the **site key** — a UUID — into `.env`:

```dotenv
HCAPTCHA_SITE_KEY=0a1b2c3d-4e5f-6789-abcd-ef0123456789
```

4. Copy the **secret key** into Supabase, never into `.env`:

```
Supabase Dashboard -> Authentication -> Settings -> Captcha
  Provider: hCaptcha
  Secret:   <the secret key from hCaptcha>
```

Supabase verifies every token against that secret server-side. The browser only
ever holds the public site key.

Leave `HCAPTCHA_SITE_KEY` empty and the widget is skipped entirely, so demo mode
and local development need no keys at all.

---

## 6. Generate the browser configuration

```bash
npm run env:build
```

The script reads `.env` and rewrites `assets/js/config.js`. Expected output for
a correct configuration:

```
wrote assets/js/config.js  (mode: supabase, key: publishable)
```

For an incomplete one:

```
warning: SUPABASE_URL is still the template placeholder
warning: no browser key supplied; the app will stay in demo mode
wrote assets/js/config.js  (mode: demo, key: none)
       the application will start in demo mode until the values above are fixed
```

### Exit codes

| Code | Meaning |
|---|---|
| `0` | Configuration written. Check the reported mode to know whether Supabase is in use. |
| `1` | A problem was found. `config.js` was still written, but blank, so the app runs in demo mode. Read the `error:` lines. |

### Mode

| Mode | Condition | Behaviour |
|---|---|---|
| `supabase` | A valid URL and browser key | Reads and writes go to your Supabase project |
| `demo` | Either value missing, a placeholder, or rejected | Local sample data; the full interface still works |

Demo mode is the safe default. It is what makes the project demonstrable before
a backend exists, and it means a half-finished `.env` cannot break the site.

---

## 7. Verify and reload

1. Open the browser console.
2. Confirm `window.LMC_CONFIG.SUPABASE_URL` is not empty.
3. Confirm `window.LMC.db.isDemo` is `false`.
4. Reload the page. The recipe feed should now read from your database.

If `isDemo` is still `true`, the generated values were blank. Re-read the
`error:` and `warning:` lines from step 5.

---

## 8. Checklist

- [ ] `cp .env.example .env` completed
- [ ] `schema.sql` executed in the Supabase SQL Editor
- [ ] `SUPABASE_URL` set to `https://<ref>.supabase.co`
- [ ] `SUPABASE_PUBLISHABLE_KEY` set, and the legacy `SUPABASE_ANON_KEY` line
      commented out
- [ ] `npm run env:build` reports `mode: supabase`
- [ ] Browser console shows `window.LMC.db.isDemo === false`
- [ ] `git status` does not list `.env`
- [ ] Google enabled in Supabase → Authentication → Providers → Google, or the
      sign-in screen shows no Google button (it hides itself until enabled)
- [ ] hCaptcha site key in `.env` and secret in Supabase → Authentication →
      Settings → Captcha, or `HCAPTCHA_SITE_KEY` left blank to skip the captcha

---

## 9. Deployment

`assets/js/config.js` is generated locally and committed, so a static host
serves a working build without further configuration.

If you would rather keep the values out of the repository entirely:

1. Remove `assets/js/config.js` from tracking:
   ```bash
   git rm --cached assets/js/config.js
   ```
2. Remove the `!assets/js/config.js` allow-list line from `.gitignore` and add
   `assets/js/config.js` as an ignored path.
3. Define `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in your hosting
   platform's environment settings.
4. Run `npm run env:build` as part of the platform's build command.

Also add your production origin to **Authentication → URL Configuration →
Redirect URLs** in Supabase, or email confirmation links will not return to the
deployed application.

---

## 10. Rotating a key

1. Create the new key in **Settings → API Keys**.
2. Replace the value in `.env`.
3. Run `npm run env:build`.
4. Commit the regenerated `config.js` and deploy.
5. Once traffic is confirmed on the new key, disable the old one in the
   dashboard.

Because the browser key is public, rotation is about revoking an exposed
credential, not about hiding it. Row-level security applies identically to any
publishable key.
