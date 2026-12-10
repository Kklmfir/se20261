-- ============================================================
--  Let Me Cook — sample content for the live database
--  SE20261 · President University
-- ------------------------------------------------------------
--  Run this ONCE in the Supabase SQL Editor
--  (Dashboard → SQL Editor → New query → paste → Run).
--
--  Why this file exists
--  -------------------
--  The live project has no recipes yet, so a live-mode site opens on
--  an empty feed. This script fills it with the same eight sample
--  recipes the demo mode uses, together with their ingredients,
--  steps, comments, and likes.
--
--  The content is owned by the first account in public.profiles, so
--  the author name matches the real account and that account can
--  edit the recipes.
--
--  The like and comment counters are left to the database triggers:
--  the rows are inserted, and the triggers count them.
--
--  Every statement is idempotent. Running it twice does not create
--  duplicates.
-- ============================================================


-- ------------------------------------------------------------
-- 0. This script needs an account
--    The recipes belong to a profile, so create an account in the
--    application first. Without one, every insert below fails with
--    a "null value in column user_id" error and nothing is added.
-- ------------------------------------------------------------
do $$
begin
  if not exists (select 1 from public.profiles) then
    raise exception 'NO_ACCOUNT: create an account in the app first, then run this script again.';
  end if;
end $$;


-- ------------------------------------------------------------
-- 1. The recipes
-- ------------------------------------------------------------

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles order by created_at limit 1),
  'Nasi Goreng Spesial Ala Rumah',
  'Nasi goreng gurih dengan telur mata sapi, ayam suwir, dan kecap manis yang pas. Rahasianya: nasi dingin semalam.',
  'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&q=80&w=900',
  'published',
  20,
  2,
  'Nasi & Mie',
  '["Haluskan bawang merah, bawang putih, dan cabai.", "Tumis bumbu halus sampai harum dan matang.", "Masukkan ayam suwir, aduk rata.", "Masukkan nasi, lalu kecap manis dan garam. Aduk cepat dengan api besar.", "Sajikan dengan telur mata sapi dan kerupuk."]'::jsonb,
  '2026-11-28T09:12:00Z'
where not exists (
  select 1 from public.recipes x where x.title = 'Nasi Goreng Spesial Ala Rumah'
);

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles order by created_at limit 1),
  'Spaghetti Carbonara Creamy',
  'Pasta lembut dengan saus keju, telur, dan smoked beef. Tanpa krim, tetap creamy — kuncinya air pasta.',
  'https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&q=80&w=900',
  'published',
  25,
  3,
  'Pasta',
  '["Rebus spaghetti sampai al dente, sisakan satu cangkir air rebusan.", "Tumis bawang putih dan smoked beef dengan sedikit minyak.", "Kocok kuning telur dengan keju parut dan lada hitam.", "Angkat pasta dari api, lalu campur dengan telur dan air pasta sedikit demi sedikit.", "Aduk cepat sampai saus mengental, taburi keju di atasnya."]'::jsonb,
  '2026-11-27T14:30:00Z'
where not exists (
  select 1 from public.recipes x where x.title = 'Spaghetti Carbonara Creamy'
);

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles order by created_at limit 1),
  'Sup Tomat Panggang',
  'Sup tomat yang dipanggang dulu supaya manisnya keluar, diblender halus, lalu disiram krim.',
  'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&q=80&w=900',
  'published',
  45,
  4,
  'Sup',
  '["Belah tomat dan bawang, lalu panggang dengan minyak zaitun selama 25 menit.", "Didihkan kaldu, masukkan sayur panggang.", "Blender halus, lalu saring bila ingin tekstur lembut.", "Bumbui, sajikan dengan krim dan daun segar."]'::jsonb,
  '2026-11-26T07:05:00Z'
where not exists (
  select 1 from public.recipes x where x.title = 'Sup Tomat Panggang'
);

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles order by created_at limit 1),
  'Pancake Pisang Madu',
  'Camilan sore simpel: pisang kepok diadon dalam adonan tepung, disajikan bertumpuk dengan madu.',
  'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&q=80&w=900',
  'published',
  15,
  6,
  'Camilan',
  '["Lumatkan pisang, campur dengan telur dan susu.", "Masukkan tepung dan baking powder, aduk sampai rata.", "Dadar di atas wajan anti lengket sampai kedua sisi keemasan.", "Susun bertumpuk dan siram madu."]'::jsonb,
  '2026-11-25T16:45:00Z'
where not exists (
  select 1 from public.recipes x where x.title = 'Pancake Pisang Madu'
);

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles order by created_at limit 1),
  'Rendang Daging Sapi',
  'Dimasak perlahan dengan santan dan rempah hingga kuah menyusut dan berwarna gelap. Sabar adalah bumbunya.',
  'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&q=80&w=900',
  'published',
  180,
  6,
  'Daging',
  '["Haluskan cabai, bawang, lengkuas, dan rempah lain.", "Masak santan dengan bumbu halus sampai mengeluarkan minyak.", "Masukkan daging, masak dengan api kecil.", "Aduk sesekali selama 2–3 jam sampai kuah menyusut dan berwarna gelap."]'::jsonb,
  '2026-11-24T11:20:00Z'
where not exists (
  select 1 from public.recipes x where x.title = 'Rendang Daging Sapi'
);

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles order by created_at limit 1),
  'Es Teh Lemon Mint',
  'Teh hitam dingin dengan lemon segar dan daun mint, penyelamat siang bolong.',
  'https://images.unsplash.com/photo-1499638673689-79a0b5115d87?auto=format&fit=crop&q=80&w=900',
  'published',
  5,
  2,
  'Minuman',
  '["Seduh teh dengan air panas, diamkan sampai dingin.", "Peras lemon, masukkan madu.", "Tuang ke gelas berisi es, tambahkan daun mint."]'::jsonb,
  '2026-11-23T13:00:00Z'
where not exists (
  select 1 from public.recipes x where x.title = 'Es Teh Lemon Mint'
);

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles order by created_at limit 1),
  'Tumis Kangkung Terasi',
  'Kangkung renyah dengan bumbu terasi dan cabai. Lima menit jadi.',
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=900',
  'published',
  10,
  3,
  'Sayur',
  '["Tumis bawang dan cabai sampai harum.", "Masukkan terasi, aduk sebentar.", "Masukkan kangkung, masak dengan api besar sebentar saja."]'::jsonb,
  '2026-11-22T10:15:00Z'
where not exists (
  select 1 from public.recipes x where x.title = 'Tumis Kangkung Terasi'
);

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles order by created_at limit 1),
  'Ayam Bakar Madu',
  'Ayam yang diungkep bumbu lalu dibakar dengan olesan madu sampai mengkilap.',
  'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&q=80&w=900',
  'published',
  50,
  4,
  'Ayam',
  '["Ungkep ayam dengan bumbu halus dan sedikit air sampai air menyusut.", "Campur madu dan kecap untuk olesan.", "Bakar ayam sambil diolesi, balik sesekali sampai kecoklatan."]'::jsonb,
  '2026-11-21T18:40:00Z'
where not exists (
  select 1 from public.recipes x where x.title = 'Ayam Bakar Madu'
);

-- ------------------------------------------------------------
-- 2. The ingredients
-- ------------------------------------------------------------
insert into public.ingredients (name) values

  ('Bawang merah'),
  ('Bawang putih'),
  ('Cabai merah'),
  ('Kemiri'),
  ('Jahe'),
  ('Lengkuas'),
  ('Serai'),
  ('Daun salam'),
  ('Daun jeruk'),
  ('Kunyit'),
  ('Ketumbar'),
  ('Garam'),
  ('Gula pasir'),
  ('Kecap manis'),
  ('Santan'),
  ('Telur'),
  ('Ayam'),
  ('Daging sapi'),
  ('Beras'),
  ('Tepung terigu'),
  ('Tepung beras'),
  ('Minyak goreng'),
  ('Tomat'),
  ('Kentang'),
  ('Wortel'),
  ('Bawang bombai'),
  ('Keju'),
  ('Susu')
on conflict (name) do nothing;

-- ------------------------------------------------------------
-- 3. Link every recipe to its ingredients
-- ------------------------------------------------------------

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 piring'
  from public.recipes r
  join public.ingredients i on i.name = 'Nasi putih dingin'
 where r.title = 'Nasi Goreng Spesial Ala Rumah'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Telur ayam'
 where r.title = 'Nasi Goreng Spesial Ala Rumah'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '100 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Ayam suwir'
 where r.title = 'Nasi Goreng Spesial Ala Rumah'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Nasi Goreng Spesial Ala Rumah'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Nasi Goreng Spesial Ala Rumah'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Nasi Goreng Spesial Ala Rumah'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Cabai merah'
 where r.title = 'Nasi Goreng Spesial Ala Rumah'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1/2 sdt'
  from public.recipes r
  join public.ingredients i on i.name = 'Garam'
 where r.title = 'Nasi Goreng Spesial Ala Rumah'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '250 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Spaghetti'
 where r.title = 'Spaghetti Carbonara Creamy'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '100 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Smoked beef'
 where r.title = 'Spaghetti Carbonara Creamy'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '60 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Keju parmesan'
 where r.title = 'Spaghetti Carbonara Creamy'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Telur kuning'
 where r.title = 'Spaghetti Carbonara Creamy'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Spaghetti Carbonara Creamy'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 sdt'
  from public.recipes r
  join public.ingredients i on i.name = 'Lada hitam'
 where r.title = 'Spaghetti Carbonara Creamy'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, 'secukupnya'
  from public.recipes r
  join public.ingredients i on i.name = 'Garam'
 where r.title = 'Spaghetti Carbonara Creamy'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '700 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Tomat matang'
 where r.title = 'Sup Tomat Panggang'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang bombai'
 where r.title = 'Sup Tomat Panggang'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Sup Tomat Panggang'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '500 ml'
  from public.recipes r
  join public.ingredients i on i.name = 'Kaldu sayur'
 where r.title = 'Sup Tomat Panggang'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '100 ml'
  from public.recipes r
  join public.ingredients i on i.name = 'Krim segar'
 where r.title = 'Sup Tomat Panggang'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Minyak zaitun'
 where r.title = 'Sup Tomat Panggang'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Pisang kepok'
 where r.title = 'Pancake Pisang Madu'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '150 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Tepung terigu'
 where r.title = 'Pancake Pisang Madu'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Telur'
 where r.title = 'Pancake Pisang Madu'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '150 ml'
  from public.recipes r
  join public.ingredients i on i.name = 'Susu'
 where r.title = 'Pancake Pisang Madu'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Madu'
 where r.title = 'Pancake Pisang Madu'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1/2 sdt'
  from public.recipes r
  join public.ingredients i on i.name = 'Baking powder'
 where r.title = 'Pancake Pisang Madu'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 kg'
  from public.recipes r
  join public.ingredients i on i.name = 'Daging sapi'
 where r.title = 'Rendang Daging Sapi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '800 ml'
  from public.recipes r
  join public.ingredients i on i.name = 'Santan kental'
 where r.title = 'Rendang Daging Sapi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '15 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Cabai merah'
 where r.title = 'Rendang Daging Sapi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '12 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Rendang Daging Sapi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '6 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Rendang Daging Sapi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 cm'
  from public.recipes r
  join public.ingredients i on i.name = 'Lengkuas'
 where r.title = 'Rendang Daging Sapi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 batang'
  from public.recipes r
  join public.ingredients i on i.name = 'Serai'
 where r.title = 'Rendang Daging Sapi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '6 lembar'
  from public.recipes r
  join public.ingredients i on i.name = 'Daun jeruk'
 where r.title = 'Rendang Daging Sapi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 kantong'
  from public.recipes r
  join public.ingredients i on i.name = 'Teh hitam'
 where r.title = 'Es Teh Lemon Mint'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Lemon'
 where r.title = 'Es Teh Lemon Mint'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '6 lembar'
  from public.recipes r
  join public.ingredients i on i.name = 'Daun mint'
 where r.title = 'Es Teh Lemon Mint'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Madu'
 where r.title = 'Es Teh Lemon Mint'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, 'secukupnya'
  from public.recipes r
  join public.ingredients i on i.name = 'Es batu'
 where r.title = 'Es Teh Lemon Mint'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 ikat'
  from public.recipes r
  join public.ingredients i on i.name = 'Kangkung'
 where r.title = 'Tumis Kangkung Terasi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 sdt'
  from public.recipes r
  join public.ingredients i on i.name = 'Terasi'
 where r.title = 'Tumis Kangkung Terasi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '8 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Cabai rawit'
 where r.title = 'Tumis Kangkung Terasi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Tumis Kangkung Terasi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Tumis Kangkung Terasi'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 ekor'
  from public.recipes r
  join public.ingredients i on i.name = 'Ayam'
 where r.title = 'Ayam Bakar Madu'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Madu'
 where r.title = 'Ayam Bakar Madu'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Ayam Bakar Madu'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '5 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Ayam Bakar Madu'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 sdt'
  from public.recipes r
  join public.ingredients i on i.name = 'Ketumbar'
 where r.title = 'Ayam Bakar Madu'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 batang'
  from public.recipes r
  join public.ingredients i on i.name = 'Serai'
 where r.title = 'Ayam Bakar Madu'
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

-- ------------------------------------------------------------
-- 4. The comments
-- ------------------------------------------------------------

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url, created_at)
select
  (select id from public.profiles order by created_at limit 1),
  r.id,
  'Cooksnap-ku jadi juga! Aku tambahin sedikit terasi, mantap.',
  'https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&q=80&w=600',
  '2026-11-29T10:02:00Z'
  from public.recipes r
 where r.title = 'Nasi Goreng Spesial Ala Rumah'
   and not exists (
     select 1 from public.comments x where x.content = 'Cooksnap-ku jadi juga! Aku tambahin sedikit terasi, mantap.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url, created_at)
select
  (select id from public.profiles order by created_at limit 1),
  r.id,
  'Nasi dinginnya beneran ngaruh. Nggak lengket sama sekali.',
  null,
  '2026-11-29T18:40:00Z'
  from public.recipes r
 where r.title = 'Nasi Goreng Spesial Ala Rumah'
   and not exists (
     select 1 from public.comments x where x.content = 'Nasi dinginnya beneran ngaruh. Nggak lengket sama sekali.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url, created_at)
select
  (select id from public.profiles order by created_at limit 1),
  r.id,
  'Baru tahu kalau air pasta itu wajib. Hasilnya jauh lebih enak.',
  'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&q=80&w=600',
  '2026-11-28T20:15:00Z'
  from public.recipes r
 where r.title = 'Spaghetti Carbonara Creamy'
   and not exists (
     select 1 from public.comments x where x.content = 'Baru tahu kalau air pasta itu wajib. Hasilnya jauh lebih enak.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url, created_at)
select
  (select id from public.profiles order by created_at limit 1),
  r.id,
  'Masak 3 jam, habis 10 menit. Kisah klasik rendang.',
  null,
  '2026-11-27T12:10:00Z'
  from public.recipes r
 where r.title = 'Rendang Daging Sapi'
   and not exists (
     select 1 from public.comments x where x.content = 'Masak 3 jam, habis 10 menit. Kisah klasik rendang.'
   );

-- ------------------------------------------------------------
-- 5. The likes
--    The counter trigger adds these to recipes.like_count.
-- ------------------------------------------------------------

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles order by created_at limit 1),
  r.id
  from public.recipes r
 where r.title = 'Nasi Goreng Spesial Ala Rumah'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles order by created_at limit 1)
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles order by created_at limit 1),
  r.id
  from public.recipes r
 where r.title = 'Spaghetti Carbonara Creamy'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles order by created_at limit 1)
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles order by created_at limit 1),
  r.id
  from public.recipes r
 where r.title = 'Rendang Daging Sapi'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles order by created_at limit 1)
   );

-- ------------------------------------------------------------
-- 6. Sample notifications
--    The trigger creates these on its own when somebody likes or
--    comments. These two rows show the shape of the list.
-- ------------------------------------------------------------
insert into public.notifications
  (user_id, actor_id, actor_name, type, recipe_id, message, is_read, created_at)
select
  p.id,
  null,
  'Someone',
  'like',
  r.id,
  'Someone liked your recipe.',
  false,
  now()
  from public.profiles p
  join public.recipes r on r.title = 'Nasi Goreng Spesial Ala Rumah'
 where not exists (
   select 1 from public.notifications n where n.message = 'Someone liked your recipe.'
 );


-- ------------------------------------------------------------
-- 7. Confirm the result
-- ------------------------------------------------------------
select
  (select count(*) from public.recipes)             as recipes,
  (select count(*) from public.ingredients)         as ingredients,
  (select count(*) from public.recipe_ingredients)  as ingredient_links,
  (select count(*) from public.comments)            as comments,
  (select count(*) from public.likes)               as likes,
  (select count(*) from public.notifications)       as notifications;
