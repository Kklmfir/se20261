-- ============================================================
--  Let Me Cook — image captcha
--  ------------------------------------------------------------
--  Why this exists
--    The old sign-in / sign-up flow asked for a code that was supposed
--    to arrive by e-mail. Supabase's built-in SMTP only delivers to
--    project team members, so for every other user the code never
--    arrived and registration was impossible.
--
--    A captcha image replaces the code step. The picture is drawn by
--    the database, so the answer is never handed to the browser:
--      * the code lives in public.captcha_challenges as a bcrypt hash
--      * the SVG is built from a 5x7 bitmap font, so it contains only
--        <rect> elements — there is no text node to scrape
--      * a challenge lives 5 minutes, allows 5 tries, is single-use
--
--  Applying this file twice is safe: every object is created with
--  "if not exists" or replaced with "or replace".
-- ============================================================


-- ------------------------------------------------------------
-- 1. The bitmap font
-- ------------------------------------------------------------
-- Each glyph is 7 rows of 5 cells, separated by "|". "#" is a lit
-- cell. The alphabet avoids the characters people confuse with
-- each other: no 0/O, no 1/I, and no lowercase.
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
-- 2. The challenges
-- ------------------------------------------------------------
-- One row per drawn picture. The code itself is never stored, only
-- its bcrypt hash, so a database leak does not hand out the answers.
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
-- 3. Draw a new challenge
-- ------------------------------------------------------------
-- Returns { id, svg }. The id is the handle the client passes back to
-- captcha_verify(). The svg holds <rect> elements only, so the answer
-- cannot be read out of the markup.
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
-- 5. Permissions
-- ------------------------------------------------------------
grant execute on function public.captcha_new()             to anon, authenticated;
grant execute on function public.captcha_verify(uuid, text) to anon, authenticated;
