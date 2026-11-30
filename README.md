# Let Me Cook

A recipe-sharing web application with community cooksnaps.

**Course:** Software Engineering (SE20261)
**Institution:** President University, Informatics Study Programme
**Repository:** <https://github.com/Kklmfir/se20261>
**Team:** Group 5 SE IT3-2025

---

## Table of Contents

1. [Overview](#1-overview)
2. [Features](#2-features)
3. [Technology Stack](#3-technology-stack)
4. [Project Structure](#4-project-structure)
5. [Installation](#5-installation)
6. [Configuration](#6-configuration)
7. [Usage](#7-usage)
8. [Database Schema](#8-database-schema)
9. [Security Model](#9-security-model)
10. [Design System](#10-design-system)
11. [Deployment](#11-deployment)
12. [Verification](#12-verification)
13. [Roadmap](#13-roadmap)
14. [Contributing](#14-contributing)
15. [License](#15-license)

---

## 1. Overview

Let Me Cook is a web application for publishing, discovering, and discussing recipes.
Its distinguishing feature is the **cooksnap**: a photograph of the dish as actually
prepared by another user, attached directly to a comment on the recipe. A recipe is
therefore not a static document but the starting point of a shared activity.

The application was developed as the final project of the Software Engineering course
(SE20261) at President University.

### Design constraint: no build step

The project deliberately avoids a bundler, a package manifest for runtime dependencies,
and a compiled artefact. React 18 and htm are loaded from a CDN; Supabase provides the
backend. The consequences are:

| Implication | Effect |
|---|---|
| No toolchain required | `index.html` opens directly in a browser |
| Deployment is a file upload | Compatible with Vercel, Netlify, GitHub Pages |
| Readable source | No transpiled output; suitable for academic review |
| No dependency pinning at build time | The trade-off; see [Technology Stack](#3-technology-stack) |

This choice suits an academic deliverable and a small production surface. A project
requiring server-side rendering, route-level code splitting, or a large team would be
better served by a framework such as Next.js.

---

## 2. Features

### Implemented

| Capability | Description |
|---|---|
| Recipe feed | Grid of published recipes with image, author, like and comment counts |
| Search | Filters on title, description, and author as the user types |
| Sorting | Newest, most liked, or recipes completing within 30 minutes |
| Recipe detail | Full image, cooking time, servings, description, comments |
| Likes | Optimistic UI update, reconciled against the server |
| Bookmarks | Save recipes for later; listed on the profile page |
| Recipe authoring | Title, description, cooking time, servings, image |
| Draft support | Save without publishing to the feed |
| Comments | Threaded discussion beneath each recipe |
| Cooksnaps | One photograph per comment, with a full-size lightbox |
| Authentication | Email and password via Supabase Auth |
| Theming | Light, dark, or automatic following the operating system |
| Localisation | Indonesian and English, detected then user-overridable |
| Responsive layout | Single column on mobile, grid on desktop |

### Planned

- Administrative panel for ingredient management and content moderation
- Structured ingredient lists per recipe (`recipe_ingredients`)
- Filtering by ingredient rather than free text
- Recipe editing

### Implementation notes

- **No theme flash.** A blocking script in `<head>` resolves the stored theme and
  language before the first paint, so dark mode does not flash white on load.
- **Language detection** consults `navigator.language` and the resolved time zone
  (`Asia/Jakarta`, `Asia/Makassar`, and similar), so an English-configured device
  located in Indonesia still receives the Indonesian interface.
- **Client-side image compression.** Photographs are downscaled to a maximum edge of
  1280 pixels and encoded as JPEG at quality 0.82 before upload, reducing a typical
  phone photograph from several megabytes to roughly 150 kilobytes.
- **Demo mode.** Without credentials the application serves local sample data, so the
  full interface can be demonstrated and reviewed before any backend is provisioned.

---

## 3. Technology Stack

| Layer | Technology | Rationale |
|---|---|---|
| User interface | React 18 (CDN) | Reactive components without a bundler |
| Templating | htm 3 | JSX-like template literals, no transpilation |
| Styling | Hand-written CSS with custom properties | Full control of theming; no utility-class dependency |
| Typography | Poppins (headings), EB Garamond (body) | Both licensed under the SIL Open Font License |
| Database | Supabase, PostgreSQL | Relational model matching the project ERD |
| Authentication | Supabase Auth | Email and password, integrated with row-level security |
| Object storage | Supabase Storage | Public bucket for recipe and cooksnap images |
| Hosting | Vercel | Static deployment from GitHub |

### Trade-offs

Loading React from a CDN removes the build step but also removes control over
dependency versions and adds a runtime dependency on a third-party host. For a project
of this scope the simplification is worth the trade; a production deployment should
vendor or pin these assets and serve them from the same origin.

### Attribution

- React — MIT License
- htm — Apache License 2.0
- Supabase JS client — Apache License 2.0
- Poppins, EB Garamond — SIL Open Font License 1.1

---

## 4. Project Structure

```
se20261/
├── index.html                     Document shell: metadata, fonts, script order
├── schema.sql                     Complete Supabase schema, idempotent
├── .env.example                   Credential template (committed)
├── .gitignore                     Secret and artefact exclusions
├── package.json                   Optional convenience scripts
├── README.md                      Project documentation
├── CONFIGURATION.md               Step-by-step .env walkthrough
├── LICENSE
├── scripts/
│   └── build-env.js               Reads .env, generates assets/js/config.js
└── assets/
    ├── css/
    │   └── style.css              Design tokens and every component style
    └── js/
        ├── theme-bootstrap.js     Anti-flash theme and language, pre-paint
        ├── config.js              Generated browser configuration
        ├── i18n.js                Indonesian and English dictionaries
        ├── theme-manager.js       useThemeLang hook and persistence
        ├── supabase-client.js     Client initialisation and demo store
        ├── api-auth.js            Sign up, sign in, sign out, current user
        ├── api-recipes.js         List, create, like, bookmark, delete
        ├── api-comments.js        Comments and cooksnap attachment
        ├── api-storage.js         Image compression and upload
        ├── components.js          Header, card, form, profile, auth modal
        ├── components-detail.js   Recipe detail, composer, lightbox
        └── app.js                 Application shell, routing, state
```

### Load order

Module dependencies are resolved through plain script order, so the sequence in
`index.html` is significant:

```
config → i18n → theme-manager → supabase-client → api-* → components → app
```

Each module exposes its public surface through a single `window.LMC` namespace rather
than defining loose globals.

---

## 5. Installation

### 5.1 Requirements

| Requirement | Version | Necessity |
|---|---|---|
| A modern browser | Current Chrome, Firefox, Edge, or Safari | Required |
| Node.js | 18 or later | Required only for `npm run env:build` |
| Python 3 | 3.7 or later | Alternative to Node for a local server |
| Supabase project | Free tier sufficient | Required only for live data |

### 5.2 Clone the repository

```bash
git clone https://github.com/Kklmfir/se20261.git
cd se20261
```

### 5.3 Run without a backend

Open `index.html` in a browser. The application starts in demo mode with six sample
recipes, four comments, and a local session store. No installation step is required.

For a local HTTP server, which is preferable when testing the authentication flow:

```bash
# Option A: Node
npm run dev

# Option B: Python
python3 -m http.server 5173

# Option C: any static server
npx serve .
```

Then open <http://localhost:5173>.

### 5.4 Connect a Supabase project

1. Create a project at <https://supabase.com>. The free tier is sufficient.
2. Open the **SQL Editor**, paste the complete contents of `schema.sql`, and run it.
   The script is idempotent and creates:
   - seven tables: `profiles`, `ingredients`, `recipes`, `recipe_ingredients`,
     `comments`, `bookmarks`, `likes`
   - indexes and triggers maintaining `like_count` and `comment_count`
   - the `handle_new_user` trigger, which creates a profile on registration
   - 23 row-level security policies
   - the `recipe-images` storage bucket together with per-user upload policies
   - a seed of 28 ingredient names
3. Retrieve the **Project URL** and **anon public key** from
   **Project Settings → API**.
4. Follow [Configuration](#6-configuration) to supply the values.
5. Reload the page. The application detects the credentials and leaves demo mode.

Optionally, disable **Confirm email** under **Authentication → Providers → Email** so
that newly registered users are signed in immediately. This is convenient during a
project demonstration but is not recommended for a public deployment.

---

## 6. Configuration

Credentials are never committed. The repository contains `.env.example`, a template
with placeholder values; the working file `.env` is excluded by `.gitignore`.

A detailed walkthrough, including where to find each value in the Supabase dashboard
and what format it must have, is in [CONFIGURATION.md](CONFIGURATION.md). The summary
below covers the essentials.

### 6.1 Create the environment file

```bash
cp .env.example .env
```

### 6.2 Required values

Only two values are required. Edit `.env` and supply them:

```dotenv
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-publishable-key
```

| Variable | Where to obtain it | Format |
|---|---|---|
| `SUPABASE_URL` | Settings → Data API | `https://<project-ref>.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | Settings → API Keys | `sb_publishable_<random>_<checksum>` |

Supabase is retiring the legacy `anon` and `service_role` keys in early 2027. The
publishable key is the current replacement for `anon` and carries the same low
privileges. If no publishable key is available, the legacy JWT may be supplied as
`SUPABASE_ANON_KEY` instead; fill exactly one of the two lines.

### 6.3 Optional value

| Variable | Default | Meaning |
|---|---|---|
| `SUPABASE_STORAGE_BUCKET` | `recipe-images` | Bucket created by `schema.sql` |

### 6.4 Generate the browser configuration

```bash
npm run env:build
```

This reads `.env` and rewrites `assets/js/config.js`. It reports the resulting mode,
`supabase` or `demo`, and repairs common input mistakes such as a dashboard URL, a
`/rest/v1` suffix, a trailing slash, or a missing scheme.

### 6.5 Guards against leaking a secret key

The generator refuses to emit secret credentials:

- A `sb_secret_` key supplied as the browser key is rejected.
- A legacy JWT whose payload declares `"role": "service_role"` is rejected. The payload
  is decoded to detect this, since the claim is base64-encoded rather than literal.
- A secret key stored under `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY` is
  reported and never copied.

A rejected key produces a blank configuration, an explanatory error, and exit code `1`,
so the application falls back to demo mode rather than shipping a credential that
bypasses row-level security.

### 6.6 Why `config.js` is committed

The generated `config.js` is tracked in git. This is intentional. The Supabase browser
key is a public credential by design, whether it is a publishable key or the legacy
`anon` JWT: it conveys identity, not authority. Every operation it permits is
constrained by the row-level security policies defined in `schema.sql`.

Secret credentials are a different matter. They bypass row-level security. They must
never appear in this repository, in a committed `.env`, or in any file served to a
browser.

### 6.7 Repository hygiene

`.gitignore` is organised by category and excludes, among others:

- environment files, keys, certificates, and credential dumps
- dependency directories and package manager caches
- build output, coverage reports, and framework caches
- editor and operating system metadata
- logs, temporary files, and scratch directories
- local demo state exports
- database dumps and Supabase CLI working state
- archives and large binaries
- hosting platform state

Verify that a given path is excluded before committing:

```bash
git check-ignore -v .env
```

---

## 7. Usage

### 7.1 Anonymous visitors

1. **Browse.** The home page presents published recipes in a responsive grid.
2. **Search.** Typing in the search field filters results immediately.
3. **Sort.** Use *Popular* to order by like count, or *Quick* to show recipes requiring
   30 minutes or less.
4. **Open a recipe.** Select its image or title.
5. **Read comments and cooksnaps.** Photographs submitted by other users appear beneath
   their comments; select one to view it at full size.

Anonymous visitors can read everything. Likes, bookmarks, recipe authoring, and comments
require an account, and the interface opens the authentication dialog when such an action
is attempted.

### 7.2 Registered users

1. **Register.** Select *Sign In* at the upper right, then the *Sign Up* tab. Supply a
   username, an email address, and a password of at least six characters.
2. **Like a recipe.** Use the heart control on the detail page. The interface updates
   immediately and reconciles with the server; selecting it again removes the like.
3. **Bookmark a recipe.** Use the bookmark control on a card or detail page. Saved
   recipes are counted on the profile page.
4. **Publish a recipe.** Open *Write Recipe*:
   - enter a title and the preparation steps (both required)
   - upload a photograph, which is compressed automatically, or paste an image URL
   - optionally supply cooking time and serving count
   - select *Publish* to place it in the feed, or *Save as draft* to keep it private
5. **Comment with a cooksnap.** On a detail page, write the comment, then select
   *Attach cooksnap* and choose a photograph. It is displayed with a `COOKSNAP` badge.
6. **Delete.** Comments and recipes you own expose a delete control. Deletion requires
   confirmation for recipes.

### 7.3 Theme and language

Select the sun or moon icon at the upper right to open the settings panel.

- **Theme:** Light, Dark, or Automatic. Automatic follows the operating system setting
  and responds immediately when it changes.
- **Language:** Indonesian or English. If no explicit choice has been recorded, the
  application infers one from the device language and time zone.

Both preferences persist in `localStorage` across sessions.

### 7.4 Demo mode

When no credentials are configured, the application operates on local sample data.

| Behaviour | Detail |
|---|---|
| Sample content | Six recipes and four comments |
| Session | A local, non-authoritative user record |
| Persistence | `localStorage`, approximately 5 MB |
| Storage pressure | When the quota is reached, embedded photographs are discarded from the oldest entries rather than losing the whole store |

To restore the initial demo state, open the browser developer tools and clear local
storage for the origin.

---

## 8. Database Schema

```
profiles ──┬─< recipes ──┬─< recipe_ingredients >── ingredients
 (auth)    │             ├─< comments
           │             ├─< bookmarks
           │             └─< likes
           └─< comments / bookmarks / likes (user_id)
```

| Table | Key columns |
|---|---|
| `profiles` | `id` (UUID referencing `auth.users`), unique `username`, `role` (`user` or `admin`), `avatar_url` |
| `recipes` | `user_id`, `title`, `description`, `image_url`, `status` (`draft` or `published`), `cook_minutes`, `servings`, `like_count`, `comment_count` |
| `ingredients` | unique `name`; managed by administrators |
| `recipe_ingredients` | composite primary key `(recipe_id, ingredient_id)` with `quantity` |
| `comments` | `user_id`, `recipe_id`, `content`, `cooksnap_image_url` |
| `bookmarks` | composite primary key `(user_id, recipe_id)` |
| `likes` | composite primary key `(user_id, recipe_id)` |

Composite primary keys on `bookmarks` and `likes` prevent duplicate rows at the database
level rather than relying on application logic.

`like_count` and `comment_count` are maintained by PostgreSQL triggers. The feed can
therefore be rendered without aggregate queries, and the counts remain correct even for
writes that do not pass through the application.

---

## 9. Security Model

Access control is enforced entirely by row-level security in PostgreSQL. The anon key
carries no authority of its own.

| Table | Read | Write |
|---|---|---|
| `profiles` | Anyone | Own row only |
| `recipes` | Published rows, or own rows | Own rows only; delete also permitted to administrators |
| `comments` | Anyone | Own rows only; delete also permitted to administrators |
| `likes` | Anyone | Own rows only |
| `bookmarks` | Own rows only | Own rows only |
| `ingredients` | Anyone | Administrators only |
| `recipe_ingredients` | Anyone | Owner of the parent recipe |
| Storage objects | Public read | Write restricted to the caller's own folder |

Administrative status is resolved by the SQL function `public.is_admin()`, evaluated with
`security definer`. It cannot be spoofed from the client.

Additional properties:

- The `handle_new_user` trigger creates the profile row server-side during registration.
  A client-side fallback exists for projects where the trigger was added after users
  already existed, and is supported by a corresponding insert policy.
- Storage objects are namespaced by user identifier. A policy constrains writes to
  `recipe-images/<auth.uid()>/`, so one user cannot overwrite another's images.
- Image uploads are limited by size after client-side compression, and the bucket
  accepts only image content types.

---

## 10. Design System

### 10.1 Palette

Derived from the Coolors palette
[`03071e` through `ffba08`](https://coolors.co/03071e-370617-6a040f-9d0208-d00000-dc2f02-e85d04-f48c06-faa307-ffba08).

| Token | Light | Dark |
|---|---|---|
| Brand | `#d00000` | `#ff5a2b` |
| Accent | `#faa307` | `#ffba08` |
| Background | `#fffaf5` | `#03071e` |
| Surface | `#ffffff` | `#0d1026` |
| Border | `#eddfd0` | `#2a1c33` |
| Primary text | `#03071e` | `#fdf6ee` |

The brand colour differs between modes by necessity. `#d00000` does not achieve
sufficient contrast against the dark background, and `#ff5a2b` does not against the
light one.

### 10.2 Typography

Two families, both freely licensed:

- **Poppins** — headings, buttons, labels. SIL Open Font License 1.1.
- **EB Garamond** — body text. SIL Open Font License 1.1.

Cambria and Georgia are retained in the CSS fallback stack. Cambria is proprietary and
cannot be distributed as a web font, but will be used by systems on which it is already
installed.

### 10.3 Theming mechanism

Themes are expressed as custom properties on `:root` and `html[data-theme="dark"]`.
Switching a single attribute on the document element therefore restyles the entire
interface without re-rendering components. The stored preference is `light`, `dark`, or
absent, where absence means automatic: the stylesheet follows `prefers-color-scheme`
with no JavaScript in the render path.

### 10.4 Accessibility

- All interactive controls are reachable by keyboard and expose a visible focus ring.
- Stateful controls publish `aria-pressed` or `aria-current`.
- Dialogs use `role="dialog"` with `aria-modal`, dismiss on `Escape`, and return focus.
- Motion is suppressed under `prefers-reduced-motion: reduce`.
- Text and background pairs are chosen per mode to maintain contrast.

---

## 11. Deployment

### 11.1 Vercel

1. Push the repository to GitHub.
2. In Vercel, select **Add New Project** and import the repository.
3. Set **Framework Preset** to *Other*. Leave the build command empty and the output
   directory as the repository root.
4. Deploy. Subsequent pushes to `main` trigger redeployment.

### 11.2 Credentials in a hosted environment

`assets/js/config.js` is generated from `.env` and committed, so a hosted deployment
works without environment variables configured in the platform. If you prefer to keep
the values out of the repository entirely, remove `assets/js/config.js` from tracking
and generate it during the platform's build step instead:

```bash
npm run env:build
```

Then define `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in the hosting platform's
environment settings.

### 11.3 Authentication redirect URLs

After deployment, add the production origin to **Authentication → URL Configuration →
Redirect URLs** in Supabase. Without this entry, email confirmation links will not return
to the deployed application.

### 11.4 Static alternatives

The application is a directory of static files. Any host capable of serving them works
without configuration, including GitHub Pages and Netlify.

---

## 12. Verification

Each capability was exercised in a real browser session, not inferred from source code.
The observations below were recorded from those sessions.

| Check | Observation |
|---|---|
| Feed rendering | Six recipe cards rendered from the sample dataset |
| Search | Query `soto` returned one result; an unmatched query produced the empty state |
| Sorting | *Quick* returned four recipes, ordered by cooking time |
| Registration | Header updated to the account initial and username |
| Authorization guard | An anonymous like attempt opened the authentication dialog and displayed a notice |
| Likes | Control changed to the liked state; count increased from 148 to 149 |
| Bookmark persistence | State survived a page reload |
| Comment submission | Comment stored, `COOKSNAP` badge rendered, image displayed |
| Image compression | A 127 KB PNG was reduced to approximately 45 KB at a maximum edge of 1280 px |
| Comment deletion | Count decreased from three to two |
| Session persistence | Session, likes, bookmarks, comments, and photographs all survived reload |
| Localisation | Detail view rendered correctly in English: *Back*, *Liked*, *Comments & Cooksnaps*, *Attach cooksnap* |
| Theme switching | Light and dark produced distinct rendered output, confirmed by differing capture hashes |
| Automatic theme | Responded to a change in the emulated system preference |
| Language inference | `id-ID` and `Asia/Jakarta` produced Indonesian; `en-US`, `de-DE`, and `ja-JP` produced English |
| Degraded backend | With credentials set but the endpoint unreachable, the application fell back to demo mode and remained fully usable |
| Direct file access | Fully functional when opened via `file://` |
| Configuration generator | Twelve cases exercised: placeholder, valid publishable key, legacy anon JWT, `sb_secret_` rejection, `service_role` rejection, service role in its own variable, malformed key, missing URL, dashboard URL repair, API-path repair, missing scheme repair, and precedence when both keys are set. All twelve produced the expected mode and exit code. |
| JavaScript syntax | All twelve modules passed `node --check` |
| Localisation parity | 106 keys in Indonesian, 106 in English, no gaps |
| Schema validity | `schema.sql` parsed by the PostgreSQL grammar: 85 statements, no errors |
| Ignore rules | `.env`, key files, `node_modules`, build output, and logs confirmed excluded; `.env.example` confirmed tracked |

---

## 13. Roadmap

- [x] Database schema, row-level security, storage policies
- [x] Feed, search, sorting, recipe detail
- [x] Email and password authentication
- [x] Likes, bookmarks, comments, cooksnaps
- [x] Theming and localisation
- [ ] Administrative panel: ingredient management, content moderation
- [ ] Structured ingredient input using `recipe_ingredients`
- [ ] Filtering by ingredient
- [ ] Recipe editing
- [ ] Comment notifications

---

## 14. Contributing

This is an academic project, but review and discussion are welcome through
[Issues](https://github.com/Kklmfir/se20261/issues).

```bash
git checkout -b feature/description
git commit -m "feat: description of change"
git push origin feature/description
```

Commit messages follow the Conventional Commits format. Do not commit `.env` or any
credential not intended for public distribution.

---

## 15. License

Source code is released under the [MIT License](LICENSE).
Poppins and EB Garamond are distributed under the
[SIL Open Font License 1.1](https://openfontlicense.org/).

---

## Team

**Group 5 SE IT3-2025** — Software Engineering (SE20261)
Informatics Study Programme, President University
