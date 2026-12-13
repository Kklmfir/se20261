# Developer Handbook

This document defines the current technical baseline for Let Me Cook. It is the primary reference for maintainers, future students, contributors, and automated development assistants.

## 1. Project Mission

Let Me Cook is a static, no-build community recipe application designed for academic demonstration and continued small-team development.

Core product principles:

1. Public browsing is available without an account.
2. Personal actions require authentication.
3. Demo mode must remain usable when Supabase is unavailable.
4. Live mode must enforce permissions through Supabase RLS.
5. The interface must remain readable in Indonesian and English.
6. The project should remain simple enough for students to understand and maintain.

## 2. Technology Constraints

Keep the following constraints unless the team deliberately approves a migration:

- React 18 via CDN
- htm via CDN
- Plain JavaScript with the `window.LMC` namespace
- No bundler or transpiler
- Plain CSS with custom properties
- Supabase for PostgreSQL, Auth, and Storage
- Static hosting
- State-based, in-application routing

Do not introduce a framework, build pipeline, router, state manager, or styling library solely for convenience. Any architectural migration should be documented, tested, and reviewed.

## 3. Source Layout

| Path | Responsibility |
|---|---|
| `index.html` | Metadata, fonts, libraries, and script load order |
| `assets/css/style.css` | Design tokens and component styles |
| `assets/js/theme-bootstrap.js` | Theme and language before first render |
| `assets/js/theme-manager.js` | Runtime theme/language state |
| `assets/js/i18n.js` | Localisation dictionaries |
| `assets/js/regions.js` | Indonesian region data |
| `assets/js/config.js` | Public generated browser configuration |
| `assets/js/supabase-client.js` | Supabase client and demo store |
| `assets/js/auth-engine.js` | Shared authentication behaviour |
| `assets/js/api-auth.js` | Authentication/profile API wrapper |
| `assets/js/api-recipes.js` | Recipe/like/bookmark API wrapper |
| `assets/js/api-comments.js` | Comment API wrapper |
| `assets/js/api-notifications.js` | Notification API wrapper |
| `assets/js/api-storage.js` | Image compression and upload |
| `assets/js/components.js` | Shared UI and recipe/auth components |
| `assets/js/components-detail.js` | Recipe detail and comments |
| `assets/js/components-profile-edit.js` | Profile/account forms |
| `assets/js/app.js` | Main state, views, and navigation |
| `schema.sql` | Database source of truth |
| `supabase/migrations/` | Focused repair scripts for an existing database |
| `supabase/seed/` | Sample data: ten accounts, eight recipes |
| `scripts/build-env.js` | Environment-to-browser configuration generator |
| `scripts/e2e-test.js` | End-to-end functional test suite |
| `scripts/serve.js` | Tiny static server for local testing |
| `assets/js/captcha-image.js` | The captcha picture: loads it and checks the answer |
| `assets/js/components-captcha.js` | The captcha field: picture, input, refresh |

`LMC.ui.PasswordField` is the password box with the reveal button. Use it
instead of a bare `type="password"` input, so every password in the
application behaves the same way: hidden by default, visible only when
the user presses the eye.

## 4. Script Load Order

Scripts are loaded explicitly in [index.html](index.html). The order is part of the architecture:

```text
config
→ regions
→ i18n
→ theme manager
→ Supabase client
→ auth engine
→ captcha (third-party widget, optional)
→ captcha image
→ API modules
→ UI components
→ captcha field
→ application shell
```

Adding a script requires updating `index.html` and documenting its dependencies.

## 5. Shared Runtime Namespace

The global namespace is `window.LMC`.

Use existing namespaces:

```text
LMC.ui             React UI components
LMC.api.auth       Authentication and profile operations
LMC.api.recipes    Recipe, like, and bookmark operations
LMC.api.comments   Comment operations
LMC.api.storage    Storage operations
LMC.db             Supabase/demo database abstraction
LMC.theme          Theme/language functions
LMC.i18n           Dictionaries and translation helper
```

Do not create unscoped global variables. Export small, stable surfaces through `window.LMC`.

## 6. Visual System

### 6.1 Core Look

- Calm and editorial
- Minimal
- Neutral
- Restrained borders and spacing
- No decorative gradients
- Small-to-medium radii
- Red as the dominant accent
- Images provide much of the visual emphasis

### 6.2 CSS Tokens

Use existing CSS custom properties rather than repeating hard-coded values:

- `--accent`
- `--accent-hover`
- `--accent-subtle`
- `--danger`
- `--text-strong`
- `--text-body`
- `--text-muted`
- `--text-faint`
- `--surface`
- `--surface-sunken`
- `--surface-raised`
- `--rule`
- `--rule-strong`
- `--field-bg`
- `--field-border`
- `--overlay`
- `--focus-ring`
- `--font-sans`
- `--fs-*`
- `--fw-*`
- `--sp-*`
- `--r-*`
- `--dur`
- `--ease`

Implement theme differences through these variables, not separate rewrites of each component.

### 6.3 Colour Palette

Light theme:

| Purpose | Value |
|---|---|
| Accent | `#d00000` |
| Accent hover | `#b00000` |
| Accent subtle | `#fdf2f2` |
| Primary text | `#111111` |
| Body text | `#333333` |
| Muted text | `#5c5c5c` |
| Surface | `#ffffff` |
| Sunken surface | `#f7f7f7` |
| Rules | `#e4e4e4` |

Dark theme:

| Purpose | Value |
|---|---|
| Accent | `#ff4d4d` |
| Accent hover | `#ff6b6b` |
| Accent subtle | `#2a1414` |
| Primary text | `#f2f2f2` |
| Body text | `#d4d4d4` |
| Muted text | `#a8a8a8` |
| Surface | `#171717` |
| Sunken surface | `#121212` |
| Elevated surface | `#1f1f1f` |
| Rules | `#2b2b2b` |

Red is reserved for accent actions and destructive states. Do not introduce arbitrary category or status colours.

### 6.4 Typography

Poppins is the implemented interface font. EB Garamond is loaded but is not currently applied by the CSS.

Font weights:

- Regular: `400`
- Medium: `500`
- Semibold: `600`
- Bold: `700`

Type scale:

- `12px`
- `13px`
- `15px`
- `16px`
- `18px`
- `22px`
- `28px`
- `34px`

Fallback stack:

```text
Poppins
→ -apple-system
→ BlinkMacSystemFont
→ Segoe UI
→ Roboto
→ Helvetica Neue
→ Arial
→ sans-serif
```

Do not apply EB Garamond broadly unless a formal typographic redesign is approved.

### 6.5 Spacing and Radius

- Base spacing unit: `4px`
- Standard card/panel radius: `6px–8px`
- Button/field radius: `4px`
- Filter chips: pill
- Ingredient filter row: a label followed by filter chips
- Notification rows: icon, text, relative time, optional action
- Comment history rows: recipe title, relative time, content, optional media
- Avatars: circular

Prefer borders and neutral surfaces to decorative shadows.

### 6.6 Layout

- Desktop sidebar: `248px`
- Collapsed sidebar: `64px`
- Top bar: `64px`
- Main container: maximum `1120px`
- Recipe detail: maximum `760px`
- Recipe grid minimum: `260px`
- Category grid minimum: `180px`

Responsive boundaries:

- `1024px`: sidebar becomes icon-only
- `700px`: sidebar becomes a fixed mobile drawer
- `640px`: narrow form/link layouts collapse

## 7. Component Patterns

Preserve the existing components:

- Sidebar navigation
- Sticky top bar
- Recipe cards
- Category tiles
- Filter chips
- Primary/outline/ghost/danger buttons
- Fields and textareas
- Dropdown menus
- Modal dialogs
- Toast notifications
- Comments and cooksnaps
- Circular profile avatars
- Profile statistics
- Empty and sign-in states

Do not introduce a parallel visual component library.

## 8. React and htm Conventions

Use:

- `React.useState`
- `React.useEffect`
- `React.useMemo`
- `React.useCallback`
- htm templates from `window.LMC.ui.html`

Keep components small enough to remain understandable. Reuse UI components instead of recreating fields, avatars, menus, buttons, and modal shells.

Use stable keys based on database IDs or unique local IDs.

## 9. API Abstraction

Established API shapes:

```javascript
{ data: value, error: null }
{ data: null, error: errorObject }
```

Special writes may include fields such as `saved`, `liked`, `demo`, or `path`, but public result shapes should remain backward-compatible.

Recipe rows are returned in one flat shape in both modes:

```javascript
{
  id, user_id, title, description, image_url, video_url,
  status, cook_minutes, servings, category, steps,
  ingredients: [{ name, quantity }],
  author, avatar_url, likes, comments, created_at
}
```

The demo store keeps ingredients as `[name, quantity]` pairs internally;
`api-recipes.js` normalises them so the UI always sees objects.

For every data feature:

1. Add or update database policy if live mode requires it.
2. Implement the live Supabase path.
3. Implement or preserve the demo path.
4. Add loading/error/empty states.
5. Add localisation keys.
6. Verify themes and responsive layouts.

## 10. Database Rules

The database source of truth is [schema.sql](schema.sql).

- Use idempotent SQL or migrations for future schema changes.

- `schema.sql` holds the structure. Sample data does not belong in it:
  it goes into `supabase/seed/`, one script per set of data.

- A repair script in `supabase/migrations/` is written for a database that
  is already in production. `schema.sql` always gets the same change
  first, so a fresh database never needs the script.

- Every column added after a table was first created needs its own
  `alter table ... add column if not exists` statement. `create table if
  not exists` does nothing on an existing table, so without the
  statement a live database keeps its original shape and the feed query
  fails with SQLSTATE 42703.

- Name the foreign key when embedding a relationship. Once `comments`
  points at both `recipes` and `profiles`, PostgREST sees two paths
  from `recipes` to `profiles` and refuses the embed with
  `PGRST201 Could not embed because more than one relationship was
  found`. Write `profiles!recipes_user_id_fkey(username, avatar_url)`
  instead of `profiles(username, avatar_url)`.
- Enable RLS on every exposed table.
- Add read/write policies for each operation.
- Add indexes for common filters and joins.
- Keep public content while nulling deleted authors.
- Keep likes/bookmarks personal.
- Use triggers for derived counters and profile lifecycle.
- Never expose `deleted_accounts`, `auth_codes`, `captcha_challenges`, or
  `captcha_glyphs` through client policies.
- Store verification codes as hashes.
- Render the captcha as text, or hand the answer to the browser.
- Use `security definer` only for narrow, intentional operations.

## 11. Authentication and Profile Rules

- Registration requires username, email, and password of at least six characters.
- Profile links are limited to three.
- A draft is visible to its owner only. The feed holds published recipes, so
  the own-recipe list (`api-recipes.myRecipes`) is the way the owner reaches
  one. Editing a draft offers both publishing it and keeping it a draft.
- The sidebar holds a drafts entry, right under Write Recipe. It is private to
  the owner, so the sidebar only offers it to a signed-in account
  (`counts.drafts` is `undefined` for a guest).
- A camera capture inside the page is `PhotoCapture` in `components.js`. Do
  not use `<input type="file" capture="...">` for it: the browser honours the
  capture attribute on a phone only, and falls back to the file manager on a
  desktop. The component opens `getUserMedia` itself, draws a frame onto a
  canvas, and hands the File to `onDone`, the same way `VideoRecorder` does.
- The camera serves one thing at a time. `claimCamera` in `components.js`
  keeps a single holder: whoever asks for the camera shuts the previous one
  down, so the photo camera and the video recorder never fight over it.
- `facingMode` is always `ideal`, never an exact constraint. An exact
  constraint makes the browser refuse the request on a desktop webcam.
- A live preview needs its stream on the element: React cannot set
  `srcObject` as an attribute, so it is set through a ref.
- `describeMediaError` in `api-storage.js` turns the browser's error name
  into a reason the page can explain: denied, missing, busy, or blocked.
  A blocked camera needs the site settings, so it is told apart from a
  permission the user simply dismissed.
- The footer holds links to the pages of the app and to the repository.
  The page links carry a route name and are walked to with the same
  `navigate` the sidebar uses; the project links carry a full address
  and open in a new tab. The repository address lives in one place,
  `REPO_URL` in `components.js`.
- `PhotoCapture` and `VideoRecorder` take a `compact` flag. In the compact
  form they are a single button, for a place that already carries other
  buttons of its own. The comment box uses it.
- Account deletion preserves public recipes/comments and removes private profile data.
- The deleted email is tombstoned.
- Likes and bookmarks are personal.
- Google-first accounts may require initial password setup.
- Password resets require verified short-lived codes.
- Browser keys are public; authority comes from RLS.

## 12. Storage Rules

The public bucket is `recipe-images`.

Recipe/cooksnap uploads:

- Maximum edge: `1280px`
- JPEG quality: `0.82`
- Path: `<auth.uid()>/<timestamp-random>.jpg`

Avatar uploads:

- Centre-crop to square
- Resize to `512px`
- JPEG quality: `0.85`
- Store in the authenticated user's folder

Live mode must use Supabase Storage. Demo mode may use compressed data URLs.

## 13. Internationalisation

Every user-visible string must exist in both dictionaries:

- Indonesian
- English

Use dot notation such as `nav.home`, `detail.comments`, or `toast.saved`.

No hard-coded UI copy should be introduced without approved localisation-key handling.

Language detection considers:

- Saved preference
- Browser language
- Indonesian timezone

## 14. Theme Rules

Stored preferences:

```text
lmc:theme
```

Valid values:

- `light`
- `dark`
- `system`

`theme-bootstrap.js` runs before React to prevent wrong-theme flashes.

Runtime changes must update `data-theme`, persist the preference, and follow system theme changes in system mode.

## 15. Security Rules

Never commit:

- `.env`
- Supabase secret/service-role keys
- hCaptcha secret keys
- Password dumps
- Private certificates
- Database dumps
- Session tokens

Only publishable/anon browser keys belong in browser configuration.

Before committing:

```bash
git check-ignore -v .env
git --no-pager diff
```

Review [assets/js/config.js](assets/js/config.js) for public values only.

## 16. Testing and Verification

An end-to-end functional test suite lives in `scripts/e2e-test.js`. It
drives the real application in a real browser and checks the feed,
search, the ingredient filter, the categories page, the recipe detail
page, the write form, recipe editing, notifications, the comment
history, the theme and language switchers, the phone layout, and that
the browser console stays free of runtime errors.

```bash
npm run dev                # in one terminal
npm run test:e2e           # demo mode
npm run test:e2e:live      # live mode
```

The suite needs Playwright, which is not a committed dependency:

```bash
npm install --no-save playwright
npx playwright install chromium
```

The application can be forced into a mode from the URL: `?mode=demo`
runs the sample data even on a live deployment, and `?mode=live`
requires Supabase credentials.

Minimum manual validation, in addition to the suite:

1. `node --check <changed-js-file>`
2. Run `npm run dev`
3. Test demo mode
4. Test live mode when available
5. Test Indonesian and English
6. Test light, dark, and system themes
7. Test desktop, tablet, and mobile layouts
8. Test anonymous and authenticated states
9. Test loading, empty, success, and error states

## 17. Deployment

The current public deployment is hosted on Vercel: [https://se20261.vercel.app/](https://se20261.vercel.app/). It is a static deployment; local setup is optional for visitors and is intended for development and testing.

Deployment checks:

- Demo mode works
- Live configuration is valid
- Supabase redirect URLs include production origin
- Google OAuth is configured correctly
- hCaptcha domain settings match deployment
- Storage bucket and RLS policies exist
- No private credential is served

## 18. Git Workflow

Conventional Commit types:

```text
feat:
fix:
docs:
refactor:
style:
chore:
```

Recommended branches:

```text
feat/<description>
fix/<description>
docs/<description>
refactor/<description>
```

Keep commits focused and avoid unrelated formatting changes.

## 19. Definition of Done

A change is complete only when:

- Demo mode works
- Live mode remains secure
- Both languages contain the new copy
- CSS tokens are used
- Desktop/mobile layouts are verified
- Loading/error/empty states remain usable
- Database changes are included in `schema.sql`
- RLS/storage implications are documented
- Documentation is updated
- No secret is introduced
