-- Admin access requests.
-- Run this once in the Supabase SQL Editor (after profiles.sql and tournaments.sql).
--
-- * People who request the Admin role on "Create account" are stored as a pending admin request.
--   They cannot use the app until the auction owner approves them.
-- * Only the auction owner (nidhinauction@gmail.com) can list, approve or decline admin requests.
--   This is checked here in the database, so it cannot be bypassed from the browser.
-- * Each request is also queued in admin_request_notifications for the owner.

-- 1. Remember which role each person asked for.
alter table public.profiles
  add column if not exists requested_role text not null default 'captain';
alter table public.profiles drop constraint if exists profiles_requested_role_check;
alter table public.profiles
  add constraint profiles_requested_role_check check (requested_role in ('captain', 'admin'));

-- 2. Queue of admin-request notifications for the owner.
create table if not exists public.admin_request_notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  recipient_email text not null default 'nidhinauction@gmail.com',
  subject text not null,
  body text not null,
  sent_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);
alter table public.admin_request_notifications enable row level security;

-- 3. Who is the auction owner? (a verified sign-in with the owner email)
create or replace function public.is_auction_owner()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from auth.users u
    where u.id = auth.uid()
      and lower(u.email) = 'nidhinauction@gmail.com'
      and u.email_confirmed_at is not null
  );
$$;

drop policy if exists "Owner can view admin request notifications" on public.admin_request_notifications;
create policy "Owner can view admin request notifications"
  on public.admin_request_notifications for select
  to authenticated
  using (public.is_auction_owner());

-- 4. New accounts: captains keep their team; admin requests have no team and wait for approval.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  requested text := case when new.raw_user_meta_data ->> 'requestedRole' = 'admin' then 'admin' else 'captain' end;
  display_name text := coalesce(new.raw_user_meta_data ->> 'name', '');
begin
  insert into public.profiles (id, name, role, team, approval_status, requested_role)
  values (
    new.id,
    display_name,
    'captain',
    case when requested = 'admin' then null else new.raw_user_meta_data ->> 'team' end,
    'pending',
    requested
  )
  on conflict (id) do nothing;

  if requested = 'admin' then
    insert into public.admin_request_notifications (profile_id, subject, body)
    values (
      new.id,
      'Admin access request',
      format('%s (%s) has requested admin access to Player Auction. Sign in as the owner and open Admin Requests to approve or decline.',
             nullif(display_name, ''), new.email)
    );
  end if;
  return new;
end;
$$;

-- 5. Accounts created earlier that asked for Admin and are still pending become admin requests.
update public.profiles p
set requested_role = 'admin', team = null, updated_at = timezone('utc', now())
where p.role = 'captain'
  and p.approval_status = 'pending'
  and p.requested_role = 'captain'
  and exists (select 1 from auth.users u where u.id = p.id and u.raw_user_meta_data ->> 'requestedRole' = 'admin');

-- 6. Owner-only: list admin requests (pending first).
create or replace function public.list_admin_requests()
returns table (id uuid, name text, email text, approval_status text, requested_at timestamptz)
language plpgsql
stable
security definer set search_path = public
as $$
begin
  if not public.is_auction_owner() then
    raise exception 'Only the auction owner can review admin requests.';
  end if;
  return query
    select p.id, p.name, u.email::text, p.approval_status, p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.requested_role = 'admin' and u.id <> auth.uid()
    order by (p.approval_status = 'pending') desc, p.created_at desc;
end;
$$;

-- 7. Owner-only: approve (becomes an admin) or decline (no access).
create or replace function public.decide_admin_request(target uuid, approve boolean)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if not public.is_auction_owner() then
    raise exception 'Only the auction owner can approve admin requests.';
  end if;
  update public.profiles
  set role = case when approve then 'admin' else 'captain' end,
      approval_status = case when approve then 'approved' else 'rejected' end,
      team = null,
      updated_at = timezone('utc', now())
  where id = target and requested_role = 'admin';
  if not found then
    raise exception 'No admin request was found for this account.';
  end if;
end;
$$;

revoke all on function public.list_admin_requests() from public, anon;
revoke all on function public.decide_admin_request(uuid, boolean) from public, anon;
grant execute on function public.list_admin_requests() to authenticated;
grant execute on function public.decide_admin_request(uuid, boolean) to authenticated;
grant execute on function public.is_auction_owner() to authenticated;

-- 8. Make sure the owner account itself is an approved admin.
update public.profiles
set role = 'admin', approval_status = 'approved', team = null, updated_at = timezone('utc', now())
where id = (select id from auth.users where lower(email) = 'nidhinauction@gmail.com');
