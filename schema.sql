-- ============================================================
--  Let Me Cook — Supabase / PostgreSQL schema
--  SE20261 final project · President University
-- ------------------------------------------------------------
--  Idempotent: safe to run repeatedly in the Supabase SQL Editor.
--  Covers the draw.io ERD plus what the app actually needs:
--  social likes, comment counts, cooksnap images, storage bucket.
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
  created_at         timestamptz not null default now()
);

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
set search_path = public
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

-- ------------------------------------------------------------
-- Auto-create a profile for every new auth user
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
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

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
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
create policy "ingredients readable by all" on public.ingredients
  for select using (true);
create policy "ingredients admin write" on public.ingredients
  for all using (public.is_admin()) with check (public.is_admin());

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
