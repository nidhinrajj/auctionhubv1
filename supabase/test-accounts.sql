-- Test personas. Run in the Supabase SQL Editor AFTER supabase/personas.sql.
--
-- Before running, both accounts must exist (create them yourself, with your own passwords):
--   * nidhinauction@gmail.com  - the Super Admin (your existing account)
--   * admin@test.com           - a test organizer: sign up in the app with "Admin (tournament organizer)",
--                                 or add it under Authentication -> Users -> Add user.
--
-- Result:
--   * nidhinauction@gmail.com is the Super Admin: sees every admin request and every tournament.
--   * admin@test.com is an approved admin and owns the Winter Cricket tournament; it runs that auction.
-- Safe to run again.

-- Lets the SQL Editor (no signed-in app user) reassign tournament owners; app users still need to be the Super Admin.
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

do $$
declare
  owner_id uuid;
  test_admin_id uuid;
  winter_id uuid;
  matches int;
begin
  -- 1. Super Admin
  select id into owner_id from auth.users where lower(email) = 'nidhinauction@gmail.com';
  if owner_id is null then
    raise exception 'nidhinauction@gmail.com does not exist yet. Sign up with it first, then run this again.';
  end if;
  insert into public.profiles (id, name, role, team, approval_status, requested_role)
  values (owner_id, 'Nidhin', 'admin', null, 'approved', 'admin')
  on conflict (id) do update
    set role = 'admin', approval_status = 'approved', requested_role = 'admin', team = null,
        review_note = '', updated_at = timezone('utc', now());

  -- 2. Test admin
  select id into test_admin_id from auth.users where lower(email) = 'admin@test.com';
  if test_admin_id is null then
    raise exception 'admin@test.com does not exist yet. Create it (sign up in the app as Admin, or Authentication -> Add user), then run this again.';
  end if;
  -- test.com cannot receive the confirmation email, so confirm this test account directly.
  update auth.users set email_confirmed_at = coalesce(email_confirmed_at, timezone('utc', now()))
  where id = test_admin_id;
  insert into public.profiles (id, name, role, team, approval_status, requested_role, organization, sports)
  values (test_admin_id, 'Test Admin', 'admin', null, 'approved', 'admin', 'Watford Winter Cricket League', 'Cricket')
  on conflict (id) do update
    set role = 'admin', approval_status = 'approved', requested_role = 'admin', team = null,
        name = coalesce(nullif(public.profiles.name, ''), 'Test Admin'),
        organization = coalesce(nullif(public.profiles.organization, ''), 'Watford Winter Cricket League'),
        sports = coalesce(nullif(public.profiles.sports, ''), 'Cricket'),
        review_note = '', reviewed_at = timezone('utc', now()), updated_at = timezone('utc', now());

  -- 3. admin@test.com owns the Winter Cricket tournament
  select count(*) into matches from public.tournaments where name ilike '%winter%cricket%';
  if matches <> 1 then
    raise exception 'Expected exactly one Winter Cricket tournament, found %. Check the tournaments table.', matches;
  end if;
  update public.tournaments set created_by = test_admin_id, suspended = false
  where name ilike '%winter%cricket%'
  returning id into winter_id;

  -- Make sure it has its teams.
  insert into public.tournament_teams (tournament_id, name, sort_order)
  select winter_id, d.name, d.ord
  from (values ('Watford Bulls', 1), ('Watford Lions', 2), ('Watford Tigers', 3), ('Watford Tuskers', 4)) as d(name, ord)
  where not exists (select 1 from public.tournament_teams x where x.tournament_id = winter_id);
end $$;

-- Check the result: both accounts approved admins, and the tournament owner.
select u.email, p.role, p.approval_status, u.email_confirmed_at is not null as email_confirmed
from auth.users u join public.profiles p on p.id = u.id
where lower(u.email) in ('nidhinauction@gmail.com', 'admin@test.com');

select t.name, u.email as owner
from public.tournaments t left join auth.users u on u.id = t.created_by
order by t.created_at;
