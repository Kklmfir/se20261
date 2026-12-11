-- ============================================================
--  Let Me Cook — make the deleted-account blacklist airtight
--  ------------------------------------------------------------
--  The problem
--    public.delete_my_account() writes a tombstone into
--    public.deleted_accounts before it removes the account, and the
--    sign-up form refuses a burned address. That covers the one way
--    the application deletes an account.
--
--    But an account can also disappear from the Supabase dashboard,
--    from the SQL editor, or from any other tool. Those deletions
--    left no trace at all, so the same address could be registered
--    again and the new account was never blacklisted.
--
--  The fix
--    Two triggers on auth.users, which is the one table every
--    deletion has to pass through:
--
--      after  delete  -> write the tombstone
--      before insert  -> refuse a burned address
--
--    The second one matters most: it blocks the address at the
--    source, so even a direct call to the Supabase Auth API cannot
--    bring a deleted account back.
--
--  Applying this file twice is safe: every object is replaced or
--  dropped before it is created.
-- ============================================================


-- ------------------------------------------------------------
-- 1. Remember every deleted account
-- ------------------------------------------------------------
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


-- ------------------------------------------------------------
-- 2. Refuse a burned address, wherever it is created
-- ------------------------------------------------------------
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
-- 3. Backfill the accounts that were deleted before the trigger
-- ------------------------------------------------------------
-- These were removed from the Supabase dashboard, so no tombstone was
-- written and the address could be registered again.
--
-- Fill in one line per address that was deleted that way, then run this
-- file. Keep the real addresses out of the repository: put them here
-- only when you are ready to run it, or run the insert by hand in the
-- SQL editor.
--
--   insert into public.deleted_accounts (email, reason)
--   values ('<the address>', 'deleted before the tombstone trigger existed')
--   on conflict (email) do nothing;


-- ------------------------------------------------------------
-- 4. Confirm
-- ------------------------------------------------------------
-- The triggers must both be listed here.
select t.tgname as trigger, t.tgenabled as enabled
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'auth'
   and c.relname = 'users'
   and not t.tgisinternal
 order by 1;

-- The tombstones are hidden from the client by row-level security, so
-- this query only shows them to the administrator running it.
select email, deleted_at, reason
  from public.deleted_accounts
 order by deleted_at desc;
