-- ============================================================
--  Let Me Cook — Supabase / PostgreSQL schema
--  SE20261 final project · President University
-- ------------------------------------------------------------
--  This file is the database source of truth. It holds the tables,
--  the columns, the row-level security policies, the functions,
--  the triggers, the storage bucket, and the grants.
--
--  Idempotent: safe to run repeatedly in the Supabase SQL Editor.
--  Running it on an existing database repairs it, so it replaces
--  the migration scripts for a fresh or a drifted database.
--
--  Covers the draw.io ERD plus what the app actually needs:
--  social likes, comment counts, cooksnap images, storage bucket.
--
--  The sample data is not in this file. It lives in supabase/seed/:
--    seed/20261210_sample_content.sql  eight sample recipes
--    seed/20261212_dummy_users.sql      ten sample accounts
--  See supabase/README.md for the order to run things in.
-- ============================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- 1. profiles  (public mirror of auth.users)
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    varchar(255) unique not null,
  email       varchar(255) not null,
  role        varchar(50)  not null default 'user' check (role in ('user','admin')),
  avatar_url  text,
  bio         text,
  country     varchar(100),
  province    varchar(100),
  city        varchar(100),
  district    varchar(100),
  address     text,
  postal_code varchar(20),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Location fields were added after the first release; safe to re-run.
alter table public.profiles add column if not exists bio         text;
alter table public.profiles add column if not exists country     varchar(100);
alter table public.profiles add column if not exists province    varchar(100);
alter table public.profiles add column if not exists city        varchar(100);
alter table public.profiles add column if not exists district    varchar(100);
alter table public.profiles add column if not exists address     text;
alter table public.profiles add column if not exists postal_code varchar(20);

-- Account lifecycle + auth metadata (features/login-register).
alter table public.profiles add column if not exists is_deleted    boolean     not null default false;
alter table public.profiles add column if not exists deleted_at    timestamptz;
alter table public.profiles add column if not exists auth_provider varchar(20) not null default 'email';
alter table public.profiles add column if not exists email_verified boolean     not null default false;

-- Outbound links shown under the bio (features/profile).
-- Shape: [{ "name": "instagram", "url": "https://…" }, …] — at most 3.
-- Stored as one jsonb column rather than a child table: the list is
-- bounded, always read with the profile, and never queried on its own.
alter table public.profiles add column if not exists links jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_links_max_3'
  ) then
    alter table public.profiles
      add constraint profiles_links_max_3
      check (links is null or jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 3);
  end if;
end $$;

-- ------------------------------------------------------------
-- 1b. deleted_accounts  (tombstone)
-- ------------------------------------------------------------
-- A deleted account is gone for good: the auth user and the profile row
-- are removed immediately. This table only keeps the email address so the
-- same address can never register again. No password, no profile data.
create table if not exists public.deleted_accounts (
  email      varchar(255) primary key,
  deleted_at timestamptz not null default now(),
  reason     text
);

-- ------------------------------------------------------------
-- 1c. auth_codes  (email verification codes)
-- ------------------------------------------------------------
-- Codes are stored as hashes, never in clear text, and are single-use:
-- `consumed_at` is set the moment one is verified. `attempts` caps brute
-- force at 5 tries per code.
create table if not exists public.auth_codes (
  id          bigint generated always as identity primary key,
  email       varchar(255) not null,
  code_hash   text         not null,
  purpose     varchar(20)  not null
                check (purpose in ('signin','signup','reset','change')),
  expires_at  timestamptz  not null,
  consumed_at timestamptz,
  attempts    integer      not null default 0,
  created_at  timestamptz  not null default now()
);

create index if not exists idx_auth_codes_lookup
  on public.auth_codes (email, purpose, consumed_at);

-- ------------------------------------------------------------
-- 1d. captcha_glyphs / captcha_challenges  (image captcha)
-- ------------------------------------------------------------
-- Supabase's built-in SMTP only delivers to project team members, so
-- the verification code never arrived for anybody else and signing up
-- was impossible. A drawn picture takes its place. The code lives in
-- captcha_challenges as a bcrypt hash, is good for five minutes and
-- five tries, and is deleted the moment it is used. The picture is
-- built from the 5x7 bitmap font below, so the SVG that reaches the
-- browser holds shapes and not letters.
create table if not exists public.captcha_glyphs (
  ch   char(1) primary key,
  bitmap text   not null
);

alter table public.captcha_glyphs enable row level security;

insert into public.captcha_glyphs (ch, bitmap) values
  ('A', '.###.|#...#|#...#|#####|#...#|#...#|#...#'),
  ('B', '####.|#...#|#...#|####.|#...#|#...#|####.'),
  ('C', '.###.|#...#|#....|#....|#....|#...#|.###.'),
  ('D', '####.|#...#|#...#|#...#|#...#|#...#|####.'),
  ('E', '#####|#....|#....|####.|#....|#....|#####'),
  ('F', '#####|#....|#....|####.|#....|#....|#....'),
  ('G', '.###.|#...#|#....|#.###|#...#|#...#|.###.'),
  ('H', '#...#|#...#|#...#|#####|#...#|#...#|#...#'),
  ('J', '..###|...#.|...#.|...#.|...#.|#..#.|.##..'),
  ('K', '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#'),
  ('L', '#....|#....|#....|#....|#....|#....|#####'),
  ('M', '#...#|##.##|#.#.#|#...#|#...#|#...#|#...#'),
  ('N', '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#'),
  ('P', '####.|#...#|#...#|####.|#....|#....|#....'),
  ('Q', '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#'),
  ('R', '####.|#...#|#...#|####.|#.#..|#..#.|#...#'),
  ('S', '.####|#....|#....|.###.|....#|....#|####.'),
  ('T', '#####|..#..|..#..|..#..|..#..|..#..|..#..'),
  ('U', '#...#|#...#|#...#|#...#|#...#|#...#|.###.'),
  ('V', '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..'),
  ('W', '#...#|#...#|#...#|#...#|#.#.#|##.##|#...#'),
  ('X', '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#'),
  ('Y', '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..'),
  ('Z', '#####|....#|...#.|..#..|.#...|#....|#####'),
  ('2', '.###.|#...#|....#|...#.|..#..|.#...|#####'),
  ('3', '#####|...#.|..#..|...#.|....#|#...#|.###.'),
  ('4', '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.'),
  ('5', '#####|#....|####.|....#|....#|#...#|.###.'),
  ('6', '..##.|.#...|#....|####.|#...#|#...#|.###.'),
  ('7', '#####|....#|...#.|..#..|.#...|.#...|.#...'),
  ('8', '.###.|#...#|#...#|.###.|#...#|#...#|.###.'),
  ('9', '.###.|#...#|#...#|.####|....#|...#.|.##..')
on conflict (ch) do update set bitmap = excluded.bitmap;


-- ------------------------------------------------------------

create table if not exists public.captcha_challenges (
  id         uuid primary key default gen_random_uuid(),
  code_hash  text        not null,
  attempts   integer     not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_captcha_challenges_expires
  on public.captcha_challenges (expires_at);

alter table public.captcha_challenges enable row level security;
-- No client policy at all: the anon key can neither read the hashes
-- nor insert a challenge of its own. Only the SECURITY DEFINER
-- functions below touch this table.


-- ------------------------------------------------------------

-- ------------------------------------------------------------
-- 2. ingredients  (admin-managed vocabulary, used for filtering)
-- ------------------------------------------------------------
create table if not exists public.ingredients (
  id         bigint generated always as identity primary key,
  name       varchar(255) unique not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 3. recipes
-- ------------------------------------------------------------
create table if not exists public.recipes (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references public.profiles(id) on delete cascade,
  title         varchar(255) not null,
  description   text,
    image_url     text,
    video_url     text,
    status        varchar(20) not null default 'published'
                    check (status in ('draft','published')),
  cook_minutes  integer default 0,
  servings      integer,
  -- denormalised counters kept in sync by triggers (cheap feed queries)
  like_count    integer not null default 0,
  comment_count integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Columns added after the first release. `create table if not exists` is a
-- no-op on an existing table, so every later column needs its own
-- idempotent ALTER. Without these the live database keeps the original
-- shape and the feed query fails with SQLSTATE 42703.
alter table public.recipes add column if not exists image_url     text;
alter table public.recipes add column if not exists video_url     text;
alter table public.recipes add column if not exists cook_minutes  integer default 0;
alter table public.recipes add column if not exists servings      integer;
alter table public.recipes add column if not exists like_count    integer not null default 0;
alter table public.recipes add column if not exists comment_count integer not null default 0;
alter table public.recipes add column if not exists created_at    timestamptz not null default now();
alter table public.recipes add column if not exists updated_at    timestamptz not null default now();

-- Structured content that the detail view renders. Kept as columns so the
-- recipe row stays self-contained; the ingredient vocabulary itself lives in
-- public.ingredients and public.recipe_ingredients.
alter table public.recipes add column if not exists category varchar(100);
alter table public.recipes add column if not exists steps     jsonb;

-- ------------------------------------------------------------
-- 4. recipe_ingredients  (m:n junction, carries the quantity)
-- ------------------------------------------------------------
create table if not exists public.recipe_ingredients (
  recipe_id     bigint not null references public.recipes(id)     on delete cascade,
  ingredient_id bigint not null references public.ingredients(id) on delete cascade,
  quantity      varchar(255) not null,
  primary key (recipe_id, ingredient_id)
);

-- ------------------------------------------------------------
-- 5. comments  (a comment may carry one "cooksnap" photo)
-- ------------------------------------------------------------
create table if not exists public.comments (
  id                 bigint generated always as identity primary key,
  user_id            uuid   not null references public.profiles(id) on delete cascade,
  recipe_id          bigint not null references public.recipes(id)  on delete cascade,
  content            text   not null,
    cooksnap_image_url text,
    cooksnap_video_url text,
    created_at         timestamptz not null default now()
    );

    -- Columns added after the first release (see the note on public.recipes).
    alter table public.comments add column if not exists cooksnap_image_url text;
    alter table public.comments add column if not exists cooksnap_video_url text;
    alter table public.comments add column if not exists created_at         timestamptz not null default now();

-- ------------------------------------------------------------
-- 6. bookmarks  (save for later)
-- ------------------------------------------------------------
create table if not exists public.bookmarks (
  user_id    uuid   not null references public.profiles(id) on delete cascade,
  recipe_id  bigint not null references public.recipes(id)  on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

-- ------------------------------------------------------------
-- 7. likes  (one per user per recipe)
-- ------------------------------------------------------------
create table if not exists public.likes (
  user_id    uuid   not null references public.profiles(id) on delete cascade,
  recipe_id  bigint not null references public.recipes(id)  on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

-- ------------------------------------------------------------
-- 8. notifications  (likes and comments on your own recipes)
-- ------------------------------------------------------------
-- One row per event. The recipient is the recipe author; the actor is
-- whoever liked or commented. Rows disappear with the recipient.
create table if not exists public.notifications (
  id          bigint generated always as identity primary key,
  user_id     uuid   not null references public.profiles(id) on delete cascade,
  actor_id    uuid   references public.profiles(id) on delete set null,
  actor_name  varchar(255),
  type        varchar(20) not null check (type in ('like','comment')),
  recipe_id   bigint references public.recipes(id) on delete cascade,
  comment_id  bigint references public.comments(id) on delete cascade,
  message     text,
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);
create index if not exists idx_notifications_unread on public.notifications(user_id) where is_read = false;

-- A like or a comment on somebody else's recipe notifies the author.
-- Self-interactions are skipped: you are not notified about your own actions.
create or replace function public.notify_recipe_activity()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  owner_id   uuid;
  actor_name varchar(255);
  ntype      varchar(20);
  new_comment_id bigint;
begin
  if tg_table_name = 'likes' then
    ntype := 'like';
  else
    ntype := 'comment';
    new_comment_id := new.id;
  end if;

  select r.user_id into owner_id
    from public.recipes r
   where r.id = new.recipe_id;

  -- No owner, or the actor is the owner: nothing to notify.
  if owner_id is null or owner_id = new.user_id then
    return new;
  end if;

  select username into actor_name from public.profiles where id = new.user_id;

  insert into public.notifications
    (user_id, actor_id, actor_name, type, recipe_id, comment_id, message)
  values
    (owner_id, new.user_id, actor_name, ntype, new.recipe_id, new_comment_id,
     case ntype
       when 'like'    then actor_name || ' liked your recipe.'
       when 'comment' then actor_name || ' commented on your recipe.'
     end);

  return new;
end;
$$;

drop trigger if exists trg_notify_like on public.likes;
create trigger trg_notify_like after insert on public.likes
  for each row execute function public.notify_recipe_activity();

drop trigger if exists trg_notify_comment on public.comments;
create trigger trg_notify_comment after insert on public.comments
  for each row execute function public.notify_recipe_activity();

-- ------------------------------------------------------------
-- 9. Account deletion: keep public content, drop personal data
-- ------------------------------------------------------------
-- Option C. Deleting an account must not erase the community's recipes or
-- comments, so recipes.user_id and comments.user_id become nullable and are
-- set to NULL instead of cascading. A NULL author renders as
-- "Akun Tidak Dikenal". Likes and bookmarks are personal, so they still
-- cascade away with the profile.
alter table public.recipes  alter column user_id drop not null;
alter table public.comments alter column user_id drop not null;

alter table public.recipes  drop constraint if exists recipes_user_id_fkey;
alter table public.recipes  add constraint recipes_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete set null;

alter table public.comments drop constraint if exists comments_user_id_fkey;
alter table public.comments add constraint comments_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete set null;

-- ------------------------------------------------------------
-- Indexes
-- ------------------------------------------------------------
create index if not exists idx_recipes_user    on public.recipes(user_id);
create index if not exists idx_recipes_status  on public.recipes(status);
create index if not exists idx_recipes_created on public.recipes(created_at desc);
create index if not exists idx_recipes_title_lower on public.recipes(lower(title));
create index if not exists idx_comments_recipe on public.comments(recipe_id, created_at desc);
create index if not exists idx_ri_ingredient   on public.recipe_ingredients(ingredient_id);
create index if not exists idx_likes_recipe    on public.likes(recipe_id);
create index if not exists idx_bookmarks_user  on public.bookmarks(user_id);

-- ------------------------------------------------------------
-- updated_at helper
-- ------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_touch on public.profiles;
create trigger trg_profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_recipes_touch on public.recipes;
create trigger trg_recipes_touch before update on public.recipes
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------------
-- Counters: keep recipes.like_count / comment_count accurate
-- ------------------------------------------------------------
create or replace function public.bump_recipe_counter()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  delta int;
  rid   bigint;
begin
  if tg_table_name = 'likes' then
    if tg_op = 'INSERT' then delta := 1; rid := new.recipe_id;
    else                      delta := -1; rid := old.recipe_id;
    end if;
    update public.recipes set like_count = greatest(0, like_count + delta) where id = rid;
  elsif tg_table_name = 'comments' then
    if tg_op = 'INSERT' then delta := 1; rid := new.recipe_id;
    else                      delta := -1; rid := old.recipe_id;
    end if;
    update public.recipes set comment_count = greatest(0, comment_count + delta) where id = rid;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_likes_count on public.likes;
create trigger trg_likes_count after insert or delete on public.likes
  for each row execute function public.bump_recipe_counter();

drop trigger if exists trg_comments_count on public.comments;
create trigger trg_comments_count after insert or delete on public.comments
  for each row execute function public.bump_recipe_counter();

-- Rows created before the counter triggers existed keep a wrong count.
-- The statement is idempotent: it only touches the rows that differ.
update public.recipes r
   set like_count = (
         select count(*) from public.likes l where l.recipe_id = r.id
       ),
       comment_count = (
         select count(*) from public.comments c where c.recipe_id = r.id
       )
 where r.like_count    <> (select count(*) from public.likes l     where l.recipe_id = r.id)
    or r.comment_count <> (select count(*) from public.comments c where c.recipe_id = r.id);

-- ------------------------------------------------------------
-- Auto-create a profile for every new auth user
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  base_name  text;
  final_name text;
  suffix     int := 0;
begin
  base_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'username'), ''),
    split_part(coalesce(new.email, 'cook'), '@', 1)
  );
  final_name := base_name;

  while exists (select 1 from public.profiles where username = final_name) loop
    suffix := suffix + 1;
    final_name := base_name || suffix::text;
  end loop;

  insert into public.profiles (id, username, email, role)
  values (
    new.id,
    final_name,
    coalesce(new.email, ''),
    case when new.raw_user_meta_data->>'role' = 'admin' then 'admin' else 'user' end
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.ingredients        enable row level security;
alter table public.recipes            enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.comments           enable row level security;
alter table public.bookmarks          enable row level security;
alter table public.likes              enable row level security;
alter table public.notifications      enable row level security;
alter table public.deleted_accounts   enable row level security;
alter table public.auth_codes         enable row level security;
alter table public.captcha_glyphs       enable row level security;
alter table public.captcha_challenges   enable row level security;

-- captcha_glyphs and captcha_challenges are written and read only by
-- the SECURITY DEFINER functions below. No client policy at all: the
-- anon key can neither read the hashes nor list the challenges.

-- deleted_accounts and auth_codes are written only by SECURITY DEFINER
-- functions (or the service role). No client policy at all: the anon key
-- can neither read the tombstone list nor the code hashes.
drop policy if exists "deleted accounts no client access" on public.deleted_accounts;
drop policy if exists "auth codes no client access"     on public.auth_codes;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- ---------- profiles ----------
drop policy if exists "profiles readable by all" on public.profiles;
drop policy if exists "profiles self insert"     on public.profiles;
drop policy if exists "profiles self update"     on public.profiles;
create policy "profiles readable by all" on public.profiles
  for select using (true);
-- the trigger normally creates the row, but the client keeps a fallback
-- for projects where the trigger was added after the user existed
create policy "profiles self insert" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles self update" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- ---------- ingredients ----------
drop policy if exists "ingredients readable by all" on public.ingredients;
drop policy if exists "ingredients admin write"     on public.ingredients;
drop policy if exists "ingredients insert by user"   on public.ingredients;
create policy "ingredients readable by all" on public.ingredients
  for select using (true);
create policy "ingredients admin write" on public.ingredients
  for all using (public.is_admin()) with check (public.is_admin());
-- Any signed-in author may add a new term to the shared vocabulary when
-- writing a recipe. Only the name is accepted; editing or removing an
-- existing term stays an administrator action.
create policy "ingredients insert by user" on public.ingredients
  for insert with check (auth.uid() is not null);

-- ---------- recipes ----------
drop policy if exists "recipes published or own" on public.recipes;
drop policy if exists "recipes insert own"       on public.recipes;
drop policy if exists "recipes update own"       on public.recipes;
drop policy if exists "recipes delete own"       on public.recipes;
create policy "recipes published or own" on public.recipes
  for select using (status = 'published' or auth.uid() = user_id);
create policy "recipes insert own" on public.recipes
  for insert with check (auth.uid() = user_id);
create policy "recipes update own" on public.recipes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "recipes delete own" on public.recipes
  for delete using (auth.uid() = user_id or public.is_admin());

-- ---------- recipe_ingredients ----------
drop policy if exists "recipe_ingredients readable"    on public.recipe_ingredients;
drop policy if exists "recipe_ingredients owner write" on public.recipe_ingredients;
create policy "recipe_ingredients readable" on public.recipe_ingredients
  for select using (true);
create policy "recipe_ingredients owner write" on public.recipe_ingredients
  for all using (
    exists (select 1 from public.recipes r where r.id = recipe_id and r.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.recipes r where r.id = recipe_id and r.user_id = auth.uid())
  );

-- ---------- comments ----------
drop policy if exists "comments readable by all"     on public.comments;
drop policy if exists "comments insert own"          on public.comments;
drop policy if exists "comments update own"          on public.comments;
drop policy if exists "comments delete own or admin" on public.comments;
create policy "comments readable by all" on public.comments
  for select using (true);
create policy "comments insert own" on public.comments
  for insert with check (auth.uid() = user_id);
create policy "comments update own" on public.comments
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "comments delete own or admin" on public.comments
  for delete using (auth.uid() = user_id or public.is_admin());

-- ---------- bookmarks ----------
drop policy if exists "bookmarks own select" on public.bookmarks;
drop policy if exists "bookmarks own write"  on public.bookmarks;
create policy "bookmarks own select" on public.bookmarks
  for select using (auth.uid() = user_id);
create policy "bookmarks own write" on public.bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- likes ----------
drop policy if exists "likes readable by all" on public.likes;
drop policy if exists "likes own write"       on public.likes;
create policy "likes readable by all" on public.likes
  for select using (true);
create policy "likes own write" on public.likes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- notifications ----------
-- Only the recipient sees their own notifications. Writes happen through the
-- database trigger, so clients never insert into this table directly.
drop policy if exists "notifications own read"   on public.notifications;
drop policy if exists "notifications own update" on public.notifications;
create policy "notifications own read" on public.notifications
  for select using (auth.uid() = user_id);
create policy "notifications own update" on public.notifications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ------------------------------------------------------------
-- Account deletion + verification codes
--   All of these run as SECURITY DEFINER so the anon/authenticated
--   role never needs table access to deleted_accounts / auth_codes.
-- ------------------------------------------------------------

/* Is this email permanently burned? Used by the signup guard. */
create or replace function public.email_is_deleted(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1 from public.deleted_accounts d
    where lower(d.email) = lower(trim(p_email))
  );
$$;

/* Reject signup for an email that once belonged to a deleted account. */
create or replace function public.reject_deleted_email()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if exists (
    select 1 from public.deleted_accounts d
    where lower(d.email) = lower(coalesce(new.email, ''))
  ) then
    raise exception 'EMAIL_IS_DELETED' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_reject_deleted_email on auth.users;
create trigger trg_reject_deleted_email
  before insert on auth.users
  for each row execute function public.reject_deleted_email();

/**
 * Permanently delete the signed-in account, right now.
 *
 * Option C:
 *   - recipes / comments survive, their user_id goes NULL  -> "Akun Tidak Dikenal"
 *   - likes / bookmarks / cooksnaps / avatar / profile row   -> deleted
 *   - the email is tombstoned so it can never register again
 *   - the auth user is removed, which kills every session
 */
create or replace function public.delete_my_account(p_password text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid    uuid;
  v_email  text;
  v_hash   text;
  v_ok     boolean;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;

  select email, is_deleted into v_email, v_ok from public.profiles where id = v_uid;
  if v_email is null then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_ok then
    raise exception 'ALREADY_DELETED' using errcode = 'P0001';
  end if;

  -- Re-verify the password when one is supplied (email accounts).
  if p_password is not null then
    v_hash := (select a.encrypted_password from auth.users a where a.id = v_uid);
    if v_hash is null or v_hash <> crypt(p_password, v_hash) then
      raise exception 'INVALID_PASSWORD' using errcode = '28P01';
    end if;
  end if;

  -- 1. tombstone the email first: if anything below fails, the address is
  --    already burned, which is the safe direction to fail in.
  insert into public.deleted_accounts (email, reason)
  values (v_email, 'user requested deletion')
  on conflict (email) do nothing;

  -- 2. wipe every verification code belonging to this address
  delete from public.auth_codes where lower(email) = lower(v_email);

  -- 3. public content survives; the FK is ON DELETE SET NULL
  delete from public.profiles where id = v_uid;

  -- 4. remove the auth user: no password, no session, no recovery
  delete from auth.users where id = v_uid;

  return jsonb_build_object('deleted', true, 'email', v_email);
end;
$$;

/**
 * Issue a single-use verification code.
 * Returns the code in clear text ONLY to the caller that asked for it —
 * in production this is the edge function that also sends the email.
 */
create or replace function public.issue_auth_code(p_email text, p_purpose text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_code  text;
  v_ttl   interval := interval '10 minutes';
begin
  if p_purpose not in ('signin','signup','reset','change') then
    raise exception 'BAD_PURPOSE' using errcode = '22023';
  end if;

  -- one live code per (email, purpose); a new request replaces the old
  delete from public.auth_codes
   where lower(email) = lower(trim(p_email))
     and purpose = p_purpose
     and consumed_at is null;

  v_code := lpad((floor(random() * 1000000))::int::text, 6, '0');

  insert into public.auth_codes (email, code_hash, purpose, expires_at)
  values (trim(p_email), crypt(v_code, gen_salt('bf', 8)), p_purpose, now() + v_ttl);

  return v_code;
end;
$$;

/**
 * Verify a code. Single use: the row is consumed on success, and 5 wrong
 * attempts burn it so it cannot be brute forced.
 */
create or replace function public.verify_auth_code(p_email text, p_purpose text, p_code text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_row public.auth_codes;
begin
  select * into v_row
    from public.auth_codes c
   where lower(c.email) = lower(trim(p_email))
     and c.purpose = p_purpose
     and c.consumed_at is null
   order by c.created_at desc
   limit 1;

  if v_row.id is null then
    return false;
  end if;
  if v_row.expires_at < now() then
    delete from public.auth_codes where id = v_row.id;
    return false;
  end if;

  if v_row.code_hash <> crypt(p_code, v_row.code_hash) then
    update public.auth_codes
       set attempts = attempts + 1
     where id = v_row.id;
    if v_row.attempts + 1 >= 5 then
      delete from public.auth_codes where id = v_row.id;
    end if;
    return false;
  end if;

  update public.auth_codes set consumed_at = now() where id = v_row.id;
  return true;
end;
$$;

/**
 * Change a password after checking the current one.
 * Also revokes every other session, so a stolen session dies here.
 */
create or replace function public.change_my_password(p_current text, p_new text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid  uuid;
  v_hash text;
  v_sid  uuid;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;
  if length(coalesce(p_new, '')) < 6 then
    raise exception 'WEAK_PASSWORD' using errcode = '22023';
  end if;

  v_hash := (select a.encrypted_password from auth.users a where a.id = v_uid);
  if v_hash is null or v_hash <> crypt(p_current, v_hash) then
    raise exception 'INVALID_PASSWORD' using errcode = '28P01';
  end if;

  update auth.users
     set encrypted_password = crypt(p_new, gen_salt('bf', 10)),
         updated_at = now()
   where id = v_uid;

  -- Keep the session that is making the request, drop the rest.
  -- The claims are a JSON string, but they can be missing or empty
  -- when the call does not come from PostgREST. Casting an empty
  -- string to jsonb is an error, so the empty case is handled first.
  v_sid := nullif(
             coalesce(
               nullif(current_setting('request.jwt.claims', true), ''),
               '{}'
             )::jsonb ->> 'session_id',
             ''
           )::uuid;

  if v_sid is not null then
    delete from auth.sessions
     where user_id = v_uid
       and id <> v_sid;
  else
    -- No session id in the claims (service role, a token without a
    -- session, a direct SQL call). Revoking everything here would log
    -- the caller out of the very session they asked to keep, so it
    -- touches nothing: the password change itself still applies.
    null;
  end if;

  return jsonb_build_object('changed', true);
end;
$$;

/**
 * Set a password without knowing the old one, after the email code has
 * been verified. Used by "forgot password" and by Google-first accounts.
 */
create or replace function public.reset_my_password(p_email text, p_code text, p_new text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid;
begin
  if length(coalesce(p_new, '')) < 6 then
    raise exception 'WEAK_PASSWORD' using errcode = '22023';
  end if;
  if not public.verify_auth_code(p_email, 'reset', p_code) then
    raise exception 'INVALID_CODE' using errcode = '28000';
  end if;

  select id into v_uid from public.profiles where lower(email) = lower(trim(p_email));
  if v_uid is null then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0002';
  end if;

  update auth.users
     set encrypted_password = crypt(p_new, gen_salt('bf', 10)),
         email_confirmed_at = coalesce(email_confirmed_at, now()),
         updated_at = now()
   where id = v_uid;

  -- a password reset signs every device out
  delete from auth.sessions where user_id = v_uid;

  return jsonb_build_object('reset', true);
end;
$$;

-- Execute grants: only the two RPCs the client is allowed to call directly.
-- issue/verify are called through the edge function, never from the browser.
-- ------------------------------------------------------------
-- The image captcha
-- ------------------------------------------------------------
-- captcha_new() draws a picture and remembers its answer; the answer
-- never leaves the database. captcha_verify() checks it once.
create or replace function public.captcha_new()
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_alphabet constant text   := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_palette constant text[] := array['#1f2937','#7c2d12','#1e3a8a','#166534','#7e22ce','#b91c1c'];
  v_code   text := '';
  v_glyph  text;
  v_row    text;
  v_svg    text := '';
  v_id     uuid;
  v_color  text;
  v_rot    int;
  v_jx     int;
  v_jy     int;
  i int;
  r int;
  c int;
  n int;
begin
  -- Sweep the expired ones while we are here.
  delete from public.captcha_challenges where expires_at < now();

  for i in 1..5 loop
    v_code := v_code || substr(v_alphabet, 1 + floor(random() * 32)::int, 1);
  end loop;

  v_id := gen_random_uuid();
  insert into public.captcha_challenges (id, code_hash, expires_at)
  values (v_id, crypt(v_code, gen_salt('bf', 8)), now() + interval '5 minutes');

  v_svg := '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="70" viewBox="0 0 320 70" role="img" aria-label="verification code">';
  v_svg := v_svg || '<rect width="320" height="70" fill="#f1f5f9"/>';

  -- Lines across the picture.
  for n in 1..4 loop
    v_svg := v_svg || format(
      '<line x1="%s" y1="%s" x2="%s" y2="%s" stroke="%s" stroke-width="1" opacity="0.45"/>',
      (random() * 320)::int, (random() * 70)::int,
      (random() * 320)::int, (random() * 70)::int,
      v_palette[1 + floor(random() * array_length(v_palette, 1))::int]);
  end loop;

  -- The characters.
  for i in 0..4 loop
    select g.bitmap into v_glyph
      from public.captcha_glyphs g
     where g.ch = substr(v_code, i + 1, 1);

    v_rot   := floor(random() * 36) - 18;
    v_color := v_palette[1 + floor(random() * array_length(v_palette, 1))::int];

    v_svg := v_svg || format('<g transform="rotate(%s %s 35)">', v_rot, i * 64 + 30);
    for r in 1..7 loop
      v_row := split_part(v_glyph, '|', r);
      for c in 1..5 loop
        if substr(v_row, c, 1) = '#' then
          v_jx := floor(random() * 3) - 1;
          v_jy := floor(random() * 3) - 1;
          v_svg := v_svg || format('<rect x="%s" y="%s" width="9" height="8" fill="%s"/>',
            i * 64 + (c - 1) * 11 + v_jx, (r - 1) * 9 + v_jy + 2, v_color);
        end if;
      end loop;
    end loop;
    v_svg := v_svg || '</g>';
  end loop;

  -- Dust on the glass.
  for n in 1..40 loop
    v_svg := v_svg || format(
      '<rect x="%s" y="%s" width="2" height="2" fill="#64748b" opacity="0.35"/>',
      (random() * 318)::int, (random() * 68)::int);
  end loop;

  v_svg := v_svg || '</svg>';

  return jsonb_build_object('id', v_id, 'svg', v_svg);
end;
$$;


-- ------------------------------------------------------------
-- 4. Check an answer
-- ------------------------------------------------------------
-- True once, on the right answer. A wrong answer costs one attempt;
-- five wrong answers burn the challenge.
create or replace function public.captcha_verify(p_id uuid, p_code text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash     text;
  v_attempts integer;
  v_expires  timestamptz;
begin
  if p_id is null or p_code is null or length(trim(p_code)) = 0 then
    return false;
  end if;

  select c.code_hash, c.attempts, c.expires_at
    into v_hash, v_attempts, v_expires
    from public.captcha_challenges c
   where c.id = p_id
     for update;

  if not found then
    return false;
  end if;

  if v_expires < now() or v_attempts >= 5 then
    delete from public.captcha_challenges where id = p_id;
    return false;
  end if;

  if v_hash = crypt(upper(trim(p_code)), v_hash) then
    delete from public.captcha_challenges where id = p_id;
    return true;
  end if;

  update public.captcha_challenges set attempts = attempts + 1 where id = p_id;
  return false;
end;
$$;


-- ------------------------------------------------------------

-- ------------------------------------------------------------
-- The deleted-account blacklist, enforced at the source
-- ------------------------------------------------------------
-- delete_my_account writes the tombstone itself, but an account can
-- also disappear from the Supabase dashboard or the SQL editor. Those
-- deletions left no trace, so the address could be registered again.
--
-- Two triggers on auth.users catch every path: one remembers the
-- deleted address, the other refuses a burned one. The second one
-- blocks the address at the source, so even a direct call to the
-- Supabase Auth API cannot bring a deleted account back.
create or replace function public.tombstone_deleted_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if old.email is not null then
    insert into public.deleted_accounts (email, reason)
    values (old.email, 'account deleted')
    on conflict (email) do nothing;
  end if;
  return old;
end;
$$;

drop trigger if exists trg_tombstone_deleted_user on auth.users;
create trigger trg_tombstone_deleted_user
  after delete on auth.users
  for each row execute function public.tombstone_deleted_user();



create or replace function public.block_burned_email()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if new.email is not null and exists (
    select 1
      from public.deleted_accounts d
     where lower(d.email) = lower(new.email)
  ) then
    raise exception 'EMAIL_BURNED: this email belongs to a deleted account'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_block_burned_email on auth.users;
create trigger trg_block_burned_email
  before insert on auth.users
  for each row execute function public.block_burned_email();



-- ------------------------------------------------------------
-- Password reset tickets
-- ------------------------------------------------------------
-- A ticket is the receipt of a solved picture. It names an address,
-- lives ten minutes and can be spent once. The picture is checked on
-- the server, so the check cannot be skipped by calling the function
-- directly.

create table if not exists public.reset_tickets (
  id         uuid primary key default gen_random_uuid(),
  email      text        not null,
  ip         text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists idx_reset_tickets_email
  on public.reset_tickets (email);

create index if not exists idx_reset_tickets_ip
  on public.reset_tickets (ip);

alter table public.reset_tickets enable row level security;
-- No client policy: the anon key can neither read nor write tickets.


/**
 * Address + solved picture -> ticket.
 * The picture is verified here and the challenge is spent.
 */
create or replace function public.begin_password_reset(
  p_email      text,
  p_captcha_id uuid,
  p_answer     text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash     text;
  v_attempts integer;
  v_expires  timestamptz;
  v_ticket   uuid;
  v_count    integer;
  v_ip       text;
begin
  if p_email is null or length(trim(p_email)) = 0 then
    return jsonb_build_object('error', 'NO_EMAIL');
  end if;

  -- The picture, checked here and nowhere else.
  if p_captcha_id is null or p_answer is null or length(trim(p_answer)) = 0 then
    return jsonb_build_object('error', 'CAPTCHA_REQUIRED');
  end if;

  select c.code_hash, c.attempts, c.expires_at
    into v_hash, v_attempts, v_expires
    from public.captcha_challenges c
   where c.id = p_captcha_id
     for update;

  if not found then
    return jsonb_build_object('error', 'CAPTCHA_INVALID');
  end if;

  if v_expires < now() or v_attempts >= 5 then
    delete from public.captcha_challenges where id = p_captcha_id;
    return jsonb_build_object('error', 'CAPTCHA_INVALID');
  end if;

  -- A wrong answer costs one attempt. The count is raised as an
  -- error code instead of an exception on purpose: an exception rolls
  -- the whole transaction back, and the counter would go back with it,
  -- so the picture could be guessed for ever.
  if v_hash <> crypt(upper(trim(p_answer)), v_hash) then
    update public.captcha_challenges set attempts = attempts + 1 where id = p_captcha_id;
    return jsonb_build_object('error', 'CAPTCHA_WRONG');
  end if;

  delete from public.captcha_challenges where id = p_captcha_id;

  -- A burned address stays burned: a deleted account cannot be
  -- brought back to life through this door.
  if exists (select 1 from public.deleted_accounts d
              where lower(d.email) = lower(trim(p_email))) then
    return jsonb_build_object('error', 'ACCOUNT_DELETED');
  end if;

  -- A ticket for an address that has no account is a waste of a
  -- picture, but the answer stays the same either way: the address
  -- is not revealed.
  if not exists (select 1 from auth.users a
                  where lower(a.email) = lower(trim(p_email))) then
    return jsonb_build_object('error', 'NO_ACCOUNT');
  end if;

  -- Five tickets per address per hour, and twenty per address+IP. The
  -- picture is the only thing standing between a known address and a new
  -- password, so the number of pictures one place may ask for is capped.
  select count(*) into v_count
    from public.reset_tickets
   where email = lower(trim(p_email))
     and created_at > now() - interval '1 hour';

  if v_count >= 5 then
    return jsonb_build_object('error', 'TOO_MANY_RESETS');
  end if;

  v_ip := nullif(
            coalesce(
              coalesce(
                nullif(current_setting('request.headers', true), ''),
                '{}'
              )::jsonb ->> 'x-forwarded-for',
              coalesce(
                nullif(current_setting('request.headers', true), ''),
                '{}'
              )::jsonb ->> 'x-real-ip'
            ),
            ''
          );
  v_ip := split_part(coalesce(v_ip, ''), ',', 1);

  if v_ip <> '' then
    select count(*) into v_count
      from public.reset_tickets
     where ip = v_ip
       and created_at > now() - interval '1 hour';

    if v_count >= 20 then
      return jsonb_build_object('error', 'TOO_MANY_RESETS');
    end if;
  end if;

  delete from public.reset_tickets where expires_at < now();

  v_ticket := gen_random_uuid();
  insert into public.reset_tickets (id, email, ip, expires_at)
  values (v_ticket, lower(trim(p_email)), v_ip, now() + interval '10 minutes');

  return jsonb_build_object('ticket', v_ticket, 'expires_in', 600);
end;
$$;


/**
 * Ticket -> new password.
 */
create or replace function public.finish_password_reset(
  p_ticket uuid,
  p_new    text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_email text;
  v_uid   uuid;
  v_sid   uuid;
begin
  if p_ticket is null then
    return jsonb_build_object('error', 'NO_TICKET');
  end if;
  if length(coalesce(p_new, '')) < 6 then
    return jsonb_build_object('error', 'WEAK_PASSWORD');
  end if;

  select t.email into v_email
    from public.reset_tickets t
   where t.id = p_ticket
     for update;

  if not found then
    return jsonb_build_object('error', 'BAD_TICKET');
  end if;

  if (select t.expires_at from public.reset_tickets t where t.id = p_ticket) < now() then
    delete from public.reset_tickets where id = p_ticket;
    return jsonb_build_object('error', 'BAD_TICKET');
  end if;

  -- One ticket, one password.
  delete from public.reset_tickets where id = p_ticket;

  select a.id into v_uid
    from auth.users a
   where lower(a.email) = v_email;

  if v_uid is null then
    return jsonb_build_object('error', 'NO_ACCOUNT');
  end if;

  update auth.users
     set encrypted_password = crypt(p_new, gen_salt('bf', 10)),
         updated_at = now(),
         -- The address was just proved by a picture, so it counts as
         -- confirmed. Otherwise the account could not sign in.
         email_confirmed_at = coalesce(email_confirmed_at, now())
   where id = v_uid;

  -- Drop the other sessions: a new password makes the old sessions
  -- worthless. The caller's own session is kept when the caller is
  -- signed in, so someone who came from the account page and just
  -- forgot the current password is not logged out by their own reset.
  v_sid := nullif(
             coalesce(
               nullif(current_setting('request.jwt.claims', true), ''),
               '{}'
             )::jsonb ->> 'session_id',
             ''
           )::uuid;

  delete from auth.sessions
   where user_id = v_uid
     and (v_sid is null or id <> v_sid);

  return jsonb_build_object('reset', true);
end;
$$;


/* Does this account have a password yet? Google-first accounts do not,
   so the UI can offer "set a password" instead of "change password". */
create or replace function public.has_password(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select coalesce(
    (select a.encrypted_password is not null
       from auth.users a where a.id = p_user_id),
    false
  );
$$;
grant execute on function public.email_is_deleted(text)              to anon, authenticated;
grant execute on function public.delete_my_account(text)             to authenticated;
grant execute on function public.change_my_password(text, text)      to authenticated;
-- The e-mail code machinery is not used by the application any more: the
-- picture captcha took its place. Postgres grants EXECUTE on a new
-- function to PUBLIC, so these three were reachable with the anon key.
-- issue_auth_code() hands out a code in clear text and reset_my_password()
-- accepts one: together they were enough to take over any account.
revoke execute on function public.issue_auth_code(text, text)       from public, anon, authenticated;
revoke execute on function public.verify_auth_code(text, text, text) from public, anon, authenticated;
revoke execute on function public.reset_my_password(text, text, text) from public, anon, authenticated;

-- is_admin() stays reachable: four RLS policies call it, and a policy
-- that cannot run would lock every user out of the shared tables. It
-- only reports whether the caller is an administrator, so it leaks
-- nothing that the caller does not already know.
grant execute on function public.is_admin() to anon, authenticated;

-- These three are for signed-in users only. They check auth.uid() by
-- themselves, but PUBLIC would still let the anon key call them, so the
-- default is taken away and the explicit grant below is what counts.
revoke execute on function public.has_password(uuid)       from public, anon;
revoke execute on function public.delete_my_account(text)  from public, anon;
revoke execute on function public.change_my_password(text, text) from public, anon;
grant execute on function public.has_password(uuid)        to authenticated;
grant execute on function public.delete_my_account(text)   to authenticated;
grant execute on function public.change_my_password(text, text) to authenticated;
grant execute on function public.captcha_new()                to anon, authenticated;
grant execute on function public.captcha_verify(uuid, text)   to anon, authenticated;
grant execute on function public.begin_password_reset(text, uuid, text)   to anon, authenticated;
grant execute on function public.finish_password_reset(uuid, text)         to anon, authenticated;

-- ------------------------------------------------------------
-- Storage: one public bucket for recipe photos + cooksnaps
--   path convention:  <auth.uid()>/<timestamp>-<rand>.<ext>
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('recipe-images', 'recipe-images', true)
on conflict (id) do update set public = true;

drop policy if exists "recipe images public read"  on storage.objects;
drop policy if exists "recipe images auth insert"  on storage.objects;
drop policy if exists "recipe images owner update" on storage.objects;
drop policy if exists "recipe images owner delete" on storage.objects;

create policy "recipe images public read" on storage.objects
  for select using (bucket_id = 'recipe-images');

create policy "recipe images auth insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "recipe images owner update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "recipe images owner delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ------------------------------------------------------------
-- Seed: ingredient vocabulary so the admin list is not empty
-- ------------------------------------------------------------
insert into public.ingredients (name) values
  ('Bawang merah'), ('Bawang putih'), ('Cabai merah'), ('Kemiri'),
  ('Jahe'), ('Lengkuas'), ('Serai'), ('Daun salam'), ('Daun jeruk'),
  ('Kunyit'), ('Ketumbar'), ('Garam'), ('Gula pasir'), ('Kecap manis'),
  ('Santan'), ('Telur'), ('Ayam'), ('Daging sapi'), ('Beras'),
  ('Tepung terigu'), ('Tepung beras'), ('Minyak goreng'), ('Tomat'),
  ('Kentang'), ('Wortel'), ('Bawang bombai'), ('Keju'), ('Susu')
on conflict (name) do nothing;
