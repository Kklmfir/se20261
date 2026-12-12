-- ============================================================
--  Let Me Cook — dummy sample accounts (10 users)
--  SE20261 · President University
-- ------------------------------------------------------------
--  Run this ONCE in the Supabase SQL Editor
--  (Dashboard → SQL Editor → New query → paste → Run).
--
--  What this file does
--  -------------------
--  It creates ten sample accounts with a full "Tentang Saya"
--  profile, so the live database has realistic content to test
--  against: the feed shows ten different authors, the profile
--  page shows a filled biodata, and the search and the filters
--  have something to match.
--
--  How the accounts are created
--  ----------------------------
--  A row in auth.users is not enough to sign in: GoTrue also
--  needs a row in auth.identities for the email provider. Both
--  are written here, and the password is hashed with crypt() so
--  the accounts are usable straight away.
--
--  The trigger handle_new_user() creates the matching row in
--  public.profiles. This script then fills that row in: the bio,
--  the country, the province, the city, the district, the postal
--  code, and the outbound links.
--
--  The script is idempotent. Running it twice does not create
--  duplicates and does not break the existing accounts: an
--  address that is already registered keeps its account and only
--  has its profile refreshed. The password of an existing account
--  is left alone, so an account that was created through the
--  signup form keeps the hash GoTrue wrote for it.
--
--  The passwords follow the pattern <first name>.<last name>-<n>
--  so they are easy to type while testing.
--
--  These accounts are for testing only. Delete them before the
--  project is handed in.
-- ============================================================


--  Supabase keeps pgcrypto in the `extensions` schema, so crypt() and
--  gen_salt() are only reachable when that schema is on the search
--  path. Without this line the password hash cannot be written.
set search_path = public, extensions;


-- ------------------------------------------------------------
-- 1. The accounts
--    username | email | password | bio | country | province |
--    city | district | postal code | links
--
--    The links are stored as [{"name": ..., "url": ...}], the
--    shape the profile page reads. Half of the accounts have no
--    links at all, so both cases are covered.
-- ------------------------------------------------------------
do $$
declare
  r record;
  v_uid uuid;
begin
  for r in
    select * from (values
      ('Budi Santoso',
       'budi.santoso@test.mail',
       'budi.santoso-1',
       'Amateur cook from Mampang Prapatan. Nasi goreng is my battlefield, and rendang is my weekend project.',
       'Indonesia',
       'DKI Jakarta',
       'Kota Jakarta Selatan',
       'Mampang Prapatan',
       '12710',
       null::jsonb),
      ('Siti Aminah',
       'siti.aminah@test.mail',
       'siti.aminah-2',
       'Ranca Bali resident. I cook Sundanese food on weekends and post the results with photos.',
       'Indonesia',
       'Jawa Barat',
       'Kota Bandung',
       'Ranca Bali',
       '40973',
       '[{"name": "Instagram", "url": "https://instagram.com/siti.aminah.01"}]'::jsonb),
      ('Agus Prasetyo',
       'agus.prasetyo@test.mail',
       'agus.prasetyo-3',
       'Working in Gubeng, cooking at night. Rawon and sate are my daily menu.',
       'Indonesia',
       'Jawa Timur',
       'Kota Surabaya',
       'Gubeng',
       '60281',
       '[{"name": "YouTube", "url": "https://youtube.com/@agus.prasetyo"}]'::jsonb),
      ('Dewi Lestari',
       'dewi.lestari@test.mail',
       'dewi.lestari-4',
       'Gondokusuman student. Gudeg and sate klathak from the warung around the corner.',
       'Indonesia',
       'DI Yogyakarta',
       'Kota Yogyakarta',
       'Gondokusuman',
       '55221',
       null::jsonb),
      ('Rina Kartika',
       'rina.kartika@test.mail',
       'rina.kartika-5',
       'Balinese home cook. Lawar, sate lilit, and lots of fresh herbs from the market.',
       'Indonesia',
       'Bali',
       'Kota Denpasar',
       'Denpasar Utara',
       '80111',
       '[{"name": "Instagram", "url": "https://instagram.com/rina.kartika.cooking"}, {"name": "Website", "url": "https://rina-kartika.example.com"}]'::jsonb),
      ('Andi Wijaya',
       'andi.wijaya@test.mail',
       'andi.wijaya-6',
       'From Medan Amplas. Soto medan and mie rebus are my comfort food after a long shift.',
       'Indonesia',
       'Sumatera Utara',
       'Kota Medan',
       'Medan Amplas',
       '20147',
       null::jsonb),
      ('Maya Anggraini',
       'maya.anggraini@test.mail',
       'maya.anggraini-7',
       'Bawen home cook. I make a lot of tempeh dishes and share them with my neighbours.',
       'Indonesia',
       'Jawa Tengah',
       'Kota Semarang',
       'Bawen',
       '50661',
       '[{"name": "Instagram", "url": "https://instagram.com/maya.anggraini"}]'::jsonb),
      ('Rizky Firmansyah',
       'rizky.firmansyah@test.mail',
       'rizky.firmansyah-8',
       'Padang Selatan, obviously. Sambal ijo is the first thing I make every week.',
       'Indonesia',
       'Sumatera Barat',
       'Kota Padang',
       'Padang Selatan',
       '25211',
       null::jsonb),
      ('Fajar Nugroho',
       'fajar.nugroho@test.mail',
       'fajar.nugroho-9',
       'Manggala cook. I like seafood soups and everything that uses coconut milk.',
       'Indonesia',
       'Sulawesi Selatan',
       'Kota Makassar',
       'Manggala',
       '90233',
       null::jsonb),
      ('Nadia Zahra',
       'nadia.zahra@test.mail',
       'nadia.zahra-10',
       'Sukmajaya student, cook in a small kitchen. Nasi goreng and mie goreng are my comfort food.',
       'Indonesia',
       'Jawa Barat',
       'Kota Depok',
       'Sukmajaya',
       '16411',
       '[{"name": "Website", "url": "https://nadia-zahra.example.com"}, {"name": "Instagram", "url": "https://instagram.com/nadia.zahra"}]'::jsonb)
    ) as t(username, email, password, bio, country, province, city, district, postal_code, links)
  loop
    -- the account itself, unless the address is already registered
    select id into v_uid
      from auth.users
     where lower(email) = lower(r.email);

    if v_uid is null then
      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at
      )
      values (
        '00000000-0000-0000-0000-000000000000',
        gen_random_uuid(),
        'authenticated',
        'authenticated',
        r.email,
        crypt(r.password, gen_salt('bf', 10)),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object('username', r.username),
        now(),
        now()
      )
      returning id into v_uid;

      -- the identity GoTrue needs to sign the account in
      insert into auth.identities (
        id, provider_id, user_id, identity_data, provider,
        last_sign_in_at, created_at, updated_at
      )
      values (
        gen_random_uuid(),
        v_uid::text,
        v_uid,
        jsonb_build_object(
          'sub', v_uid::text,
          'email', r.email,
          'email_verified', true,
          'phone_verified', false
        ),
        'email',
        now(),
        now(),
        now()
      );
    end if;

    -- the profile row the trigger wrote, filled in with the biodata
    insert into public.profiles (
      id, username, email, role, bio, country, province, city,
      district, postal_code, links, email_verified, auth_provider
    )
    values (
      v_uid, r.username, r.email, 'user', r.bio, r.country, r.province,
      r.city, r.district, r.postal_code, r.links, true, 'email'
    )
    on conflict (id) do update
       set username         = excluded.username,
           email            = excluded.email,
           bio              = excluded.bio,
           country          = excluded.country,
           province         = excluded.province,
           city             = excluded.city,
           district         = excluded.district,
           postal_code      = excluded.postal_code,
           links            = excluded.links,
           email_verified   = excluded.email_verified,
           auth_provider    = excluded.auth_provider,
           updated_at       = now();
  end loop;
end $$;


-- ------------------------------------------------------------
-- 2. Confirm
--    Ten rows, each with a complete location.
-- ------------------------------------------------------------
select username,
       email,
       country,
       province,
       city,
       district,
       postal_code,
       case when links is null then 0 else jsonb_array_length(links) end as links
  from public.profiles
 where email like '%@test.mail'
 order by username;
