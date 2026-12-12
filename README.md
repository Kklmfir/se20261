# Let Me Cook

Let Me Cook is a community recipe-sharing web application developed as the final project for **Software Engineering (SE20261)** at **President University**, Informatics Study Programme.

The project is maintained by **Group 5, IT-3 2025**. It supports recipe discovery, publishing, likes, bookmarks, comments, cooksnaps, profile management, authentication, Indonesian/English localisation, and light/dark themes.

## Live Website

The website is hosted online on Vercel and can be accessed without running the project locally:

**[Open Let Me Cook](https://se20261.vercel.app/)**

Local development is still available for contributors. Features that require authentication or persistent shared data depend on the deployed Supabase configuration.

## Documentation

- [User Manual - How to Install](INSTALLATION.md) - step-by-step setup for demo mode and live mode
- [User Manual - How to Use](USER_GUIDE.md) - how to use the application, screen by screen
- [Developer Handbook](DEVELOPER.md) - architecture, development rules, visual system, database, security, testing, deployment, and roadmap
- [AI Development Guide](AI_GUIDE.md) - mandatory instructions for AI-assisted implementation
- [Configuration Guide](CONFIGURATION.md) - complete Supabase configuration
- [Database Schema](schema.sql) - PostgreSQL schema, RLS policies, functions, triggers, and storage policies

## Team

| Member | Student ID | Email |
|---|---|---|
| Keefi Almer Firdaus | 001202500153 | keefi.firdaus@student.president.ac.id |
| Matthew | To be confirmed | `*@student.president.ac.id` |
| Basayev | To be confirmed | `*@student.president.ac.id` |
| Luis | To be confirmed | `*@student.president.ac.id` |

Unknown student IDs and email addresses must not be guessed. Update this table only after the team confirms the details.

## Features

### Implemented

- Published recipe feed
- Search across title, description, author, category, ingredients, and steps
- Newest, most-liked, and quick-recipe filters
- Ingredient filter with a per-ingredient recipe count
- Category tiles and a categories page
- Recipe detail with ingredients, steps, photos, and video
- Recipe editing and deletion for the author
- Likes and bookmarks
- Recipe publishing and draft saving
- Structured ingredient and step entry when writing a recipe
- Comments and cooksnap photos and videos
- Notifications for likes and comments on your own recipes
- "My Comments" history
- Profile editing, avatar upload, bio, location, and up to three profile links
- Email/password authentication
- Google OAuth when enabled in Supabase
- Password change and account deletion
- Light, dark, and system themes
- Indonesian and English interfaces
- Responsive sidebar and mobile navigation
- Demo mode that works without Supabase credentials

### Planned

- Administrative moderation tools
- URL-based routing

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React 18 loaded from CDN |
| Templates | htm |
| Styling | Hand-written CSS and CSS custom properties |
| Localisation | Custom JavaScript dictionaries |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Storage | Supabase Storage |
| Development server | `serve` via npm |
| Hosting | Vercel or another static host |
| Analytics | Vercel Web Analytics |

The application deliberately has no bundler and no compilation step. Browsers load plain JavaScript modules in the dependency order declared in [index.html](index.html).

## Requirements

- A modern browser
- Node.js 18 or newer for the environment generator and development server
- A Supabase project only if live database, authentication, or Storage features are required

Node.js is not required to open `index.html` directly.

## Quick Start

You can use the [hosted website](https://se20261.vercel.app/) directly, or run a local copy to develop and test changes.

### Run in demo mode

No backend credentials are required.

```bash
npm run dev
```

Open `http://localhost:5173`.

Alternatively, open `index.html` directly in a browser or serve the repository with any static HTTP server.

Demo mode uses local sample recipes and `localStorage`. Clear the site's local storage to restore the initial demo data.

### Connect Supabase

1. Create a Supabase project.
2. Open the Supabase SQL Editor.
3. Run the complete [schema.sql](schema.sql) file.
4. Optional: run the seed scripts in [supabase/seed/](supabase/seed/) to fill
   the database with ten sample accounts and eight sample recipes.
5. Copy [.env.example](.env.example) to `.env`.
6. Add the project URL and a public publishable or legacy anon key.
7. Generate the browser configuration:

```bash
npm run env:build
```

8. Start the application:

```bash
npm run dev
```

Detailed instructions and credential safety rules are in [CONFIGURATION.md](CONFIGURATION.md).

## Environment Configuration

Required values:

```dotenv
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_<key>
```

Optional values:

```dotenv
SUPABASE_STORAGE_BUCKET=recipe-images
HCAPTCHA_SITE_KEY=<hcaptcha-site-key>
```

Never put a Supabase secret key, legacy `service_role` key, hCaptcha secret key, or other privileged credential in `assets/js/config.js`, `.env` committed to Git, or any browser-served file.

## Repository Structure

```text
.
├── index.html                  Browser entry point and script load order
├── README.md                   Project overview and usage
├── INSTALLATION.md             User Manual - How to Install
├── USER_GUIDE.md               User Manual - How to Use
├── DEVELOPER.md                Development and architecture handbook
├── AI_GUIDE.md                 Rules for AI-assisted development
├── CONFIGURATION.md            Supabase setup
├── schema.sql                  Complete database and security setup
├── .env.example                Environment template
├── package.json                Development scripts
├── scripts/
│   ├── build-env.js            Generates browser configuration
│   ├── build-regions.js        Generates Indonesian region data
│   ├── enable-provider.js      Supabase provider configuration helper
│   ├── verify-google.js        Google OAuth verification helper
│   └── e2e-test.js             End-to-end functional test suite
├── supabase/
│   ├── README.md                Database files and the order to run them in
│   ├── migrations/              Repair scripts for an existing database
│   │   ├── 20261210_live_schema_repair.sql
│   │   ├── 20261211_image_captcha.sql
│   │   ├── 20261212_blacklist_guard.sql
│   │   └── 20261213_password_flow.sql
│   └── seed/                    Sample data
│       ├── 20261210_sample_content.sql  Eight sample recipes
│       ├── 20261212_dummy_users.sql      Ten sample accounts
│       ├── 20261213_dummy_activity.sql   Activity for the ten accounts
│       └── dummy-users.csv               The accounts as a spreadsheet
└── assets/
    ├── css/style.css           Design system and all component styles
    └── js/
        ├── app.js              Application shell, state, and views
        ├── components.js       Shared UI components
        ├── components-detail.js Recipe detail UI
        ├── components-profile-edit.js
        ├── api-auth.js         Authentication and profiles
        ├── api-recipes.js      Recipe, like, and bookmark operations
        ├── api-comments.js     Comment operations
        ├── api-notifications.js Notification operations
        ├── api-storage.js      Image compression and upload
        ├── supabase-client.js  Supabase client and demo store
        ├── theme-manager.js    Theme and language state
        ├── theme-bootstrap.js  Anti-flash bootstrap
        ├── i18n.js             Indonesian and English dictionaries
        ├── combobox.js         Combobox component
        └── regions.js          Indonesian region data
```

## Basic Usage

### Visitors

1. Open the home page.
2. Search or filter recipes.
3. Open a recipe to read its instructions and comments.
4. View cooksnap photos.

Visitors can browse public content. Authentication is required for likes, bookmarks, publishing, commenting, and profile management.

### Registered Users

1. Open **Sign In**.
2. Register with a username, email, and password of at least six characters.
3. Publish a recipe or save it as a draft.
4. Like or bookmark recipes.
5. Add a comment and optionally attach a cooksnap image.
6. Edit profile details and account settings.

### Theme and Language

- Theme options: Light, Dark, or System
- Languages: Indonesian or English
- Theme and language preferences persist in `localStorage`
- System theme follows `prefers-color-scheme`
- Language can be detected automatically from browser settings and timezone

## Architecture Summary

`window.LMC` is the shared application namespace. Modules are plain JavaScript and expose APIs through this namespace instead of a package build system.

The application loads modules in this order:

```text
config
→ region data
→ i18n
→ theme manager
→ Supabase client
→ authentication
→ captcha
→ API modules
→ UI components
→ application shell
```

There is no browser router package. The application stores the current view in React state. Live mode uses Supabase; demo mode uses an equivalent local data store.

## Database and Security

The database model contains:

- Profiles
- Recipes
- Ingredients
- Recipe/ingredient relationships
- Comments
- Likes
- Bookmarks
- Deleted-account tombstones
- A captcha picture that the database draws, so no e-mail code is needed
- Short-lived authentication codes for the flows that still use one

Row Level Security protects live data. Public publishing is handled through published recipe policies, while private collections and personal writes are restricted to the authenticated owner.

Storage uploads are namespaced by authenticated user ID under the `recipe-images` bucket.

The configuration generator rejects browser credentials that appear to be service-role or secret credentials.

## Development Commands

```bash
npm run dev            # Serve the project on http://localhost:5173
npm run env:build      # Generate assets/js/config.js from .env
npm run test:e2e       # Run the end-to-end functional test in demo mode
npm run test:e2e:live  # Run the end-to-end functional test in live mode
```

The end-to-end suite needs a running server and Playwright:

```bash
npm install --no-save playwright
npx playwright install chromium
```

It checks the feed, search, the ingredient filter, the categories page,
the recipe detail page, the write form, recipe editing, notifications,
the comment history, the theme and language switchers, the phone
layout, and that the browser console stays free of runtime errors.

The application can also be forced into a mode from the URL:
`?mode=demo` runs the sample data even on a live deployment, and
`?mode=live` requires Supabase credentials.

## Git and Contributions

Use descriptive feature branches and Conventional Commit messages:

```bash
git checkout -b feat/short-description
git add <files>
git commit -m "feat: add short description"
git push origin feat/short-description
```

Before committing:

- Do not commit `.env`
- Do not commit private keys or service-role credentials
- Confirm `assets/js/config.js` contains only public browser configuration
- Preserve the existing load order
- Maintain Indonesian and English key parity
- Update documentation for architectural or behaviour changes
- Test desktop, tablet, and mobile layouts

## Deployment

The project is currently deployed on Vercel at **[https://se20261.vercel.app/](https://se20261.vercel.app/)**. It can also be deployed as a static directory by Vercel, Netlify, GitHub Pages, or another static host.

For Vercel:

1. Import the GitHub repository.
2. Select **Other** as the framework.
3. Leave the build command empty.
4. Set the output directory to the repository root.
5. Add the deployed origin to Supabase Auth redirect URLs.

The repository can ship with a generated public browser configuration. If credentials must remain outside Git, remove `assets/js/config.js` from tracking and generate it during the host build step.

## License

Source code is distributed under the MIT License. Poppins and EB Garamond use the SIL Open Font License.
