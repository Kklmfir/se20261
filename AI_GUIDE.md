# AI Development Guide

This file is mandatory context for AI assistants working on Let Me Cook. It converts the project conventions into executable development constraints.

## 1. Priority

Follow this priority:

1. Explicit user instruction
2. Repository instructions and this guide
3. [DEVELOPER.md](DEVELOPER.md)
4. [README.md](README.md)
5. Existing implementation patterns

If instructions conflict with security or repository policy, stop and explain the conflict.

## 2. Before Editing

Read enough context:

- Entry point and script load order
- Relevant UI component
- Relevant API wrapper
- Demo and live implementations
- `schema.sql` for data or permission changes
- `supabase/seed/` for sample data
- Existing localisation keys
- Existing CSS variables and components

Use targeted reads and searches. Surface mismatches rather than silently choosing inconsistent behaviour.

## 3. Architectural Constraints

Do not:

- Introduce React frameworks or bundlers
- Replace htm with JSX
- Convert to TypeScript without an approved migration
- Add Tailwind or another CSS framework
- Add a router library unless URL routing is approved
- Add Redux, Zustand, or another state manager for local UI state
- Add server-side rendering
- Replace `window.LMC` without approval
- Duplicate demo and live UI implementations

Keep the static, plain-JavaScript architecture unless the user explicitly approves a migration.

## 4. Adding a Script or Module

Before adding a script:

1. Confirm it is needed.
2. Define its `window.LMC` surface.
3. Update script load order in `index.html`.
4. Update documentation.
5. Run `node --check`.

Before adding CSS:

1. Use existing tokens.
2. Reuse existing component patterns.
3. Add responsive rules only if necessary.
4. Verify light and dark themes.
5. Avoid inline styles except for dynamic local values.

## 5. UI and Styling

Preserve:

- Minimal editorial design
- Poppins as the current UI font
- 4px spacing rhythm
- Red as the primary accent
- Neutral surfaces
- Small radius values
- Sticky sidebar/top bar
- Existing recipe card image treatment
- Dashed empty states
- Existing modal, field, button, and navigation patterns

Do not:

- Invent a new brand palette
- Introduce decorative gradients
- Replace all components with cards
- Introduce excessive shadows
- Change major image proportions without justification
- Use a text/icon substitute when an existing icon component is available

First use existing CSS tokens. Add a token only when an approved requirement cannot be represented by existing tokens.

## 6. Responsive Rules

Verify:

- Desktop: expanded sidebar
- `≤1024px`: icon-only sidebar
- `≤700px`: mobile drawer
- `≤640px`: narrow forms collapse

Use stable minimum grid widths and one-column fallbacks. Do not hide critical actions only to preserve desktop density.

## 7. Internationalisation

Every user-visible string must have:

- Indonesian dictionary entry
- English dictionary entry

Before finishing:

```text
No untranslated UI string
No missing Indonesian key
No missing English key
No key with inconsistent naming
```

Use dot notation. Do not hard-code language-dependent prose in components unless a technical or existing label requires it.

## 8. Theme Rule

Use CSS variables and `data-theme`. Do not create separate component implementations for themes when variables suffice.

Verify:

- Light
- Dark
- System

Do not change `theme-bootstrap.js` unless anti-flash behaviour is being redesigned.

## 9. API and Demo-Live Rule

Maintain both implementations:

1. Live Supabase path
2. Demo path
3. Loading state
4. Empty state
5. Error state
6. Optimistic UI rollback where applicable

Do not implement a feature that works only in demo mode.

Do not bypass RLS. UI checks are not security boundaries.

Preserve API shapes:

```javascript
{ data: value, error: null }
{ data: null, error: errorObject }
```

Update every caller if a public API shape changes.

## 10. Database and RLS

Before a table or column change:

1. Update [schema.sql](schema.sql)
2. Make SQL changes idempotent where practical
3. Enable RLS
4. Add read/write policies
5. Add indexes
6. Consider deletion and privacy behaviour
7. Update frontend wrappers
8. Update documentation

Every column added after a table was first created needs its own
`alter table ... add column if not exists` statement.
`create table if not exists` does nothing on an existing table, so
without the statement a live database keeps its original shape and the
application query fails with SQLSTATE 42703.

Do not:

- Use service-role credentials in browser code
- Add client access to `deleted_accounts`
- Add client access to `auth_codes`, `captcha_challenges`, or `captcha_glyphs`
- Put the captcha answer in the browser, or render it as text instead of shapes
- Bring back the e-mail verification code: Supabase's SMTP only reaches
  project team members, so it never arrives for ordinary users
- Grant a SECURITY DEFINER function to `anon` without revoking PUBLIC
- Show the reset ticket, or any secret, on screen
- Store passwords in custom tables
- Store verification codes in clear text
- Trust frontend ownership checks alone

## 11. Storage

Preserve compression behaviour:

- Recipes/cooksnaps: maximum `1280px`, JPEG `0.82`
- Avatars: `512px`, centered square, JPEG `0.85`

Live upload paths must be:

```text
<authenticated-user-id>/<filename>
```

Do not allow users to overwrite or delete another user's object.

## 12. Security

Never expose or generate:

- Supabase service-role keys
- Supabase secret keys
- Database passwords
- hCaptcha secret keys

### Credentials and contact information

Nothing goes into the repository unless the owner allowed it:

- A credential belongs in `.env`, which is git-ignored. The Supabase
  browser key in `assets/js/config.js` is the one exception, and it is
  public by design: row-level security is what restricts it. A secret
  key (`sb_secret_`, or the legacy `service_role` JWT) is never allowed
  anywhere in the repository.
- A personal e-mail address belongs in `scripts/allowed-contacts.txt`,
  with a reason beside it, and nowhere else. The address published in
  the README is listed there.
- Everything else uses a made-up address, like `almer.demo@lmc.test`.

Run `npm run check:secrets` before committing. It scans the tracked
files and fails when it finds a credential or an address that is neither
allowed nor an obvious placeholder.

### The deleted-account blacklist

The tombstone in `public.deleted_accounts` is the only thing that stops a
deleted address from coming back. Two triggers on `auth.users` keep it
honest:

- `after delete` writes the tombstone, so an account removed from the
  Supabase dashboard leaves a trace just like one removed through the
  application.
- `before insert` refuses a burned address, so the block holds even when
  somebody calls the Supabase Auth API directly and skips the
  application.

Never delete from `public.deleted_accounts` to "let somebody back in".
Remove the row deliberately, in the SQL editor, on purpose.

### Function permissions

Postgres grants EXECUTE on a new function to PUBLIC. A `grant` statement
only adds rights; it never takes any away. So a SECURITY DEFINER function
is reachable by the anon key unless it is revoked, and a grant to `anon`
is a deliberate decision that has to be written down.

Two rules:

- Every function that is not on the list of client-callable RPCs gets
  `revoke execute on function ... from public, anon, authenticated;`.
  The list is the `grant execute` block at the end of [schema.sql](schema.sql).
- A function that hands out a secret, or accepts one, is never callable by
  `anon`. `issue_auth_code()` returned a verification code in clear text
  and `reset_my_password()` accepted one: together, with the anon key
  alone, they were enough to take over any account in the project. Both
  are revoked now, and the picture captcha replaced them.

When a new RPC is added, decide who may call it, then write both the
`grant` and the `revoke`.

### Password fields

Use `LMC.ui.PasswordField` for every password box. It hides the text by
default and puts the reveal button inside the field, so the password is
never left visible on screen unless the user asked for it.

### The captcha picture

The picture guards every screen that touches an account: sign in, sign
up, forgot password, and the first password of a Google-only account.
None of them asks for a six-digit code. The Google session already
proves who the user is, so that screen only needs the picture.

For a password reset the picture is checked by the server, not by the
client: `public.begin_password_reset()` takes the challenge id and the
answer and verifies them itself. The client must not call
`captcha_verify()` first, because that spends the challenge and the
server would find nothing left to check. The function hands out a
*ticket* instead of a code: the ticket names the address, lives ten
minutes and works once. `public.finish_password_reset()` spends it and
writes the new password.

A reset closes every session of that account. A ticket is the only thing
that proves the picture was solved, so it never appears on screen.

### Changing a password

`public.change_my_password()` keeps the session that made the request and
drops the others. The session id comes from the JWT claims
(`current_setting('request.jwt.claims') ->> 'session_id'`); the column
`auth.sessions.session_id` does not exist in this project, and reading it
fails every password change with SQLSTATE 42703.

### Captcha

The sign-in and sign-up forms are guarded by `public.captcha_new()` and
`public.captcha_verify()`. Two rules come with it:

- The answer never reaches the browser. It stays in
  `public.captcha_challenges` as a bcrypt hash, and the picture is drawn
  from the 5x7 bitmap font in `public.captcha_glyphs`, so the SVG holds
  `<rect>` elements and no letters.
- The captcha is checked in the API layer (`LMC.api.auth.signIn` and
  `signUp`), not in the screen. A screen that forgets to check it cannot
  open the door.

Keep `set search_path = public, extensions` on every function that calls
`crypt()` or `gen_salt()`: Supabase installs pgcrypto in the `extensions`
schema, and with `public` alone those calls fail at runtime with
"function gen_salt(unknown, integer) does not exist".

### Private API credentials

Never expose or generate:

- Supabase service-role keys
- Supabase secret keys
- Database passwords
- hCaptcha secret keys

### Credentials and contact information

Nothing goes into the repository unless the owner allowed it:

- A credential belongs in `.env`, which is git-ignored. The Supabase
  browser key in `assets/js/config.js` is the one exception, and it is
  public by design: row-level security is what restricts it. A secret
  key (`sb_secret_`, or the legacy `service_role` JWT) is never allowed
  anywhere in the repository.
- A personal e-mail address belongs in `scripts/allowed-contacts.txt`,
  with a reason beside it, and nowhere else. The address published in
  the README is listed there.
- Everything else uses a made-up address, like `almer.demo@lmc.test`.

Run `npm run check:secrets` before committing. It scans the tracked
files and fails when it finds a credential or an address that is neither
allowed nor an obvious placeholder.

### The deleted-account blacklist

The tombstone in `public.deleted_accounts` is the only thing that stops a
deleted address from coming back. Two triggers on `auth.users` keep it
honest:

- `after delete` writes the tombstone, so an account removed from the
  Supabase dashboard leaves a trace just like one removed through the
  application.
- `before insert` refuses a burned address, so the block holds even when
  somebody calls the Supabase Auth API directly and skips the
  application.

Never delete from `public.deleted_accounts` to "let somebody back in".
Remove the row deliberately, in the SQL editor, on purpose.

### Function permissions

Postgres grants EXECUTE on a new function to PUBLIC. A `grant` statement
only adds rights; it never takes any away. So a SECURITY DEFINER function
is reachable by the anon key unless it is revoked, and a grant to `anon`
is a deliberate decision that has to be written down.

Two rules:

- Every function that is not on the list of client-callable RPCs gets
  `revoke execute on function ... from public, anon, authenticated;`.
  The list is the `grant execute` block at the end of [schema.sql](schema.sql).
- A function that hands out a secret, or accepts one, is never callable by
  `anon`. `issue_auth_code()` returned a verification code in clear text
  and `reset_my_password()` accepted one: together, with the anon key
  alone, they were enough to take over any account in the project. Both
  are revoked now, and the picture captcha replaced them.

When a new RPC is added, decide who may call it, then write both the
`grant` and the `revoke`.

Only publishable/anon browser keys belong in browser configuration.

Never `.gitignore` a secret while leaving it in the repository. Remove it and rotate it if live.

## 13. Authentication

Do not weaken authentication by:

- Sending passwords to custom tables
- Treating frontend session state as authorization
- Skipping SQL ownership checks
- Removing account tombstones
- Hard-coding roles in frontend components
- Trusting `profiles.role` without RLS/policy support
- Allowing deleted emails to register again

Preserve password verification and session invalidation behaviour.

## 14. Implementation Workflow

Use this sequence:

1. Understand the requirement
2. Locate relevant files
3. Read live/demo/UI/schema paths
4. Form a small implementation plan
5. Make surgical edits
6. Add/update dictionary keys
7. Update documentation
8. Run syntax and targeted checks
9. Review for unintended changes
10. Report changed files and remaining verification

Do not replace entire files or subsystems as a shortcut.

## 15. Testing Commands

JavaScript syntax:

```bash
node --check assets/js/<changed-file>.js
```

Development server:

```bash
npm run dev
```

Configuration generation:

```bash
npm run env:build
```

End-to-end functional test (needs a running server and Playwright):

```bash
npm install --no-save playwright
npx playwright install chromium
npm run test:e2e           # demo mode
npm run test:e2e:live      # live mode
```

The application can be forced into a mode from the URL:
`?mode=demo` runs the sample data even on a live deployment, and
`?mode=live` requires Supabase credentials.

Never report success if the change was not exercised.

## 16. Verification Checklists

### UI

- [ ] Desktop
- [ ] Tablet
- [ ] Mobile
- [ ] Light
- [ ] Dark
- [ ] System
- [ ] Indonesian
- [ ] English
- [ ] Loading
- [ ] Empty
- [ ] Error
- [ ] Anonymous
- [ ] Authenticated

### Data

- [ ] Demo mode
- [ ] Live mode
- [ ] Create
- [ ] Read
- [ ] Update
- [ ] Delete
- [ ] Unauthenticated access
- [ ] Other-user access
- [ ] Owner access
- [ ] Admin access when applicable

### Security

- [ ] RLS enabled
- [ ] Owner isolation
- [ ] Public/private separation
- [ ] No service credentials
- [ ] Public browser configuration only

## 17. Documentation Rule

Update documentation when a change affects:

- Setup
- Environment variables
- Technology
- Architecture
- Database
- RLS or storage
- Visual tokens
- Breakpoints
- Components
- User behaviour
- Deployment
- Testing

Documentation must use international English.

## 18. Git and Commit Rules

Use Conventional Commits:

```text
feat: ...
fix: ...
docs: ...
refactor: ...
style: ...
chore: ...
```

Do not commit:

- `.env`
- Generated local state
- `node_modules`
- Private credentials
- Temporary files
- Unrelated formatting changes

Do not remove or reset existing user changes.

## 19. Stop Conditions

Stop and ask for clarification when:

- A major framework/backend migration is required
- A design change would substantially alter the brand
- Requirements conflict with RLS or privacy
- Missing team input changes identity/ownership data
- Supabase credentials are absent and live verification is required
- Documentation and implementation disagree and product intent is unknown

Do not infer missing student IDs or email addresses.
