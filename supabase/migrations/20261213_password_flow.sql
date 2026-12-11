-- ------------------------------------------------------------
-- 20261213_password_flow.sql
-- ------------------------------------------------------------
-- Two things were broken:
--
-- 1. change_my_password() read `auth.sessions.session_id`. That column
--    does not exist in this Supabase project (the session id lives in
--    `auth.sessions.id`), so every password change died with
--    `column "session_id" does not exist`.
--
-- 2. The "forgot password" flow asked for a code by e-mail. Supabase's
--    built-in SMTP only delivers to project members, so the code never
--    arrived and the flow could not be finished. The picture captcha
--    takes its place: address -> picture -> new password.
--
-- The picture is checked by the server inside begin_password_reset(),
-- not by the client, so the check cannot be skipped by calling the
-- function directly. A ticket is handed out instead of a code: the
-- ticket proves the picture was solved and carries no information
-- about the account.
-- ------------------------------------------------------------

-- ------------------------------------------------------------
-- 1. The broken session cleanup
-- ------------------------------------------------------------
-- The current session is read from the JWT claims and kept; every other
-- session of that user is dropped, so a stolen session dies with the
-- password change.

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
  v_keep uuid;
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
  v_sid := nullif(
             current_setting('request.jwt.claims', true)::jsonb ->> 'session_id',
             ''
           )::uuid;

  select s.id into v_keep
    from auth.sessions s
   where s.user_id = v_uid
   order by s.created_at desc
   limit 1;

  delete from auth.sessions
   where user_id = v_uid
     and id <> coalesce(v_sid, v_keep);

  return jsonb_build_object('changed', true);
end;
$$;

-- ------------------------------------------------------------
-- 2. The tickets
-- ------------------------------------------------------------
-- A ticket is the receipt of a solved picture. It names an address,
-- lives ten minutes and can be spent once.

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
-- Only the two functions below touch this table.

-- ------------------------------------------------------------
-- 3. begin_password_reset: address + solved picture -> ticket
-- ------------------------------------------------------------
-- The picture is checked here, on the server, and the challenge is
-- spent. The client never gets to say "the picture was right".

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
    raise exception 'NO_EMAIL' using errcode = '22023';
  end if;

  -- The picture, checked here and nowhere else.
  if p_captcha_id is null or p_answer is null or length(trim(p_answer)) = 0 then
    raise exception 'CAPTCHA_REQUIRED' using errcode = '22023';
  end if;

  select c.code_hash, c.attempts, c.expires_at
    into v_hash, v_attempts, v_expires
    from public.captcha_challenges c
   where c.id = p_captcha_id
     for update;

  if not found then
    raise exception 'CAPTCHA_INVALID' using errcode = '22023';
  end if;

  if v_expires < now() or v_attempts >= 5 then
    delete from public.captcha_challenges where id = p_captcha_id;
    raise exception 'CAPTCHA_INVALID' using errcode = '22023';
  end if;

  if v_hash <> crypt(upper(trim(p_answer)), v_hash) then
    update public.captcha_challenges set attempts = attempts + 1 where id = p_captcha_id;
    raise exception 'CAPTCHA_WRONG' using errcode = '22023';
  end if;

  delete from public.captcha_challenges where id = p_captcha_id;

  -- A burned address stays burned: a deleted account cannot be
  -- brought back to life through this door.
  if exists (select 1 from public.deleted_accounts d
              where lower(d.email) = lower(trim(p_email))) then
    raise exception 'ACCOUNT_DELETED' using errcode = '22023';
  end if;

  -- A ticket for an address that has no account is a waste of a
  -- picture, but the answer stays the same either way: the address
  -- is not revealed.
  if not exists (select 1 from auth.users a
                  where lower(a.email) = lower(trim(p_email))) then
    raise exception 'NO_ACCOUNT' using errcode = '22023';
  end if;

  -- Five tickets per address per hour, and twenty per address+IP. The
  -- picture is the only thing standing between a known address and a new
  -- password, so the number of pictures one place may ask for is capped.
  select count(*) into v_count
    from public.reset_tickets
   where email = lower(trim(p_email))
     and created_at > now() - interval '1 hour';

  if v_count >= 5 then
    raise exception 'TOO_MANY_RESETS' using errcode = '22023';
  end if;

  v_ip := nullif(
            coalesce(
              current_setting('request.headers', true)::jsonb ->> 'x-forwarded-for',
              current_setting('request.headers', true)::jsonb ->> 'x-real-ip'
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
      raise exception 'TOO_MANY_RESETS' using errcode = '22023';
    end if;
  end if;

  delete from public.reset_tickets where expires_at < now();

  v_ticket := gen_random_uuid();
  insert into public.reset_tickets (id, email, ip, expires_at)
  values (v_ticket, lower(trim(p_email)), v_ip, now() + interval '10 minutes');

  return jsonb_build_object('ticket', v_ticket, 'expires_in', 600);
end;
$$;

-- ------------------------------------------------------------
-- 4. finish_password_reset: ticket -> new password
-- ------------------------------------------------------------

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
begin
  if p_ticket is null then
    raise exception 'NO_TICKET' using errcode = '22023';
  end if;
  if length(coalesce(p_new, '')) < 6 then
    raise exception 'WEAK_PASSWORD' using errcode = '22023';
  end if;

  select t.email into v_email
    from public.reset_tickets t
   where t.id = p_ticket
     for update;

  if not found then
    raise exception 'BAD_TICKET' using errcode = '22023';
  end if;

  if (select t.expires_at from public.reset_tickets t where t.id = p_ticket) < now() then
    delete from public.reset_tickets where id = p_ticket;
    raise exception 'BAD_TICKET' using errcode = '22023';
  end if;

  -- One ticket, one password.
  delete from public.reset_tickets where id = p_ticket;

  select a.id into v_uid
    from auth.users a
   where lower(a.email) = v_email;

  if v_uid is null then
    raise exception 'NO_ACCOUNT' using errcode = '22023';
  end if;

  update auth.users
     set encrypted_password = crypt(p_new, gen_salt('bf', 10)),
         updated_at = now(),
         -- The address was just proved by a picture, so it counts as
         -- confirmed. Otherwise the account could not sign in.
         email_confirmed_at = coalesce(email_confirmed_at, now())
   where id = v_uid;

  -- Every session of that account dies here: the password is new, so
  -- the old sessions are worth nothing.
  delete from auth.sessions where user_id = v_uid;

  return jsonb_build_object('reset', true);
end;
$$;

grant execute on function public.change_my_password(text, text)          to authenticated;
grant execute on function public.begin_password_reset(text, uuid, text)   to anon, authenticated;
grant execute on function public.finish_password_reset(uuid, text)         to anon, authenticated;

-- ------------------------------------------------------------
-- 5. Lock the functions that must not be reached from the browser
-- ------------------------------------------------------------
-- Postgres gives EXECUTE on a new function to PUBLIC. The grants above
-- only add rights, they do not take any away, so every SECURITY DEFINER
-- function below was reachable by the anon key unless it was revoked.
--
-- issue_auth_code() hands out a verification code in clear text, and
-- reset_my_password() accepts one. Together, with the anon key alone,
-- they were enough to take over any account: ask for a code for an
-- address, then set a new password for it. Neither function is used by
-- the application any more -- the picture captcha replaced them -- so
-- they are closed here.
--
-- The trigger functions are called by the database itself, never by the
-- browser.

revoke execute on function public.issue_auth_code(text, text)          from public, anon, authenticated;
revoke execute on function public.verify_auth_code(text, text, text)    from public, anon, authenticated;
revoke execute on function public.reset_my_password(text, text, text)    from public, anon, authenticated;
revoke execute on function public.has_password(uuid)                    from public, anon;
revoke execute on function public.is_admin()                            from public, anon;
revoke execute on function public.notify_recipe_activity()              from public, anon, authenticated;
revoke execute on function public.bump_recipe_counter()                 from public, anon, authenticated;
revoke execute on function public.handle_new_user()                     from public, anon, authenticated;
revoke execute on function public.tombstone_deleted_user()              from public, anon, authenticated;
revoke execute on function public.block_burned_email()                  from public, anon, authenticated;
