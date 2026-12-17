-- Personas: Super Admin, Admin (organizer), Captain / Manager and Public / Guest.
-- Run this once in the Supabase SQL Editor, AFTER profiles.sql, tournaments.sql,
-- auction-state.sql and admin-requests.sql. It is safe to run again.
--
-- Super Admin  nidhinauction@gmail.com: approves/declines/suspends admins (with a reason),
--              asks applicants for more information, suspends tournaments, sees everything.
-- Admin        signs up with phone, organization and sports; once approved, creates and manages
--              ONLY their own tournaments: teams, captains, players and the live auction.
-- Captain /    joins a tournament (request approved by that tournament's admin, or added by the
-- Manager      admin by email) and gets read-only access to that tournament only.
-- Public       anyone with a tournament's public link can watch its live board, if the admin
--              switched the public view on. Player emails are never exposed.

---------------------------------------------------------------------------
-- 1. Admin applications: details, statuses and review notes
---------------------------------------------------------------------------
alter table public.profiles add column if not exists phone text not null default '';
alter table public.profiles add column if not exists organization text not null default '';
alter table public.profiles add column if not exists sports text not null default '';
alter table public.profiles add column if not exists id_reference text not null default '';
alter table public.profiles add column if not exists review_note text not null default '';
alter table public.profiles add column if not exists reviewed_at timestamptz;

alter table public.profiles drop constraint if exists profiles_approval_status_check;
alter table public.profiles add constraint profiles_approval_status_check
  check (approval_status in ('pending', 'approved', 'rejected', 'suspended', 'info_requested'));
-- Captains' teams now live on their tournament membership, so the account-level team is free text.
alter table public.profiles drop constraint if exists profiles_team_check;

---------------------------------------------------------------------------
-- 2. Role helpers (used by every rule below)
---------------------------------------------------------------------------
create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_auction_owner();
$$;

create or replace function public.is_approved_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'admin' and p.approval_status = 'approved');
$$;

-- The signed-in user's verified email (lower case), or '' if not verified.
create or replace function public.my_verified_email()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select lower(u.email) from auth.users u
                   where u.id = auth.uid() and u.email_confirmed_at is not null), '');
$$;

---------------------------------------------------------------------------
-- 3. Tournaments: owner, suspension and public view
---------------------------------------------------------------------------
alter table public.tournaments add column if not exists suspended boolean not null default false;
alter table public.tournaments add column if not exists public_view boolean not null default false;
alter table public.tournaments add column if not exists public_token uuid not null default gen_random_uuid();
-- The sport the tournament is for (entered when an admin registers it).
alter table public.tournaments add column if not exists sport text not null default 'Cricket';
-- Optional tournament photo (stored in the tournament-media bucket, see section 10).
alter table public.tournaments add column if not exists photo_url text not null default '';

-- Tournaments without an owner belong to the Super Admin.
update public.tournaments
set created_by = (select id from auth.users where lower(email) = 'nidhinauction@gmail.com')
where created_by is null;

create or replace function public.can_manage_tournament(tid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_super_admin()
      or (public.is_approved_admin() and exists (
            select 1 from public.tournaments t
            where t.id = tid and t.created_by = auth.uid() and not t.suspended));
$$;

create or replace function public.is_tournament_member(tid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.tournament_members m
    join public.tournaments t on t.id = m.tournament_id
    where m.tournament_id = tid and not t.suspended and m.approval_status = 'approved'
      and (m.user_id = auth.uid() or (public.my_verified_email() <> '' and lower(m.email) = public.my_verified_email())));
$$;

create or replace function public.can_view_tournament(tid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.can_manage_tournament(tid) or public.is_tournament_member(tid);
$$;

-- Only the Super Admin can suspend a tournament or change its owner.
create or replace function public.guard_tournament_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (new.suspended is distinct from old.suspended or new.created_by is distinct from old.created_by)
     and auth.role() in ('authenticated', 'anon') and not public.is_super_admin() then
    raise exception 'Only the platform owner can suspend tournaments or change their owner.';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_tournament_update on public.tournaments;
create trigger guard_tournament_update before update on public.tournaments
for each row execute procedure public.guard_tournament_update();

---------------------------------------------------------------------------
-- 4. Teams per tournament
---------------------------------------------------------------------------
create table if not exists public.tournament_teams (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 60),
  sort_order int not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  unique (tournament_id, name)
);
alter table public.tournament_teams enable row level security;
-- Optional team logo (stored in the tournament-media bucket, see section 10).
alter table public.tournament_teams add column if not exists logo_url text not null default '';

-- Existing tournaments keep the four original teams.
insert into public.tournament_teams (tournament_id, name, sort_order)
select t.id, d.name, d.ord
from public.tournaments t
cross join (values ('Watford Bulls', 1), ('Watford Lions', 2), ('Watford Tigers', 3), ('Watford Tuskers', 4)) as d(name, ord)
where not exists (select 1 from public.tournament_teams x where x.tournament_id = t.id);

---------------------------------------------------------------------------
-- 5. Memberships: any team of the tournament, admin-added leaders by email
---------------------------------------------------------------------------
alter table public.tournament_members drop constraint if exists tournament_members_team_check;
alter table public.tournament_members alter column user_id drop not null;

create or replace function public.check_member_team()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.team is not null and not exists (
       select 1 from public.tournament_teams tt where tt.tournament_id = new.tournament_id and tt.name = new.team) then
    raise exception 'Team "%" is not part of this tournament.', new.team;
  end if;
  return new;
end;
$$;
drop trigger if exists check_member_team on public.tournament_members;
create trigger check_member_team before insert or update of team, tournament_id on public.tournament_members
for each row execute procedure public.check_member_team();

-- One APPROVED captain and one APPROVED manager per team (pending requests no longer block each other).
drop index if exists public.one_captain_per_team;
drop index if exists public.one_manager_per_team;
create unique index one_captain_per_team on public.tournament_members (tournament_id, team)
  where requested_role = 'captain' and team is not null and approval_status = 'approved';
create unique index one_manager_per_team on public.tournament_members (tournament_id, team)
  where requested_role = 'manager' and team is not null and approval_status = 'approved';

-- Captains approved before personas existed (account-level team) keep access to the current tournaments.
insert into public.tournament_members (tournament_id, user_id, requested_role, full_name, email, team, approval_status)
select t.id, p.id, 'captain', coalesce(nullif(p.name, ''), u.email), u.email, p.team, 'approved'
from public.profiles p
join auth.users u on u.id = p.id
cross join public.tournaments t
where p.role = 'captain' and p.approval_status = 'approved' and p.requested_role = 'captain'
  and exists (select 1 from public.tournament_teams tt where tt.tournament_id = t.id and tt.name = p.team)
on conflict do nothing;

-- The Super Admin oversees the platform and never joins a tournament as a player, captain or manager.
delete from public.tournament_players tp
using public.tournament_members m
where tp.member_id = m.id
  and (lower(coalesce(m.email, '')) = 'nidhinauction@gmail.com'
       or m.user_id in (select u.id from auth.users u where lower(u.email) = 'nidhinauction@gmail.com'));
delete from public.tournament_members m
where lower(coalesce(m.email, '')) = 'nidhinauction@gmail.com'
   or m.user_id in (select u.id from auth.users u where lower(u.email) = 'nidhinauction@gmail.com');

create or replace function public.block_owner_membership()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if lower(coalesce(new.email, '')) = 'nidhinauction@gmail.com'
     or exists (select 1 from auth.users u where u.id = new.user_id and lower(u.email) = 'nidhinauction@gmail.com') then
    raise exception 'The Super Admin can''t be added to a tournament.';
  end if;
  return new;
end;
$$;
drop trigger if exists block_owner_membership on public.tournament_members;
create trigger block_owner_membership before insert or update of email, user_id on public.tournament_members
for each row execute procedure public.block_owner_membership();

-- Registration notifications go to the tournament's own admin.
create or replace function public.queue_registration_notification()
returns trigger language plpgsql security definer set search_path = public as $$
declare tournament_name text; owner_email text;
begin
  if new.approval_status <> 'pending' then return new; end if;
  select t.name, u.email into tournament_name, owner_email
  from public.tournaments t left join auth.users u on u.id = t.created_by where t.id = new.tournament_id;
  insert into public.approval_notifications (tournament_id, member_id, recipient_email, subject, body)
  values (new.tournament_id, new.id, coalesce(owner_email, 'nidhinauction@gmail.com'),
          'Tournament registration approval required',
          format('A %s registration requires approval for %s. Name: %s, Email: %s, Team: %s.',
                 new.requested_role, tournament_name, new.full_name, new.email, coalesce(new.team, 'Not specified')));
  return new;
end;
$$;

---------------------------------------------------------------------------
-- 6. Access rules (replace every earlier rule on these tables)
---------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies
           where schemaname = 'public'
             and tablename in ('tournaments', 'tournament_members', 'tournament_players', 'tournament_teams',
                               'auction_state', 'approval_notifications')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Tournaments: signed-in users see active tournaments (to request to join); owners and the Super Admin see theirs.
create policy "View tournaments" on public.tournaments for select to authenticated
  using (not suspended or created_by = auth.uid() or public.is_super_admin());
create policy "Approved admins create their own tournaments" on public.tournaments for insert to authenticated
  with check (public.is_approved_admin() and created_by = auth.uid());
create policy "Owners manage their tournaments" on public.tournaments for update to authenticated
  using (public.can_manage_tournament(id)) with check (public.can_manage_tournament(id) or public.is_super_admin());
-- A tournament's own admin (or the Super Admin) can delete it; its teams, members, players and auction go with it.
create policy "Owners delete their tournaments" on public.tournaments for delete to authenticated
  using (public.can_manage_tournament(id));

-- Teams: names are visible to signed-in users (for join requests); only the tournament's admin changes them.
create policy "View tournament teams" on public.tournament_teams for select to authenticated using (true);
create policy "Owners manage teams" on public.tournament_teams for all to authenticated
  using (public.can_manage_tournament(tournament_id)) with check (public.can_manage_tournament(tournament_id));

-- Memberships
create policy "Members see their own memberships" on public.tournament_members for select to authenticated
  using (user_id = auth.uid() or (public.my_verified_email() <> '' and lower(email) = public.my_verified_email()));
create policy "Tournament viewers see approved members" on public.tournament_members for select to authenticated
  using (approval_status = 'approved' and public.can_view_tournament(tournament_id));
create policy "Owners see all members" on public.tournament_members for select to authenticated
  using (public.can_manage_tournament(tournament_id));
create policy "Users request to join" on public.tournament_members for insert to authenticated
  with check (user_id = auth.uid() and approval_status = 'pending');
create policy "Owners add members" on public.tournament_members for insert to authenticated
  with check (public.can_manage_tournament(tournament_id));
create policy "Owners approve members" on public.tournament_members for update to authenticated
  using (public.can_manage_tournament(tournament_id)) with check (public.can_manage_tournament(tournament_id));
create policy "Owners remove members; users withdraw pending requests" on public.tournament_members for delete to authenticated
  using (public.can_manage_tournament(tournament_id) or (user_id = auth.uid() and approval_status = 'pending'));

-- Players
create policy "Tournament viewers see players" on public.tournament_players for select to authenticated
  using (public.can_view_tournament(tournament_id));
create policy "Players register themselves" on public.tournament_players for insert to authenticated
  with check (member_id in (select id from public.tournament_members where user_id = auth.uid() and requested_role = 'player'));
create policy "Owners manage players" on public.tournament_players for all to authenticated
  using (public.can_manage_tournament(tournament_id)) with check (public.can_manage_tournament(tournament_id));

-- Live auction: members watch, only the tournament's admin (or Super Admin) runs it.
create policy "Tournament viewers watch the auction" on public.auction_state for select to authenticated
  using (public.can_view_tournament(tournament_id));
create policy "Owners run the auction" on public.auction_state for all to authenticated
  using (public.can_manage_tournament(tournament_id)) with check (public.can_manage_tournament(tournament_id));

create policy "Owners see registration notifications" on public.approval_notifications for select to authenticated
  using (public.can_manage_tournament(tournament_id));

---------------------------------------------------------------------------
-- 7. New accounts: admin applications and captain join requests at sign-up
---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  requested text := case when meta ->> 'requestedRole' = 'admin' then 'admin' else 'captain' end;
  display_name text := coalesce(meta ->> 'name', '');
  join_tournament uuid;
  join_team text := nullif(meta ->> 'team', '');
begin
  insert into public.profiles (id, name, role, team, approval_status, requested_role, phone, organization, sports, id_reference)
  values (new.id, display_name, 'captain', null, 'pending', requested,
          coalesce(meta ->> 'phone', ''), coalesce(meta ->> 'organization', ''),
          coalesce(meta ->> 'sports', ''), coalesce(meta ->> 'idReference', ''))
  on conflict (id) do nothing;

  if requested = 'admin' then
    insert into public.admin_request_notifications (profile_id, subject, body)
    values (new.id, 'Admin access request',
            format('%s (%s, %s) from %s has requested admin access for: %s. Open Super Admin in Player Auction to review.',
                   display_name, new.email, coalesce(meta ->> 'phone', ''), coalesce(meta ->> 'organization', ''), coalesce(meta ->> 'sports', '')));
  else
    begin join_tournament := nullif(meta ->> 'tournamentId', '')::uuid; exception when others then join_tournament := null; end;
    if join_tournament is not null and join_team is not null
       and exists (select 1 from public.tournaments t where t.id = join_tournament and not t.suspended)
       and exists (select 1 from public.tournament_teams tt where tt.tournament_id = join_tournament and tt.name = join_team) then
      insert into public.tournament_members (tournament_id, user_id, requested_role, full_name, email, team, approval_status)
      values (join_tournament, new.id, 'captain', display_name, new.email, join_team, 'pending')
      on conflict do nothing;
    end if;
  end if;
  return new;
end;
$$;

---------------------------------------------------------------------------
-- 8. Super Admin console functions
---------------------------------------------------------------------------
create or replace function public.platform_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'Only the platform owner can view platform statistics.'; end if;
  return jsonb_build_object(
    'users', (select count(*) from auth.users where lower(coalesce(email, '')) <> 'nidhinauction@gmail.com'),
    'admins', (select count(*) from public.profiles p join auth.users u on u.id = p.id
               where p.role = 'admin' and p.approval_status = 'approved' and lower(u.email) <> 'nidhinauction@gmail.com'),
    'pendingAdmins', (select count(*) from public.profiles where requested_role = 'admin' and approval_status in ('pending', 'info_requested')),
    'suspendedAdmins', (select count(*) from public.profiles where role = 'admin' and approval_status = 'suspended'),
    'tournaments', (select count(*) from public.tournaments),
    'activeTournaments', (select count(*) from public.tournaments where not suspended and status in ('open', 'auction')),
    'suspendedTournaments', (select count(*) from public.tournaments where suspended),
    'pendingMembers', (select count(*) from public.tournament_members where approval_status = 'pending'));
end;
$$;

create or replace function public.super_admin_accounts()
returns table (id uuid, name text, email text, phone text, organization text, sports text, id_reference text,
               role text, approval_status text, review_note text, requested_at timestamptz, reviewed_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'Only the platform owner can review admins.'; end if;
  return query
    select p.id, p.name, u.email::text, p.phone, p.organization, p.sports, p.id_reference,
           p.role, p.approval_status, p.review_note, p.created_at, p.reviewed_at
    from public.profiles p join auth.users u on u.id = p.id
    where (p.requested_role = 'admin' or p.role = 'admin') and u.id <> auth.uid()
    order by p.created_at desc;
end;
$$;

-- decision: approve | reject | info | suspend | reactivate
create or replace function public.super_admin_review(target uuid, decision text, note text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'Only the platform owner can review admins.'; end if;
  if target = auth.uid() then raise exception 'You cannot change your own account.'; end if;
  if decision in ('reject', 'info', 'suspend') and coalesce(btrim(note), '') = '' then
    raise exception 'Please give a reason.';
  end if;
  update public.profiles set
    role = case decision when 'approve' then 'admin' when 'reactivate' then 'admin' when 'reject' then 'captain' else role end,
    approval_status = case decision when 'approve' then 'approved' when 'reactivate' then 'approved'
                                    when 'reject' then 'rejected' when 'info' then 'info_requested' when 'suspend' then 'suspended' end,
    review_note = case when decision in ('approve', 'reactivate') then '' else btrim(note) end,
    reviewed_at = timezone('utc', now()), updated_at = timezone('utc', now())
  where id = target
    and (requested_role = 'admin' or role = 'admin')
    and decision in ('approve', 'reject', 'info', 'suspend', 'reactivate');
  if not found then raise exception 'No admin account or application was found for this action.'; end if;
  -- A suspended admin can't sign in (or stay signed in) until they're reactivated.
  if decision in ('suspend', 'reactivate') then
    begin
      update auth.users set banned_until = case when decision = 'suspend' then 'infinity'::timestamptz end where id = target;
    exception when others then null;  -- the app also signs suspended admins out
    end;
  end if;
end;
$$;

-- Delete an admin with every tournament they run (teams, members, players and auction go with them).
create or replace function public.super_admin_delete_admin(target uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare em text; removed int;
begin
  if not public.is_super_admin() then raise exception 'Only the platform owner can delete admins.'; end if;
  if target = auth.uid() then raise exception 'You cannot delete your own account.'; end if;
  select lower(u.email) into em from auth.users u where u.id = target;
  if em = 'nidhinauction@gmail.com' then raise exception 'The Super Admin account cannot be deleted.'; end if;
  if not exists (select 1 from public.profiles p where p.id = target and (p.role = 'admin' or p.requested_role = 'admin')) then
    raise exception 'No admin account was found.';
  end if;
  with gone as (delete from public.tournaments t where t.created_by = target returning t.id)
  select count(*) into removed from gone;
  delete from auth.users where id = target;
  return jsonb_build_object('tournaments', removed);
end;
$$;

drop function if exists public.super_admin_tournaments();
create or replace function public.super_admin_tournaments()
returns table (id uuid, name text, sport text, photo_url text, status text, suspended boolean, public_view boolean, owner_name text, owner_email text,
               teams bigint, members bigint, pending_members bigint, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'Only the platform owner can view all tournaments.'; end if;
  return query
    select t.id, t.name, t.sport, t.photo_url, t.status, t.suspended, t.public_view, p.name, u.email::text,
           (select count(*) from public.tournament_teams tt where tt.tournament_id = t.id),
           (select count(*) from public.tournament_members m where m.tournament_id = t.id and m.approval_status = 'approved'),
           (select count(*) from public.tournament_members m where m.tournament_id = t.id and m.approval_status = 'pending'),
           t.created_at
    from public.tournaments t left join auth.users u on u.id = t.created_by left join public.profiles p on p.id = t.created_by
    order by t.created_at desc;
end;
$$;

-- Everything the Super Admin oversees, grouped: organizer -> tournaments -> teams -> captains and managers.
create or replace function public.super_admin_overview()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'Only the platform owner can view the platform overview.'; end if;
  return coalesce((
    select jsonb_agg(x.o order by (x.o ->> 'isOwner')::boolean desc, lower(x.o ->> 'name'))
    from (
      select jsonb_build_object(
        'id', p.id, 'name', coalesce(nullif(p.name, ''), u.email), 'email', u.email, 'phone', p.phone,
        'organization', p.organization, 'sports', p.sports, 'role', p.role, 'status', p.approval_status,
        'reviewNote', p.review_note, 'reviewedAt', p.reviewed_at, 'createdAt', p.created_at,
        'isOwner', lower(u.email) = 'nidhinauction@gmail.com',
        'tournaments', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', t.id, 'name', t.name, 'sport', t.sport, 'photo', t.photo_url, 'status', t.status,
            'suspended', t.suspended, 'publicView', t.public_view, 'createdAt', t.created_at,
            'auctionStarted', exists (select 1 from public.auction_state a where a.tournament_id = t.id),
            'players', coalesce((select case when jsonb_typeof(a.state -> 'players') = 'array' then jsonb_array_length(a.state -> 'players') end
                                 from public.auction_state a where a.tournament_id = t.id), 0),
            'sold', coalesce((select count(*) from public.auction_state a
                              cross join lateral jsonb_array_elements(case when jsonb_typeof(a.state -> 'players') = 'array' then a.state -> 'players' else '[]'::jsonb end) e
                              where a.tournament_id = t.id and coalesce(e ->> 'team', '') <> ''), 0),
            'pending', (select count(*) from public.tournament_members m where m.tournament_id = t.id and m.approval_status = 'pending'),
            'teams', coalesce((
              select jsonb_agg(jsonb_build_object(
                'name', tt.name, 'logo', tt.logo_url,
                'members', coalesce((
                  select jsonb_agg(jsonb_build_object('name', m.full_name, 'email', m.email, 'role', m.requested_role, 'status', m.approval_status)
                                   order by m.requested_role, m.created_at)
                  from public.tournament_members m
                  where m.tournament_id = t.id and m.team = tt.name and m.requested_role in ('captain', 'manager')
                    and m.approval_status in ('approved', 'pending')), '[]'::jsonb))
                order by tt.sort_order, tt.created_at)
              from public.tournament_teams tt where tt.tournament_id = t.id), '[]'::jsonb))
            order by t.created_at desc)
          from public.tournaments t where t.created_by = p.id), '[]'::jsonb)
      ) as o
      from public.profiles p join auth.users u on u.id = p.id
      where (p.role = 'admin' or exists (select 1 from public.tournaments t where t.created_by = p.id))
        and (lower(u.email) <> 'nidhinauction@gmail.com' or exists (select 1 from public.tournaments t where t.created_by = p.id))
    ) x
  ), '[]'::jsonb);
end;
$$;

-- Every person on the platform for the Super Admin: accounts, plus people an admin added by email who
-- haven't signed up yet. Each comes with their tournament memberships and the admin who runs each one.
create or replace function public.super_admin_people()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'Only the platform owner can view platform users.'; end if;
  return coalesce((
    with mem as (
      select m.user_id, lower(coalesce(m.email, '')) as em, m.full_name, m.created_at,
             jsonb_build_object('id', m.id, 'tournamentId', t.id, 'tournament', t.name, 'adminId', t.created_by,
                                'adminName', coalesce(nullif(ap.name, ''), au.email), 'team', m.team,
                                'role', m.requested_role, 'status', m.approval_status, 'createdAt', m.created_at) as j
      from public.tournament_members m
      join public.tournaments t on t.id = m.tournament_id
      left join public.profiles ap on ap.id = t.created_by
      left join auth.users au on au.id = t.created_by
    ), accts as (
      select u.id, u.email::text as email, lower(u.email) as em, p.name, p.role, p.requested_role,
             p.approval_status, u.created_at, u.last_sign_in_at
      from auth.users u left join public.profiles p on p.id = u.id
    ), people as (
      select jsonb_build_object(
        'id', a.id, 'email', a.email, 'hasAccount', true, 'isOwner', a.em = 'nidhinauction@gmail.com',
        'name', coalesce(nullif(a.name, ''), (select nullif(x.full_name, '') from mem x where x.user_id = a.id or x.em = a.em limit 1), a.email),
        'accountRole', a.role, 'requestedRole', a.requested_role, 'status', a.approval_status,
        'createdAt', a.created_at, 'lastSignIn', a.last_sign_in_at,
        'memberships', coalesce((select jsonb_agg(x.j order by x.created_at) from mem x where x.user_id = a.id or (a.em <> '' and x.em = a.em)), '[]'::jsonb)) as o
      from accts a
      where a.em <> 'nidhinauction@gmail.com'
      union all
      select jsonb_build_object(
        'id', null, 'email', x.em, 'hasAccount', false, 'isOwner', false,
        'name', coalesce(max(nullif(x.full_name, '')), x.em), 'accountRole', null, 'requestedRole', null, 'status', null,
        'createdAt', min(x.created_at), 'lastSignIn', null,
        'memberships', jsonb_agg(x.j order by x.created_at))
      from mem x
      where x.user_id is null and x.em <> '' and x.em <> 'nidhinauction@gmail.com' and not exists (select 1 from accts a where a.em = x.em)
      group by x.em
    )
    select jsonb_agg(o order by lower(o ->> 'name')) from people
  ), '[]'::jsonb);
end;
$$;

create or replace function public.super_admin_set_tournament_suspended(tid uuid, suspend boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'Only the platform owner can suspend tournaments.'; end if;
  update public.tournaments set suspended = suspend where id = tid;
  if not found then raise exception 'Tournament not found.'; end if;
end;
$$;

-- An applicant asked for more information updates their details and resubmits.
create or replace function public.update_my_admin_application(p_phone text, p_organization text, p_sports text, p_id_reference text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(btrim(p_phone), '') = '' or coalesce(btrim(p_organization), '') = '' or coalesce(btrim(p_sports), '') = '' then
    raise exception 'Phone, organization and sports are required.';
  end if;
  update public.profiles
  set phone = btrim(p_phone), organization = btrim(p_organization), sports = btrim(p_sports),
      id_reference = coalesce(btrim(p_id_reference), ''), approval_status = 'pending', updated_at = timezone('utc', now())
  where id = auth.uid() and requested_role = 'admin' and approval_status in ('pending', 'info_requested');
  if not found then raise exception 'There is no open admin application to update.'; end if;
  insert into public.admin_request_notifications (profile_id, subject, body)
  values (auth.uid(), 'Admin application updated', 'An applicant has updated their admin application with the information you requested.');
end;
$$;

---------------------------------------------------------------------------
-- 9. Public (no sign-in) functions
---------------------------------------------------------------------------
-- Open tournaments and their teams, for choosing a team on "Create account".
create or replace function public.public_tournament_options()
returns table (id uuid, name text, teams text[])
language sql stable security definer set search_path = public as $$
  select t.id, t.name,
         coalesce((select array_agg(tt.name order by tt.sort_order, tt.created_at) from public.tournament_teams tt where tt.tournament_id = t.id), '{}')
  from public.tournaments t
  where not t.suspended and t.status in ('open', 'auction')
  order by t.created_at;
$$;

-- The live board for a public link. Player emails and phone numbers are removed.
create or replace function public.public_auction_board(p_token uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t record; st jsonb;
begin
  select * into t from public.tournaments where public_token = p_token and public_view and not suspended;
  if not found then return null; end if;
  select a.state into st from public.auction_state a where a.tournament_id = t.id;
  if st is not null and jsonb_typeof(st -> 'players') = 'array' then
    st := jsonb_set(st, '{players}',
            coalesce((select jsonb_agg(p - 'email' - 'phone' - 'contact') from jsonb_array_elements(st -> 'players') p), '[]'::jsonb));
    st := st - 'history' - 'undoStack';
    -- A spun player stays secret until the admin reveals them: show only their number.
    if coalesce(st ->> 'hiddenPlayer', '') <> '' and st ->> 'hiddenPlayer' = st ->> 'current' then
      st := st || jsonb_build_object('current', null, 'hiddenNumber',
            (select coalesce(case when (e.p ->> 'slNo') ~ '^[0-9]+$' and (e.p ->> 'slNo')::int > 0 then (e.p ->> 'slNo')::int end, e.n::int) from jsonb_array_elements(st -> 'players') with ordinality e(p, n) where e.p ->> 'id' = st ->> 'hiddenPlayer' limit 1));
    end if;
    st := st - 'hiddenPlayer';
  end if;
  return jsonb_build_object('tournament', t.name, 'photo', t.photo_url, 'sport', t.sport, 'state', st);
end;
$$;

revoke all on function public.platform_stats() from public, anon;
revoke all on function public.super_admin_accounts() from public, anon;
revoke all on function public.super_admin_review(uuid, text, text) from public, anon;
revoke all on function public.super_admin_tournaments() from public, anon;
revoke all on function public.super_admin_overview() from public, anon;
revoke all on function public.super_admin_people() from public, anon;
revoke all on function public.super_admin_delete_admin(uuid) from public, anon;
revoke all on function public.super_admin_set_tournament_suspended(uuid, boolean) from public, anon;
revoke all on function public.update_my_admin_application(text, text, text, text) from public, anon;
grant execute on function public.platform_stats() to authenticated;
grant execute on function public.super_admin_accounts() to authenticated;
grant execute on function public.super_admin_review(uuid, text, text) to authenticated;
grant execute on function public.super_admin_tournaments() to authenticated;
grant execute on function public.super_admin_overview() to authenticated;
grant execute on function public.super_admin_people() to authenticated;
grant execute on function public.super_admin_delete_admin(uuid) to authenticated;
grant execute on function public.super_admin_set_tournament_suspended(uuid, boolean) to authenticated;
grant execute on function public.update_my_admin_application(text, text, text, text) to authenticated;
grant execute on function public.public_tournament_options() to anon, authenticated;
grant execute on function public.public_auction_board(uuid) to anon, authenticated;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.can_view_tournament(uuid) to authenticated;
grant execute on function public.can_manage_tournament(uuid) to authenticated;

---------------------------------------------------------------------------
-- 10. Tournament photos and team logos (public bucket; only the tournament's admin uploads)
---------------------------------------------------------------------------
-- Files are stored as <tournament id>/<file>, so the folder says which tournament they belong to.
insert into storage.buckets (id, name, public)
values ('tournament-media', 'tournament-media', true)
on conflict (id) do update set public = true;

create or replace function public.can_manage_media(object_name text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare tid uuid;
begin
  begin tid := (storage.foldername(object_name))[1]::uuid; exception when others then return false; end;
  return public.can_manage_tournament(tid);
end;
$$;
grant execute on function public.can_manage_media(text) to authenticated;

drop policy if exists "Tournament admins upload tournament media" on storage.objects;
drop policy if exists "Tournament admins replace tournament media" on storage.objects;
drop policy if exists "Tournament admins delete tournament media" on storage.objects;
create policy "Tournament admins upload tournament media" on storage.objects for insert to authenticated
  with check (bucket_id = 'tournament-media' and public.can_manage_media(name));
create policy "Tournament admins replace tournament media" on storage.objects for update to authenticated
  using (bucket_id = 'tournament-media' and public.can_manage_media(name))
  with check (bucket_id = 'tournament-media' and public.can_manage_media(name));
create policy "Tournament admins delete tournament media" on storage.objects for delete to authenticated
  using (bucket_id = 'tournament-media' and public.can_manage_media(name));

-- Live updates for team changes.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tournament_teams') then
    alter publication supabase_realtime add table public.tournament_teams;
  end if;
end $$;
