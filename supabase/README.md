# Supabase folder

Everything that belongs to the database of **Let Me Cook** lives here.
There is one source of truth for the structure and the files around it
only carry data or point at what has to be applied in which order.

```text
supabase/
├── migrations/   Repair scripts for a database that already exists
└── seed/         Data scripts: sample content and sample accounts
```

| File | Purpose |
|---|---|
| [`../schema.sql`](../schema.sql) | The database source of truth. Tables, columns, RLS policies, functions, triggers, storage bucket, and the grants. Running it in the Supabase SQL Editor creates or repairs the whole database. |
| `migrations/20261210_live_schema_repair.sql` | Repairs a database that was created from an older `schema.sql`: the columns added after the first release, the `notifications` table, and the `search_path` of the functions that use `crypt()`. |
| `migrations/20261211_image_captcha.sql` | Adds the picture captcha: `captcha_glyphs`, `captcha_challenges`, `captcha_new()`, `captcha_verify()`. |
| `migrations/20261212_blacklist_guard.sql` | Puts the deleted-account blacklist under a trigger on `auth.users`, so an account removed from the dashboard is blocked just like one removed through the app. |
| `migrations/20261213_password_flow.sql` | Repairs the password change and adds the picture-based password reset (`begin_password_reset()`, `finish_password_reset()`). It also revokes the permissions on the functions that must not be reachable with the anon key. |
| `seed/20261210_sample_content.sql` | Fills an empty database with eight sample recipes, their ingredients, comments, and likes. |
| `seed/20261212_dummy_users.sql` | Creates ten sample accounts with a complete "Tentang Saya" profile. |
| `seed/20261213_dummy_activity.sql` | Gives the ten sample accounts a life of their own: twenty recipes (two per person), forty likes, twenty comments (seven with a cook snap photo), and twenty bookmarks. The feed, the recipe detail, the notification list, and the saved page all have something to show. |
| `seed/dummy-users.csv` | The same ten accounts as a spreadsheet, for the report and for checking by hand. |

## Which file do I run?

`schema.sql` is self-sufficient: it creates the whole database and it also
repairs a database that was created from an older version of the file. The
`migrations/` scripts are therefore **not** needed for the structure — they
are kept for the verification queries at their end and as the written record
of what changed when. Running them is harmless, every statement in them is
idempotent.

| Situation | What to run, in order |
|---|---|
| A brand new project | `schema.sql`, then `seed/20261212_dummy_users.sql`, then `seed/20261210_sample_content.sql`, then `seed/20261213_dummy_activity.sql`. |
| An existing project, whatever shape it has | `schema.sql` first — it is idempotent and repairs the old shape — then the `migrations/` scripts (optional, they only re-apply what `schema.sql` already contains), then the seeds. |
| An existing project that is already on the current `schema.sql` | Only the seed scripts, when sample data is wanted. |

The migrations are kept because they also carry the verification queries at
their end, and because they document what changed and why. Every statement in
them is idempotent, so running them twice is harmless.

## The two ways to create the sample accounts

| File | What it does |
|---|---|
| `seed/20261212_dummy_users.sql` | The script for the Supabase SQL Editor. It writes the rows in `auth.users` and `auth.identities` with a hashed password, then fills the profile row. This is the file to run on a project that is empty. |
| The signup form of the live site | Signing up through the application creates the same kind of account through the API. Use this when the project is already live and you do not want to paste SQL. |

Both routes end with the same result: ten profiles with a complete biodata,
an address of the form `<first name>.<last name>@test.mail`, and a password
of the form `<first name>.<last name>-<number>`.

The script is idempotent. An address that is already registered keeps its
account and only has its profile refreshed, so running it twice does not
create duplicates and does not break the existing accounts.

## Notes

- Run the scripts in the Supabase SQL Editor: **Dashboard → SQL Editor → New
  query → paste → Run**.
- `schema.sql` is the only file that changes the structure. A change to the
  database belongs in `schema.sql` first; a migration is written afterwards
  for the databases that are already in production.
- The seeds need at least one account. `seed/20261210_sample_content.sql`
  refuses to run when `public.profiles` is empty, because the recipes belong
  to a profile.
- `seed/20261213_dummy_activity.sql` needs the ten sample accounts. It
  refuses to run when they are missing instead of failing halfway through.
  Every script is idempotent: running it twice creates no duplicates and
  keeps the existing content.
- The sample accounts are for testing. Delete them before the project is
  handed in.
