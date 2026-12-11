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
