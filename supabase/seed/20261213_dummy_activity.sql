-- ============================================================
--  Let Me Cook — activity for the ten sample accounts
--  SE20261 - President University
-- ------------------------------------------------------------
--  Run this ONCE in the Supabase SQL Editor
--  (Dashboard -> SQL Editor -> New query -> paste -> Run).
--
--  What this file does
--  -------------------
--  It gives the ten sample accounts a life of their own:
--  twenty recipes (two per person), forty likes, twenty
--  comments (seven of them with a cook snap photo), and
--  twenty bookmarks. The recipe detail page, the feed, the
--  notification list, and the saved page all have something
--  to show, so the application can be tested with real data
--  instead of an empty screen.
--
--  The accounts
--  ------------
--  Every row is written for the accounts created by
--  seed/20261212_dummy_users.sql. Nobody likes or comments on
--  their own recipe, so the notification list has a sender
--  on every entry.
--
--  The script is idempotent. Running it twice does not create
--  duplicates and does not break the existing content: a
--  recipe with the same title keeps its row and is refreshed.
--
--  These accounts are for testing only. Delete them before the
--  project is handed in.
-- ============================================================

set search_path = public, extensions;

-- ------------------------------------------------------------
-- 0. This script needs the ten accounts
--    Nothing is inserted when they are missing, so the script
--    refuses to run instead of failing halfway through.
-- ------------------------------------------------------------
do $$
begin
  if (select count(*) from public.profiles where email like '%@test.mail') < 10 then
    raise exception 'NO_SAMPLE_ACCOUNTS: run seed/20261212_dummy_users.sql first.';
  end if;
end $$;

-- ------------------------------------------------------------
-- 1. The ingredient vocabulary
--    The new terms the recipes need. The ones that already
--    exist are skipped.
-- ------------------------------------------------------------
insert into public.ingredients (name) values
  ('Ayam suwir'),
  ('Cabai hijau'),
  ('Daging babi'),
  ('Gula aren'),
  ('Ikan'),
  ('Kangkung'),
  ('Kemangi'),
  ('Madu'),
  ('Mie instant'),
  ('Nasi putih dingin'),
  ('Telur ayam'),
  ('Tempe'),
  ('Terasi'),
  ('Tomat matang')
on conflict (name) do nothing;

-- ------------------------------------------------------------
-- 2. The recipes
--    Two per account, so every author in the feed has more
--    than one post.
-- ------------------------------------------------------------
insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'budi.santoso@test.mail'),
  'Nasi Goreng Kaki Tiga Ala Budi',
  'Resep Nasi Goreng Kaki Tiga Ala Budi. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&q=80&w=900',
  'published',
  20,
  2,
  'Nasi & Mie',
  '["Potong Bawang putih dan siapkan Nasi putih dingin.", "Tumis bawang merah dan bawang putih sampai harum.", "Masukkan Nasi putih dingin lalu masak sampai matang.", "Bumbui dengan kecap manis dan garam, aduk rata.", "Sajikan selagi hangat dengan telur mata sapi."]'::jsonb,
  '2026-12-01T06:00:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Nasi Goreng Kaki Tiga Ala Budi'
     and x.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
);

update public.recipes x
   set description  = 'Resep Nasi Goreng Kaki Tiga Ala Budi. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&q=80&w=900',
       steps        = '["Potong Bawang putih dan siapkan Nasi putih dingin.", "Tumis bawang merah dan bawang putih sampai harum.", "Masukkan Nasi putih dingin lalu masak sampai matang.", "Bumbui dengan kecap manis dan garam, aduk rata.", "Sajikan selagi hangat dengan telur mata sapi."]'::jsonb,
       category     = 'Nasi & Mie',
       cook_minutes = 20,
       servings     = 2
 where x.title = 'Nasi Goreng Kaki Tiga Ala Budi'
   and x.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail');

-- the ingredients of Nasi Goreng Kaki Tiga Ala Budi
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 piring'
  from public.recipes r
  join public.ingredients i on i.name = 'Nasi putih dingin'
 where r.title = 'Nasi Goreng Kaki Tiga Ala Budi'
   and r.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '150 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Ayam suwir'
 where r.title = 'Nasi Goreng Kaki Tiga Ala Budi'
   and r.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Nasi Goreng Kaki Tiga Ala Budi'
   and r.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Nasi Goreng Kaki Tiga Ala Budi'
   and r.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Telur ayam'
 where r.title = 'Nasi Goreng Kaki Tiga Ala Budi'
   and r.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'budi.santoso@test.mail'),
  'Mie Goreng Jawa Klasik',
  'Resep Mie Goreng Jawa Klasik. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&q=80&w=900',
  'published',
  15,
  2,
  'Nasi & Mie',
  '["Potong Cabai merah dan siapkan Mie instant.", "Tumis bawang merah dan bawang putih sampai harum.", "Masukkan Mie instant lalu masak sampai matang.", "Bumbui dengan kecap manis dan garam, aduk rata.", "Sajikan selagi hangat dengan telur mata sapi."]'::jsonb,
  '2026-12-02T07:07:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Mie Goreng Jawa Klasik'
     and x.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
);

update public.recipes x
   set description  = 'Resep Mie Goreng Jawa Klasik. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&q=80&w=900',
       steps        = '["Potong Cabai merah dan siapkan Mie instant.", "Tumis bawang merah dan bawang putih sampai harum.", "Masukkan Mie instant lalu masak sampai matang.", "Bumbui dengan kecap manis dan garam, aduk rata.", "Sajikan selagi hangat dengan telur mata sapi."]'::jsonb,
       category     = 'Nasi & Mie',
       cook_minutes = 15,
       servings     = 2
 where x.title = 'Mie Goreng Jawa Klasik'
   and x.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail');

-- the ingredients of Mie Goreng Jawa Klasik
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 bungkus'
  from public.recipes r
  join public.ingredients i on i.name = 'Mie instant'
 where r.title = 'Mie Goreng Jawa Klasik'
   and r.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Mie Goreng Jawa Klasik'
   and r.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '5 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Cabai merah'
 where r.title = 'Mie Goreng Jawa Klasik'
   and r.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Mie Goreng Jawa Klasik'
   and r.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang bombai'
 where r.title = 'Mie Goreng Jawa Klasik'
   and r.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'siti.aminah@test.mail'),
  'Nasi Cikur Sunda Praktis',
  'Resep Nasi Cikur Sunda Praktis. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&q=80&w=900',
  'published',
  30,
  3,
  'Nasi & Mie',
  '["Potong Kecap manis dan siapkan Beras.", "Tumis bawang merah dan bawang putih sampai harum.", "Masukkan Beras lalu masak sampai matang.", "Bumbui dengan kecap manis dan garam, aduk rata.", "Sajikan selagi hangat dengan telur mata sapi."]'::jsonb,
  '2026-12-03T08:14:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Nasi Cikur Sunda Praktis'
     and x.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
);

update public.recipes x
   set description  = 'Resep Nasi Cikur Sunda Praktis. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&q=80&w=900',
       steps        = '["Potong Kecap manis dan siapkan Beras.", "Tumis bawang merah dan bawang putih sampai harum.", "Masukkan Beras lalu masak sampai matang.", "Bumbui dengan kecap manis dan garam, aduk rata.", "Sajikan selagi hangat dengan telur mata sapi."]'::jsonb,
       category     = 'Nasi & Mie',
       cook_minutes = 30,
       servings     = 3
 where x.title = 'Nasi Cikur Sunda Praktis'
   and x.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail');

-- the ingredients of Nasi Cikur Sunda Praktis
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 cup'
  from public.recipes r
  join public.ingredients i on i.name = 'Beras'
 where r.title = 'Nasi Cikur Sunda Praktis'
   and r.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '400 ml'
  from public.recipes r
  join public.ingredients i on i.name = 'Santan'
 where r.title = 'Nasi Cikur Sunda Praktis'
   and r.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Nasi Cikur Sunda Praktis'
   and r.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Nasi Cikur Sunda Praktis'
   and r.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang bombai'
 where r.title = 'Nasi Cikur Sunda Praktis'
   and r.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'siti.aminah@test.mail'),
  'Mendoan Goreng Crispy',
  'Resep Mendoan Goreng Crispy. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&q=80&w=900',
  'published',
  25,
  4,
  'Camilan',
  '["Siapkan Garam dan haluskan bersama Tempe.", "Campurkan bumbu dengan bahan utama sampai rata.", "Tuang adonan dengan rapi di wajan.", "Goreng sampai kecokelatan, lalu angkat.", "Dinginkan dan sajikan sebagai teman ngobrol."]'::jsonb,
  '2026-12-04T09:21:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Mendoan Goreng Crispy'
     and x.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
);

update public.recipes x
   set description  = 'Resep Mendoan Goreng Crispy. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&q=80&w=900',
       steps        = '["Siapkan Garam dan haluskan bersama Tempe.", "Campurkan bumbu dengan bahan utama sampai rata.", "Tuang adonan dengan rapi di wajan.", "Goreng sampai kecokelatan, lalu angkat.", "Dinginkan dan sajikan sebagai teman ngobrol."]'::jsonb,
       category     = 'Camilan',
       cook_minutes = 25,
       servings     = 4
 where x.title = 'Mendoan Goreng Crispy'
   and x.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail');

-- the ingredients of Mendoan Goreng Crispy
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '250 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Tempe'
 where r.title = 'Mendoan Goreng Crispy'
   and r.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Mendoan Goreng Crispy'
   and r.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1/2 sdt'
  from public.recipes r
  join public.ingredients i on i.name = 'Garam'
 where r.title = 'Mendoan Goreng Crispy'
   and r.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Tepung terigu'
 where r.title = 'Mendoan Goreng Crispy'
   and r.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, 'secukupnya'
  from public.recipes r
  join public.ingredients i on i.name = 'Minyak goreng'
 where r.title = 'Mendoan Goreng Crispy'
   and r.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'agus.prasetyo@test.mail'),
  'Rawon Surabaya Bersejarah',
  'Resep Rawon Surabaya Bersejarah. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&q=80&w=900',
  'published',
  60,
  4,
  'Sup',
  '["Cuci bersih dan potong Bawang merah.", "Rebus kaldu dengan bawang, jahe, dan lengkuas.", "Masukkan Daging sapi dan masak dengan api kecil sampai empuk.", "Tambahkan garam dan kecap manis, koreksi rasa.", "Sajikan dalam mangkuk dengan daun jeruk."]'::jsonb,
  '2026-12-05T10:28:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Rawon Surabaya Bersejarah'
     and x.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
);

update public.recipes x
   set description  = 'Resep Rawon Surabaya Bersejarah. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&q=80&w=900',
       steps        = '["Cuci bersih dan potong Bawang merah.", "Rebus kaldu dengan bawang, jahe, dan lengkuas.", "Masukkan Daging sapi dan masak dengan api kecil sampai empuk.", "Tambahkan garam dan kecap manis, koreksi rasa.", "Sajikan dalam mangkuk dengan daun jeruk."]'::jsonb,
       category     = 'Sup',
       cook_minutes = 60,
       servings     = 4
 where x.title = 'Rawon Surabaya Bersejarah'
   and x.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail');

-- the ingredients of Rawon Surabaya Bersejarah
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '500 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Daging sapi'
 where r.title = 'Rawon Surabaya Bersejarah'
   and r.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang bombai'
 where r.title = 'Rawon Surabaya Bersejarah'
   and r.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '5 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Rawon Surabaya Bersejarah'
   and r.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Rawon Surabaya Bersejarah'
   and r.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 lembar'
  from public.recipes r
  join public.ingredients i on i.name = 'Daun jeruk'
 where r.title = 'Rawon Surabaya Bersejarah'
   and r.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'agus.prasetyo@test.mail'),
  'Sate Ayam Madu Khas Agus',
  'Resep Sate Ayam Madu Khas Agus. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1519984388953-d2406bc725e1?auto=format&fit=crop&q=80&w=900',
  'published',
  40,
  4,
  'Ayam',
  '["Marinating Bawang putih dengan bumbu dan garam.", "Tumis bumbu sampai harum, lalu masukkan Ayam.", "Masak dengan api sedang sampai daging matang.", "Tambahkan kecap manis dan biarkan meresap.", "Sajikan dengan nasi hangat dan lalapan."]'::jsonb,
  '2026-12-06T11:35:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Sate Ayam Madu Khas Agus'
     and x.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
);

update public.recipes x
   set description  = 'Resep Sate Ayam Madu Khas Agus. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1519984388953-d2406bc725e1?auto=format&fit=crop&q=80&w=900',
       steps        = '["Marinating Bawang putih dengan bumbu dan garam.", "Tumis bumbu sampai harum, lalu masukkan Ayam.", "Masak dengan api sedang sampai daging matang.", "Tambahkan kecap manis dan biarkan meresap.", "Sajikan dengan nasi hangat dan lalapan."]'::jsonb,
       category     = 'Ayam',
       cook_minutes = 40,
       servings     = 4
 where x.title = 'Sate Ayam Madu Khas Agus'
   and x.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail');

-- the ingredients of Sate Ayam Madu Khas Agus
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '600 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Ayam'
 where r.title = 'Sate Ayam Madu Khas Agus'
   and r.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Madu'
 where r.title = 'Sate Ayam Madu Khas Agus'
   and r.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Sate Ayam Madu Khas Agus'
   and r.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Sate Ayam Madu Khas Agus'
   and r.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'dewi.lestari@test.mail'),
  'Gudeg Khas Yogyakarta',
  'Resep Gudeg Khas Yogyakarta. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=900',
  'published',
  50,
  4,
  'Nasi & Mie',
  '["Potong Kecap manis dan siapkan Beras.", "Tumis bawang merah dan bawang putih sampai harum.", "Masukkan Beras lalu masak sampai matang.", "Bumbui dengan kecap manis dan garam, aduk rata.", "Sajikan selagi hangat dengan telur mata sapi."]'::jsonb,
  '2026-12-07T12:42:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Gudeg Khas Yogyakarta'
     and x.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
);

update public.recipes x
   set description  = 'Resep Gudeg Khas Yogyakarta. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=900',
       steps        = '["Potong Kecap manis dan siapkan Beras.", "Tumis bawang merah dan bawang putih sampai harum.", "Masukkan Beras lalu masak sampai matang.", "Bumbui dengan kecap manis dan garam, aduk rata.", "Sajikan selagi hangat dengan telur mata sapi."]'::jsonb,
       category     = 'Nasi & Mie',
       cook_minutes = 50,
       servings     = 4
 where x.title = 'Gudeg Khas Yogyakarta'
   and x.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail');

-- the ingredients of Gudeg Khas Yogyakarta
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 cup'
  from public.recipes r
  join public.ingredients i on i.name = 'Beras'
 where r.title = 'Gudeg Khas Yogyakarta'
   and r.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '150 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Gula aren'
 where r.title = 'Gudeg Khas Yogyakarta'
   and r.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Gudeg Khas Yogyakarta'
   and r.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Gudeg Khas Yogyakarta'
   and r.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Telur ayam'
 where r.title = 'Gudeg Khas Yogyakarta'
   and r.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'dewi.lestari@test.mail'),
  'Sate Klathak Mercon Pedas',
  'Resep Sate Klathak Mercon Pedas. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1607330289024-1535c6b4e1c1?auto=format&fit=crop&q=80&w=900',
  'published',
  45,
  3,
  'Ayam',
  '["Marinating Bawang merah dengan bumbu dan garam.", "Tumis bumbu sampai harum, lalu masukkan Ayam.", "Masak dengan api sedang sampai daging matang.", "Tambahkan kecap manis dan biarkan meresap.", "Sajikan dengan nasi hangat dan lalapan."]'::jsonb,
  '2026-12-08T13:49:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Sate Klathak Mercon Pedas'
     and x.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
);

update public.recipes x
   set description  = 'Resep Sate Klathak Mercon Pedas. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1607330289024-1535c6b4e1c1?auto=format&fit=crop&q=80&w=900',
       steps        = '["Marinating Bawang merah dengan bumbu dan garam.", "Tumis bumbu sampai harum, lalu masukkan Ayam.", "Masak dengan api sedang sampai daging matang.", "Tambahkan kecap manis dan biarkan meresap.", "Sajikan dengan nasi hangat dan lalapan."]'::jsonb,
       category     = 'Ayam',
       cook_minutes = 45,
       servings     = 3
 where x.title = 'Sate Klathak Mercon Pedas'
   and x.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail');

-- the ingredients of Sate Klathak Mercon Pedas
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '500 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Ayam'
 where r.title = 'Sate Klathak Mercon Pedas'
   and r.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Sate Klathak Mercon Pedas'
   and r.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '6 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Sate Klathak Mercon Pedas'
   and r.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '10 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Cabai merah'
 where r.title = 'Sate Klathak Mercon Pedas'
   and r.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 sdt'
  from public.recipes r
  join public.ingredients i on i.name = 'Garam'
 where r.title = 'Sate Klathak Mercon Pedas'
   and r.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'rina.kartika@test.mail'),
  'Lawar Sayur Bali',
  'Resep Lawar Sayur Bali. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80&w=900',
  'published',
  25,
  4,
  'Sayur',
  '["Cuci dan potong Bawang merah.", "Bumbu balado dengan bawang, cabai, dan lengkuas.", "Masukkan Kangkung dan aduk sampai layu.", "Tambahkan air dan garam, masak sampai matang.", "Sajikan dengan kerupuk dan sambal."]'::jsonb,
  '2026-12-09T14:56:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Lawar Sayur Bali'
     and x.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
);

update public.recipes x
   set description  = 'Resep Lawar Sayur Bali. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80&w=900',
       steps        = '["Cuci dan potong Bawang merah.", "Bumbu balado dengan bawang, cabai, dan lengkuas.", "Masukkan Kangkung dan aduk sampai layu.", "Tambahkan air dan garam, masak sampai matang.", "Sajikan dengan kerupuk dan sambal."]'::jsonb,
       category     = 'Sayur',
       cook_minutes = 25,
       servings     = 4
 where x.title = 'Lawar Sayur Bali'
   and x.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail');

-- the ingredients of Lawar Sayur Bali
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 ikat'
  from public.recipes r
  join public.ingredients i on i.name = 'Kangkung'
 where r.title = 'Lawar Sayur Bali'
   and r.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Lawar Sayur Bali'
   and r.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Lawar Sayur Bali'
   and r.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '100 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Kemangi'
 where r.title = 'Lawar Sayur Bali'
   and r.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Minyak goreng'
 where r.title = 'Lawar Sayur Bali'
   and r.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'rina.kartika@test.mail'),
  'Sate Lilit Udang Bali',
  'Resep Sate Lilit Udang Bali. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1560717789-0ac7c58ac90a?auto=format&fit=crop&q=80&w=900',
  'published',
  35,
  4,
  'Ayam',
  '["Marinating Bawang putih dengan bumbu dan garam.", "Tumis bumbu sampai harum, lalu masukkan Ayam.", "Masak dengan api sedang sampai daging matang.", "Tambahkan kecap manis dan biarkan meresap.", "Sajikan dengan nasi hangat dan lalapan."]'::jsonb,
  '2026-12-10T15:03:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Sate Lilit Udang Bali'
     and x.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
);

update public.recipes x
   set description  = 'Resep Sate Lilit Udang Bali. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1560717789-0ac7c58ac90a?auto=format&fit=crop&q=80&w=900',
       steps        = '["Marinating Bawang putih dengan bumbu dan garam.", "Tumis bumbu sampai harum, lalu masukkan Ayam.", "Masak dengan api sedang sampai daging matang.", "Tambahkan kecap manis dan biarkan meresap.", "Sajikan dengan nasi hangat dan lalapan."]'::jsonb,
       category     = 'Ayam',
       cook_minutes = 35,
       servings     = 4
 where x.title = 'Sate Lilit Udang Bali'
   and x.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail');

-- the ingredients of Sate Lilit Udang Bali
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '500 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Ayam'
 where r.title = 'Sate Lilit Udang Bali'
   and r.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Telur ayam'
 where r.title = 'Sate Lilit Udang Bali'
   and r.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Sate Lilit Udang Bali'
   and r.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '100 ml'
  from public.recipes r
  join public.ingredients i on i.name = 'Santan'
 where r.title = 'Sate Lilit Udang Bali'
   and r.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Sate Lilit Udang Bali'
   and r.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'andi.wijaya@test.mail'),
  'Soto Medan Babi',
  'Resep Soto Medan Babi. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&q=80&w=900',
  'published',
  70,
  5,
  'Sup',
  '["Cuci bersih dan potong Bawang putih.", "Rebus kaldu dengan bawang, jahe, dan lengkuas.", "Masukkan Daging babi dan masak dengan api kecil sampai empuk.", "Tambahkan garam dan kecap manis, koreksi rasa.", "Sajikan dalam mangkuk dengan daun jeruk."]'::jsonb,
  '2026-12-01T16:10:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Soto Medan Babi'
     and x.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
);

update public.recipes x
   set description  = 'Resep Soto Medan Babi. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&q=80&w=900',
       steps        = '["Cuci bersih dan potong Bawang putih.", "Rebus kaldu dengan bawang, jahe, dan lengkuas.", "Masukkan Daging babi dan masak dengan api kecil sampai empuk.", "Tambahkan garam dan kecap manis, koreksi rasa.", "Sajikan dalam mangkuk dengan daun jeruk."]'::jsonb,
       category     = 'Sup',
       cook_minutes = 70,
       servings     = 5
 where x.title = 'Soto Medan Babi'
   and x.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail');

-- the ingredients of Soto Medan Babi
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '600 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Daging babi'
 where r.title = 'Soto Medan Babi'
   and r.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '6 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Soto Medan Babi'
   and r.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Soto Medan Babi'
   and r.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Soto Medan Babi'
   and r.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 cm'
  from public.recipes r
  join public.ingredients i on i.name = 'Jahe'
 where r.title = 'Soto Medan Babi'
   and r.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'andi.wijaya@test.mail'),
  'Mie Rebus Medan',
  'Resep Mie Rebus Medan. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&q=80&w=900',
  'published',
  25,
  3,
  'Nasi & Mie',
  '["Potong Bawang merah dan siapkan Mie instant.", "Tumis bawang merah dan bawang putih sampai harum.", "Masukkan Mie instant lalu masak sampai matang.", "Bumbui dengan kecap manis dan garam, aduk rata.", "Sajikan selagi hangat dengan telur mata sapi."]'::jsonb,
  '2026-12-02T17:17:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Mie Rebus Medan'
     and x.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
);

update public.recipes x
   set description  = 'Resep Mie Rebus Medan. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&q=80&w=900',
       steps        = '["Potong Bawang merah dan siapkan Mie instant.", "Tumis bawang merah dan bawang putih sampai harum.", "Masukkan Mie instant lalu masak sampai matang.", "Bumbui dengan kecap manis dan garam, aduk rata.", "Sajikan selagi hangat dengan telur mata sapi."]'::jsonb,
       category     = 'Nasi & Mie',
       cook_minutes = 25,
       servings     = 3
 where x.title = 'Mie Rebus Medan'
   and x.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail');

-- the ingredients of Mie Rebus Medan
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 bungkus'
  from public.recipes r
  join public.ingredients i on i.name = 'Mie instant'
 where r.title = 'Mie Rebus Medan'
   and r.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Tomat matang'
 where r.title = 'Mie Rebus Medan'
   and r.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Mie Rebus Medan'
   and r.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Mie Rebus Medan'
   and r.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Telur ayam'
 where r.title = 'Mie Rebus Medan'
   and r.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'maya.anggraini@test.mail'),
  'Lumpia Semarang Goreng',
  'Resep Lumpia Semarang Goreng. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1493770348161-369560ae357d?auto=format&fit=crop&q=80&w=900',
  'published',
  30,
  4,
  'Camilan',
  '["Siapkan Kecap manis dan haluskan bersama Tepung terigu.", "Campurkan bumbu dengan bahan utama sampai rata.", "Tuang adonan dengan rapi di wajan.", "Goreng sampai kecokelatan, lalu angkat.", "Dinginkan dan sajikan sebagai teman ngobrol."]'::jsonb,
  '2026-12-03T06:24:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Lumpia Semarang Goreng'
     and x.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
);

update public.recipes x
   set description  = 'Resep Lumpia Semarang Goreng. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1493770348161-369560ae357d?auto=format&fit=crop&q=80&w=900',
       steps        = '["Siapkan Kecap manis dan haluskan bersama Tepung terigu.", "Campurkan bumbu dengan bahan utama sampai rata.", "Tuang adonan dengan rapi di wajan.", "Goreng sampai kecokelatan, lalu angkat.", "Dinginkan dan sajikan sebagai teman ngobrol."]'::jsonb,
       category     = 'Camilan',
       cook_minutes = 30,
       servings     = 4
 where x.title = 'Lumpia Semarang Goreng'
   and x.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail');

-- the ingredients of Lumpia Semarang Goreng
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '250 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Tepung terigu'
 where r.title = 'Lumpia Semarang Goreng'
   and r.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang bombai'
 where r.title = 'Lumpia Semarang Goreng'
   and r.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Lumpia Semarang Goreng'
   and r.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, 'secukupnya'
  from public.recipes r
  join public.ingredients i on i.name = 'Minyak goreng'
 where r.title = 'Lumpia Semarang Goreng'
   and r.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1/2 sdt'
  from public.recipes r
  join public.ingredients i on i.name = 'Garam'
 where r.title = 'Lumpia Semarang Goreng'
   and r.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'maya.anggraini@test.mail'),
  'Ayam Kecap Khas Semarang',
  'Resep Ayam Kecap Khas Semarang. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=900',
  'published',
  40,
  3,
  'Ayam',
  '["Marinating Bawang bombai dengan bumbu dan garam.", "Tumis bumbu sampai harum, lalu masukkan Ayam.", "Masak dengan api sedang sampai daging matang.", "Tambahkan kecap manis dan biarkan meresap.", "Sajikan dengan nasi hangat dan lalapan."]'::jsonb,
  '2026-12-04T07:31:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Ayam Kecap Khas Semarang'
     and x.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
);

update public.recipes x
   set description  = 'Resep Ayam Kecap Khas Semarang. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=900',
       steps        = '["Marinating Bawang bombai dengan bumbu dan garam.", "Tumis bumbu sampai harum, lalu masukkan Ayam.", "Masak dengan api sedang sampai daging matang.", "Tambahkan kecap manis dan biarkan meresap.", "Sajikan dengan nasi hangat dan lalapan."]'::jsonb,
       category     = 'Ayam',
       cook_minutes = 40,
       servings     = 3
 where x.title = 'Ayam Kecap Khas Semarang'
   and x.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail');

-- the ingredients of Ayam Kecap Khas Semarang
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '500 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Ayam'
 where r.title = 'Ayam Kecap Khas Semarang'
   and r.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Ayam Kecap Khas Semarang'
   and r.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang bombai'
 where r.title = 'Ayam Kecap Khas Semarang'
   and r.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Ayam Kecap Khas Semarang'
   and r.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Gula pasir'
 where r.title = 'Ayam Kecap Khas Semarang'
   and r.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'rizky.firmansyah@test.mail'),
  'Rendang Daging Sapi Padang',
  'Resep Rendang Daging Sapi Padang. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&q=80&w=900',
  'published',
  180,
  6,
  'Daging',
  '["Potong Bawang merah jadi ukuran sedang lalu marinasi.", "Tumbuk bumbu dengan kemangi dan garam sampai pasta.", "Masak Daging sapi dengan api kecil sampai empuk dan kental.", "Aduk perlahan dan tambahkan kaldu secukupnya.", "Diamkan supaya rasa meresap, lalu sajikan."]'::jsonb,
  '2026-12-05T08:38:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Rendang Daging Sapi Padang'
     and x.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
);

update public.recipes x
   set description  = 'Resep Rendang Daging Sapi Padang. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&q=80&w=900',
       steps        = '["Potong Bawang merah jadi ukuran sedang lalu marinasi.", "Tumbuk bumbu dengan kemangi dan garam sampai pasta.", "Masak Daging sapi dengan api kecil sampai empuk dan kental.", "Aduk perlahan dan tambahkan kaldu secukupnya.", "Diamkan supaya rasa meresap, lalu sajikan."]'::jsonb,
       category     = 'Daging',
       cook_minutes = 180,
       servings     = 6
 where x.title = 'Rendang Daging Sapi Padang'
   and x.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail');

-- the ingredients of Rendang Daging Sapi Padang
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 kg'
  from public.recipes r
  join public.ingredients i on i.name = 'Daging sapi'
 where r.title = 'Rendang Daging Sapi Padang'
   and r.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '15 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Cabai merah'
 where r.title = 'Rendang Daging Sapi Padang'
   and r.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '12 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Rendang Daging Sapi Padang'
   and r.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '6 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Rendang Daging Sapi Padang'
   and r.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 cm'
  from public.recipes r
  join public.ingredients i on i.name = 'Lengkuas'
 where r.title = 'Rendang Daging Sapi Padang'
   and r.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 batang'
  from public.recipes r
  join public.ingredients i on i.name = 'Serai'
 where r.title = 'Rendang Daging Sapi Padang'
   and r.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '6 lembar'
  from public.recipes r
  join public.ingredients i on i.name = 'Daun jeruk'
 where r.title = 'Rendang Daging Sapi Padang'
   and r.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'rizky.firmansyah@test.mail'),
  'Sambal Ijo Teri',
  'Resep Sambal Ijo Teri. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1432139555190-58524dae6a55?auto=format&fit=crop&q=80&w=900',
  'published',
  20,
  4,
  'Camilan',
  '["Siapkan Bawang merah dan haluskan bersama Cabai hijau.", "Campurkan bumbu dengan bahan utama sampai rata.", "Tuang adonan dengan rapi di wajan.", "Goreng sampai kecokelatan, lalu angkat.", "Dinginkan dan sajikan sebagai teman ngobrol."]'::jsonb,
  '2026-12-06T09:45:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Sambal Ijo Teri'
     and x.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
);

update public.recipes x
   set description  = 'Resep Sambal Ijo Teri. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1432139555190-58524dae6a55?auto=format&fit=crop&q=80&w=900',
       steps        = '["Siapkan Bawang merah dan haluskan bersama Cabai hijau.", "Campurkan bumbu dengan bahan utama sampai rata.", "Tuang adonan dengan rapi di wajan.", "Goreng sampai kecokelatan, lalu angkat.", "Dinginkan dan sajikan sebagai teman ngobrol."]'::jsonb,
       category     = 'Camilan',
       cook_minutes = 20,
       servings     = 4
 where x.title = 'Sambal Ijo Teri'
   and x.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail');

-- the ingredients of Sambal Ijo Teri
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '100 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Cabai hijau'
 where r.title = 'Sambal Ijo Teri'
   and r.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '5 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Cabai merah'
 where r.title = 'Sambal Ijo Teri'
   and r.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Sambal Ijo Teri'
   and r.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 sdt'
  from public.recipes r
  join public.ingredients i on i.name = 'Terasi'
 where r.title = 'Sambal Ijo Teri'
   and r.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Minyak goreng'
 where r.title = 'Sambal Ijo Teri'
   and r.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'fajar.nugroho@test.mail'),
  'Coto Makassar Babi',
  'Resep Coto Makassar Babi. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&q=80&w=900',
  'published',
  90,
  5,
  'Sup',
  '["Cuci bersih dan potong Kecap manis.", "Rebus kaldu dengan bawang, jahe, dan lengkuas.", "Masukkan Daging babi dan masak dengan api kecil sampai empuk.", "Tambahkan garam dan kecap manis, koreksi rasa.", "Sajikan dalam mangkuk dengan daun jeruk."]'::jsonb,
  '2026-12-07T10:52:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Coto Makassar Babi'
     and x.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
);

update public.recipes x
   set description  = 'Resep Coto Makassar Babi. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&q=80&w=900',
       steps        = '["Cuci bersih dan potong Kecap manis.", "Rebus kaldu dengan bawang, jahe, dan lengkuas.", "Masukkan Daging babi dan masak dengan api kecil sampai empuk.", "Tambahkan garam dan kecap manis, koreksi rasa.", "Sajikan dalam mangkuk dengan daun jeruk."]'::jsonb,
       category     = 'Sup',
       cook_minutes = 90,
       servings     = 5
 where x.title = 'Coto Makassar Babi'
   and x.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail');

-- the ingredients of Coto Makassar Babi
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '700 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Daging babi'
 where r.title = 'Coto Makassar Babi'
   and r.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang bombai'
 where r.title = 'Coto Makassar Babi'
   and r.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Coto Makassar Babi'
   and r.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '200 ml'
  from public.recipes r
  join public.ingredients i on i.name = 'Santan'
 where r.title = 'Coto Makassar Babi'
   and r.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 batang'
  from public.recipes r
  join public.ingredients i on i.name = 'Serai'
 where r.title = 'Coto Makassar Babi'
   and r.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'fajar.nugroho@test.mail'),
  'Pallumara Ikan Khas Makassar',
  'Resep Pallumara Ikan Khas Makassar. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1551782450-a2132b4ba21d?auto=format&fit=crop&q=80&w=900',
  'published',
  35,
  3,
  'Ikan & Seafood',
  '["Bersihkan Bawang putih dan sisakan bagian yang enak.", "Buat bumbu dari bawang, cabai, dan tomat.", "Tumis bumbu sampai harum, masukkan Ikan.", "Masak dengan api sedang dan tambahkan kecap manis.", "Sajikan dengan nasi hangat dan sambal."]'::jsonb,
  '2026-12-08T11:59:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Pallumara Ikan Khas Makassar'
     and x.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
);

update public.recipes x
   set description  = 'Resep Pallumara Ikan Khas Makassar. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1551782450-a2132b4ba21d?auto=format&fit=crop&q=80&w=900',
       steps        = '["Bersihkan Bawang putih dan sisakan bagian yang enak.", "Buat bumbu dari bawang, cabai, dan tomat.", "Tumis bumbu sampai harum, masukkan Ikan.", "Masak dengan api sedang dan tambahkan kecap manis.", "Sajikan dengan nasi hangat dan sambal."]'::jsonb,
       category     = 'Ikan & Seafood',
       cook_minutes = 35,
       servings     = 3
 where x.title = 'Pallumara Ikan Khas Makassar'
   and x.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail');

-- the ingredients of Pallumara Ikan Khas Makassar
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '500 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Ikan'
 where r.title = 'Pallumara Ikan Khas Makassar'
   and r.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '5 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Pallumara Ikan Khas Makassar'
   and r.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 siung'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang putih'
 where r.title = 'Pallumara Ikan Khas Makassar'
   and r.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Tomat matang'
 where r.title = 'Pallumara Ikan Khas Makassar'
   and r.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '1 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Pallumara Ikan Khas Makassar'
   and r.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'nadia.zahra@test.mail'),
  'Nasi Goreng Khas Depok',
  'Resep Nasi Goreng Khas Depok. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&q=80&w=900',
  'published',
  20,
  2,
  'Nasi & Mie',
  '["Potong Kecap manis dan siapkan Nasi putih dingin.", "Tumis bawang merah dan bawang putih sampai harum.", "Masukkan Nasi putih dingin lalu masak sampai matang.", "Bumbui dengan kecap manis dan garam, aduk rata.", "Sajikan selagi hangat dengan telur mata sapi."]'::jsonb,
  '2026-12-09T12:06:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Nasi Goreng Khas Depok'
     and x.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
);

update public.recipes x
   set description  = 'Resep Nasi Goreng Khas Depok. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&q=80&w=900',
       steps        = '["Potong Kecap manis dan siapkan Nasi putih dingin.", "Tumis bawang merah dan bawang putih sampai harum.", "Masukkan Nasi putih dingin lalu masak sampai matang.", "Bumbui dengan kecap manis dan garam, aduk rata.", "Sajikan selagi hangat dengan telur mata sapi."]'::jsonb,
       category     = 'Nasi & Mie',
       cook_minutes = 20,
       servings     = 2
 where x.title = 'Nasi Goreng Khas Depok'
   and x.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail');

-- the ingredients of Nasi Goreng Khas Depok
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 piring'
  from public.recipes r
  join public.ingredients i on i.name = 'Nasi putih dingin'
 where r.title = 'Nasi Goreng Khas Depok'
   and r.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Nasi Goreng Khas Depok'
   and r.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Nasi Goreng Khas Depok'
   and r.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Telur ayam'
 where r.title = 'Nasi Goreng Khas Depok'
   and r.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipes
  (user_id, title, description, image_url, status,
   cook_minutes, servings, category, steps, created_at)
select
  (select id from public.profiles where email = 'nadia.zahra@test.mail'),
  'Soto Asem Khas Betawi',
  'Resep Soto Asem Khas Betawi. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
  'https://images.unsplash.com/photo-1606787366850-de6330128bfc?auto=format&fit=crop&q=80&w=900',
  'published',
  40,
  4,
  'Sup',
  '["Cuci bersih dan potong Kecap manis.", "Rebus kaldu dengan bawang, jahe, dan lengkuas.", "Masukkan Ayam dan masak dengan api kecil sampai empuk.", "Tambahkan garam dan kecap manis, koreksi rasa.", "Sajikan dalam mangkuk dengan daun jeruk."]'::jsonb,
  '2026-12-10T13:13:00Z'
where not exists (
  select 1 from public.recipes x
   where x.title = 'Soto Asem Khas Betawi'
     and x.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
);

update public.recipes x
   set description  = 'Resep Soto Asem Khas Betawi. Bahan dan langkahnya sudah dicoba di dapur sendiri, jadi bisa langsung diikuti.',
       image_url    = 'https://images.unsplash.com/photo-1606787366850-de6330128bfc?auto=format&fit=crop&q=80&w=900',
       steps        = '["Cuci bersih dan potong Kecap manis.", "Rebus kaldu dengan bawang, jahe, dan lengkuas.", "Masukkan Ayam dan masak dengan api kecil sampai empuk.", "Tambahkan garam dan kecap manis, koreksi rasa.", "Sajikan dalam mangkuk dengan daun jeruk."]'::jsonb,
       category     = 'Sup',
       cook_minutes = 40,
       servings     = 4
 where x.title = 'Soto Asem Khas Betawi'
   and x.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail');

-- the ingredients of Soto Asem Khas Betawi
insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '500 g'
  from public.recipes r
  join public.ingredients i on i.name = 'Ayam'
 where r.title = 'Soto Asem Khas Betawi'
   and r.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '3 buah'
  from public.recipes r
  join public.ingredients i on i.name = 'Tomat matang'
 where r.title = 'Soto Asem Khas Betawi'
   and r.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Kecap manis'
 where r.title = 'Soto Asem Khas Betawi'
   and r.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '4 butir'
  from public.recipes r
  join public.ingredients i on i.name = 'Bawang merah'
 where r.title = 'Soto Asem Khas Betawi'
   and r.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );

insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
select r.id, i.id, '2 sdm'
  from public.recipes r
  join public.ingredients i on i.name = 'Minyak goreng'
 where r.title = 'Soto Asem Khas Betawi'
   and r.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   and not exists (
     select 1 from public.recipe_ingredients ri
      where ri.recipe_id = r.id and ri.ingredient_id = i.id
   );


-- ------------------------------------------------------------
-- 3. The likes
--    Everybody likes the recipes of other people, never their
--    own. The counter is left to the database trigger.
-- ------------------------------------------------------------
insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'budi.santoso@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Nasi Cikur Sunda Praktis'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'budi.santoso@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Sate Klathak Mercon Pedas'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'budi.santoso@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Lumpia Semarang Goreng'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'budi.santoso@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Pallumara Ikan Khas Makassar'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'siti.aminah@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Sate Ayam Madu Khas Agus'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'siti.aminah@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Soto Medan Babi'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'siti.aminah@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Sambal Ijo Teri'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'siti.aminah@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Nasi Goreng Kaki Tiga Ala Budi'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'agus.prasetyo@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Lawar Sayur Bali'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'agus.prasetyo@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Ayam Kecap Khas Semarang'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'agus.prasetyo@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Nasi Goreng Khas Depok'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'agus.prasetyo@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Mendoan Goreng Crispy'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'dewi.lestari@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Mie Rebus Medan'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'dewi.lestari@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Coto Makassar Babi'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'dewi.lestari@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Mie Goreng Jawa Klasik'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'dewi.lestari@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Lawar Sayur Bali'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'rina.kartika@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Rendang Daging Sapi Padang'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'rina.kartika@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Soto Asem Khas Betawi'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'rina.kartika@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Rawon Surabaya Bersejarah'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'rina.kartika@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Mie Rebus Medan'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'andi.wijaya@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Pallumara Ikan Khas Makassar'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'andi.wijaya@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Nasi Cikur Sunda Praktis'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'andi.wijaya@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Sate Klathak Mercon Pedas'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'andi.wijaya@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Rendang Daging Sapi Padang'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'maya.anggraini@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Nasi Goreng Kaki Tiga Ala Budi'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'maya.anggraini@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Sate Ayam Madu Khas Agus'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'maya.anggraini@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Soto Medan Babi'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'maya.anggraini@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Pallumara Ikan Khas Makassar'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'rizky.firmansyah@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Mendoan Goreng Crispy'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'rizky.firmansyah@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Lawar Sayur Bali'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'rizky.firmansyah@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Ayam Kecap Khas Semarang'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'rizky.firmansyah@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Nasi Goreng Kaki Tiga Ala Budi'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'fajar.nugroho@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Gudeg Khas Yogyakarta'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'fajar.nugroho@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Mie Rebus Medan'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'fajar.nugroho@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Nasi Goreng Khas Depok'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'fajar.nugroho@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Mendoan Goreng Crispy'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'nadia.zahra@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Sate Lilit Udang Bali'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'nadia.zahra@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Rendang Daging Sapi Padang'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'nadia.zahra@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Mie Goreng Jawa Klasik'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   );

insert into public.likes (user_id, recipe_id)
select
  (select id from public.profiles where email = 'nadia.zahra@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Gudeg Khas Yogyakarta'
   and not exists (
     select 1 from public.likes x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   );

-- ------------------------------------------------------------
-- 4. The comments
--    Seven of them carry a cook snap photo, so the photo
--    variant of the comment box is covered as well.
-- ------------------------------------------------------------
insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'budi.santoso@test.mail'),
  r.id,
  'Enak banget, save dulu!',
  'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&q=80&w=900'
  from public.recipes r
 where r.title = 'Mendoan Goreng Crispy'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
        and x.content = 'Enak banget, save dulu!'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'budi.santoso@test.mail'),
  r.id,
  'Baru coba, hasilnya mantap.',
  null
  from public.recipes r
 where r.title = 'Soto Medan Babi'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
        and x.content = 'Baru coba, hasilnya mantap.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'siti.aminah@test.mail'),
  r.id,
  'Boleh dong resepnya?',
  null
  from public.recipes r
 where r.title = 'Sate Ayam Madu Khas Agus'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
        and x.content = 'Boleh dong resepnya?'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'siti.aminah@test.mail'),
  r.id,
  'Masak buat keluarga, semuanya suka.',
  null
  from public.recipes r
 where r.title = 'Lumpia Semarang Goreng'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
        and x.content = 'Masak buat keluarga, semuanya suka.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'agus.prasetyo@test.mail'),
  r.id,
  'Ini selalu ada di menu rumah saya.',
  null
  from public.recipes r
 where r.title = 'Sate Klathak Mercon Pedas'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
        and x.content = 'Ini selalu ada di menu rumah saya.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'agus.prasetyo@test.mail'),
  r.id,
  'Versi gampang ini, bookmark dulu.',
  'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&q=80&w=900'
  from public.recipes r
 where r.title = 'Rendang Daging Sapi Padang'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
        and x.content = 'Versi gampang ini, bookmark dulu.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'dewi.lestari@test.mail'),
  r.id,
  'Sudah coba dan hasilnya nggak gagal.',
  'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&q=80&w=900'
  from public.recipes r
 where r.title = 'Sate Lilit Udang Bali'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
        and x.content = 'Sudah coba dan hasilnya nggak gagal.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'dewi.lestari@test.mail'),
  r.id,
  'Noted, minggu depan saya coba.',
  null
  from public.recipes r
 where r.title = 'Coto Makassar Babi'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
        and x.content = 'Noted, minggu depan saya coba.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'rina.kartika@test.mail'),
  r.id,
  'Enak banget, save dulu!',
  null
  from public.recipes r
 where r.title = 'Mie Rebus Medan'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
        and x.content = 'Enak banget, save dulu!'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'rina.kartika@test.mail'),
  r.id,
  'Baru coba, hasilnya mantap.',
  null
  from public.recipes r
 where r.title = 'Nasi Goreng Khas Depok'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
        and x.content = 'Baru coba, hasilnya mantap.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'andi.wijaya@test.mail'),
  r.id,
  'Boleh dong resepnya?',
  null
  from public.recipes r
 where r.title = 'Ayam Kecap Khas Semarang'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
        and x.content = 'Boleh dong resepnya?'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'andi.wijaya@test.mail'),
  r.id,
  'Masak buat keluarga, semuanya suka.',
  'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&q=80&w=900'
  from public.recipes r
 where r.title = 'Nasi Goreng Kaki Tiga Ala Budi'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
        and x.content = 'Masak buat keluarga, semuanya suka.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'maya.anggraini@test.mail'),
  r.id,
  'Ini selalu ada di menu rumah saya.',
  'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&q=80&w=900'
  from public.recipes r
 where r.title = 'Sambal Ijo Teri'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
        and x.content = 'Ini selalu ada di menu rumah saya.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'maya.anggraini@test.mail'),
  r.id,
  'Versi gampang ini, bookmark dulu.',
  null
  from public.recipes r
 where r.title = 'Nasi Cikur Sunda Praktis'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
        and x.content = 'Versi gampang ini, bookmark dulu.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'rizky.firmansyah@test.mail'),
  r.id,
  'Sudah coba dan hasilnya nggak gagal.',
  null
  from public.recipes r
 where r.title = 'Pallumara Ikan Khas Makassar'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
        and x.content = 'Sudah coba dan hasilnya nggak gagal.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'rizky.firmansyah@test.mail'),
  r.id,
  'Noted, minggu depan saya coba.',
  null
  from public.recipes r
 where r.title = 'Rawon Surabaya Bersejarah'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
        and x.content = 'Noted, minggu depan saya coba.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'fajar.nugroho@test.mail'),
  r.id,
  'Enak banget, save dulu!',
  null
  from public.recipes r
 where r.title = 'Soto Asem Khas Betawi'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
        and x.content = 'Enak banget, save dulu!'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'fajar.nugroho@test.mail'),
  r.id,
  'Baru coba, hasilnya mantap.',
  'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&q=80&w=900'
  from public.recipes r
 where r.title = 'Gudeg Khas Yogyakarta'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
        and x.content = 'Baru coba, hasilnya mantap.'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'nadia.zahra@test.mail'),
  r.id,
  'Boleh dong resepnya?',
  'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&q=80&w=900'
  from public.recipes r
 where r.title = 'Mie Goreng Jawa Klasik'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
        and x.content = 'Boleh dong resepnya?'
   );

insert into public.comments (user_id, recipe_id, content, cooksnap_image_url)
select
  (select id from public.profiles where email = 'nadia.zahra@test.mail'),
  r.id,
  'Masak buat keluarga, semuanya suka.',
  null
  from public.recipes r
 where r.title = 'Lawar Sayur Bali'
   and not exists (
     select 1 from public.comments x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
        and x.content = 'Masak buat keluarga, semuanya suka.'
   );

-- ------------------------------------------------------------
-- 5. The bookmarks
--    Two recipes per account, kept for later.
-- ------------------------------------------------------------
insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'budi.santoso@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Rawon Surabaya Bersejarah'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'budi.santoso@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Sate Klathak Mercon Pedas'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'budi.santoso@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'siti.aminah@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Lawar Sayur Bali'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'siti.aminah@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Mie Rebus Medan'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'siti.aminah@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'agus.prasetyo@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Lumpia Semarang Goreng'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'agus.prasetyo@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Sambal Ijo Teri'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'agus.prasetyo@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'dewi.lestari@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Coto Makassar Babi'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'dewi.lestari@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Soto Asem Khas Betawi'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'dewi.lestari@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'rina.kartika@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Nasi Goreng Kaki Tiga Ala Budi'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'rina.kartika@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Mendoan Goreng Crispy'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rina.kartika@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'andi.wijaya@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Rawon Surabaya Bersejarah'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'andi.wijaya@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Sate Klathak Mercon Pedas'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'andi.wijaya@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'maya.anggraini@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Lawar Sayur Bali'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'maya.anggraini@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Mie Rebus Medan'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'maya.anggraini@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'rizky.firmansyah@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Lumpia Semarang Goreng'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'rizky.firmansyah@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Pallumara Ikan Khas Makassar'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'rizky.firmansyah@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'fajar.nugroho@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Nasi Goreng Khas Depok'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'fajar.nugroho@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Mie Goreng Jawa Klasik'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'fajar.nugroho@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'nadia.zahra@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Nasi Cikur Sunda Praktis'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   );

insert into public.bookmarks (user_id, recipe_id)
select
  (select id from public.profiles where email = 'nadia.zahra@test.mail'),
  r.id
  from public.recipes r
 where r.title = 'Sate Ayam Madu Khas Agus'
   and not exists (
     select 1 from public.bookmarks x
      where x.recipe_id = r.id
        and x.user_id = (select id from public.profiles where email = 'nadia.zahra@test.mail')
   );

-- ------------------------------------------------------------
-- 6. The counters
--    The triggers keep them in step while the rows are
--    inserted. This statement repairs the rows that were
--    already there before the trigger existed.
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
-- 7. Confirm
--    Twenty recipes from the ten accounts, and the reactions
--    that go with them.
-- ------------------------------------------------------------
select
  (select count(*) from public.recipes r
     join public.profiles p on p.id = r.user_id
    where p.email like '%@test.mail')                    as recipes,
  (select count(*) from public.likes l
     join public.profiles p on p.id = l.user_id
    where p.email like '%@test.mail')                    as likes,
  (select count(*) from public.comments c
     join public.profiles p on p.id = c.user_id
    where p.email like '%@test.mail')                    as comments,
  (select count(*) from public.comments c
    where c.cooksnap_image_url is not null)             as cooksnap_comments,
  (select count(*) from public.bookmarks b
     join public.profiles p on p.id = b.user_id
    where p.email like '%@test.mail')                    as bookmarks,
  (select count(*) from public.notifications n
     join public.profiles p on p.id = n.user_id
    where p.email like '%@test.mail')                    as notifications;
