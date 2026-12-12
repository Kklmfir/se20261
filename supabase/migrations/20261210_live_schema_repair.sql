-- ============================================================
--  Let Me Cook — live database repair
--  SE20261 · President University
-- ------------------------------------------------------------
--  Run this ONCE in the Supabase SQL Editor
--  (Dashboard → SQL Editor → New query → paste → Run).
--
--  Why this file exists
--  -------------------
--  The live project was created from an early version of
--  schema.sql. `create table if not exists` is a no-op on an
--  existing table, so every column added later never reached the
--  database. The application then failed with:
--
--      42703 column recipes.video_url does not exist
--
--  which made the whole feed query fail and the live site render
--  "0 resep" even though the application code was correct.
--
--  Every statement below is idempotent: running it twice is safe.
--
--  schema.sql already contains these statements, so a full
--  re-run of schema.sql also repairs the database. This file is
--  the minimal, reviewable subset for that repair.
-- ============================================================


-- ------------------------------------------------------------
-- 1. Missing columns on public.recipes
-- ------------------------------------------------------------
alter table public.recipes add column if not exists image_url     text;
alter table public.recipes add column if not exists video_url     text;
alter table public.recipes add column if not exists cook_minutes  integer default 0;
alter table public.recipes add column if not exists servings      integer;
alter table public.recipes add column if not exists like_count    integer not null default 0;
alter table public.recipes add column if not exists comment_count integer not null default 0;
alter table public.recipes add column if not exists created_at    timestamptz not null default now();
alter table public.recipes add column if not exists updated_at    timestamptz not null default now();


-- ------------------------------------------------------------
-- 2. Missing columns on public.comments
-- ------------------------------------------------------------
alter table public.comments add column if not exists cooksnap_image_url text;
alter table public.comments add column if not exists cooksnap_video_url text;
alter table public.comments add column if not exists created_at         timestamptz not null default now();


-- ------------------------------------------------------------
-- 3. Structured recipe content
--    The detail view renders category, steps, and the ingredient
--    list. The ingredient vocabulary stays in public.ingredients
--    and public.recipe_ingredients.
-- ------------------------------------------------------------
alter table public.recipes add column if not exists category varchar(100);
alter table public.recipes add column if not exists steps     jsonb;


-- ------------------------------------------------------------
-- 4. Let any signed-in author add an ingredient term
--    Without this, `ingredients` was administrator-write only, so
--    a regular user could not attach a new ingredient to a
--    recipe. Editing and deleting terms stay administrator-only.
-- ------------------------------------------------------------
drop policy if exists "ingredients insert by user" on public.ingredients;
create policy "ingredients insert by user" on public.ingredients
  for insert with check (auth.uid() is not null);


-- ------------------------------------------------------------
-- 5. Notifications: likes and comments on your own recipes
-- ------------------------------------------------------------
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

alter table public.notifications enable row level security;

-- Only the recipient sees their own notifications. Rows are written
-- by the trigger below, so clients never insert into this table.
drop policy if exists "notifications own read"   on public.notifications;
drop policy if exists "notifications own update" on public.notifications;
create policy "notifications own read" on public.notifications
  for select using (auth.uid() = user_id);
create policy "notifications own update" on public.notifications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- ------------------------------------------------------------
-- 6. The trigger that creates those notifications
--    A like or a comment on somebody else's recipe notifies the
--    author. Self-interactions are skipped.
-- ------------------------------------------------------------
-- The search path is the same as the one in schema.sql. The function
-- does not call crypt(), so it does not need the extensions schema,
-- but the two files must not disagree: a fresh database is built
-- from schema.sql and the migrations are run on top of it, and the
-- last statement to set the path is the one that counts.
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
-- 7. Backfill the denormalised counters
--    like_count / comment_count were introduced together with the
--    counter triggers. Rows created before that must be counted.
-- ------------------------------------------------------------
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
-- 9. Fix the search path of the functions that use pgcrypto
--    Supabase installs pgcrypto in the `extensions` schema, not
--    in `public`. With `set search_path = public` the calls to
--    crypt() and gen_salt() could not be resolved, so signing up,
--    verifying a code, changing a password, resetting a password,
--    and deleting an account all failed at runtime with
--    "function gen_salt(unknown, integer) does not exist".
--
--    Altering the search path is enough; the bodies stay as they
--    are in schema.sql.
-- ------------------------------------------------------------
alter function public.delete_my_account(text)        set search_path = public, extensions;
alter function public.issue_auth_code(text, text)     set search_path = public, extensions;
alter function public.verify_auth_code(text, text, text) set search_path = public, extensions;
alter function public.change_my_password(text, text)  set search_path = public, extensions;
alter function public.reset_my_password(text, text, text) set search_path = public, extensions;

-- ------------------------------------------------------------
-- 8. Confirm the search path of the functions that use pgcrypto
--    Every row must show the `extensions` schema. If one shows only
--    `public`, the function still cannot reach crypt() or gen_salt().
-- ------------------------------------------------------------
select p.proname as function, p.proconfig as search_path
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in (
     'delete_my_account', 'issue_auth_code', 'verify_auth_code',
     'change_my_password', 'reset_my_password'
   )
 order by 1;


-- ------------------------------------------------------------
-- 8. Confirm the repair
--    Every row must return 'ok'. If one says 'missing', the
--    corresponding ALTER above did not apply.
-- ------------------------------------------------------------
select 'recipes.' || column_name as checked, 'ok' as status
  from information_schema.columns
 where table_schema = 'public'
   and table_name = 'recipes'
   and column_name in (
     'id','title','description','image_url','video_url','status',
     'cook_minutes','servings','like_count','comment_count',
     'category','steps','created_at','updated_at'
   )
union all
select 'comments.' || column_name, 'ok'
  from information_schema.columns
 where table_schema = 'public'
   and table_name = 'comments'
   and column_name in (
     'id','recipe_id','user_id','content',
     'cooksnap_image_url','cooksnap_video_url','created_at'
   )
union all
select 'notifications.' || column_name, 'ok'
  from information_schema.columns
 where table_schema = 'public'
   and table_name = 'notifications'
   and column_name in (
     'id','user_id','actor_id','actor_name','type',
     'recipe_id','comment_id','message','is_read','created_at'
   )
order by 1;

-- Expected: 31 rows, every status = 'ok'.
