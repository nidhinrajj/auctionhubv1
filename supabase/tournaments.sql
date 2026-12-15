-- Run after profiles.sql in Supabase SQL Editor.
-- Tournament and participant registration data.

create table if not exists public.tournaments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  status text not null default 'open' check (status in ('draft', 'open', 'auction', 'completed')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.tournament_members (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_role text not null check (requested_role in ('player', 'captain', 'manager')),
  full_name text not null default '',
  email text not null default '',
  team text check (team in ('Watford Bulls', 'Watford Lions', 'Watford Tigers', 'Watford Tuskers')),
  approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default timezone('utc', now()),
  unique (tournament_id, user_id)
);

alter table public.tournament_members add column if not exists full_name text not null default '';
alter table public.tournament_members add column if not exists email text not null default '';
alter table public.tournament_members add column if not exists team text;

create unique index if not exists one_captain_per_team
  on public.tournament_members (tournament_id, team)
  where requested_role = 'captain' and team is not null;

create unique index if not exists one_manager_per_team
  on public.tournament_members (tournament_id, team)
  where requested_role = 'manager' and team is not null;

create table if not exists public.tournament_players (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  member_id uuid references public.tournament_members(id) on delete set null,
  full_name text not null,
  email text not null,
  photo_url text not null default '',
  base_price numeric not null default 1000 check (base_price = 1000),
  category text not null check (category in ('Batter', 'Bowler', 'Allrounder')),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.approval_notifications (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  member_id uuid not null references public.tournament_members(id) on delete cascade,
  recipient_email text not null default 'nidhinauction@gmail.com',
  subject text not null,
  body text not null,
  sent_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.tournaments enable row level security;
alter table public.tournament_members enable row level security;
alter table public.tournament_players enable row level security;
alter table public.approval_notifications enable row level security;

create policy "Authenticated users can view tournaments"
  on public.tournaments for select to authenticated using (true);

create policy "Admins can create tournaments"
  on public.tournaments for insert to authenticated
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.approval_status = 'approved'));

create policy "Admins can manage tournaments"
  on public.tournaments for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.approval_status = 'approved'));

create policy "Users can view their memberships"
  on public.tournament_members for select to authenticated using (user_id = auth.uid());

create policy "Users can register themselves"
  on public.tournament_members for insert to authenticated
  with check (user_id = auth.uid());

create policy "Admins can view memberships"
  on public.tournament_members for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.approval_status = 'approved'));

create policy "Users can view approved tournament members"
  on public.tournament_members for select to authenticated
  using (approval_status = 'approved');

create policy "Admins can manage memberships"
  on public.tournament_members for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.approval_status = 'approved'));

create policy "Users can create their player registration"
  on public.tournament_players for insert to authenticated
  with check (member_id in (select id from public.tournament_members where user_id = auth.uid() and requested_role = 'player'));

create policy "Authenticated users can view tournament players"
  on public.tournament_players for select to authenticated using (true);

create policy "Admins can manage tournament players"
  on public.tournament_players for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.approval_status = 'approved'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.approval_status = 'approved'));

create policy "Admins can view approval notifications"
  on public.approval_notifications for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.approval_status = 'approved'));

create or replace function public.queue_registration_notification()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare tournament_name text;
begin
  select name into tournament_name from public.tournaments where id = new.tournament_id;
  insert into public.approval_notifications (tournament_id, member_id, subject, body)
  values (
    new.tournament_id,
    new.id,
    'Tournament registration approval required',
    format('A %s registration requires approval for %s. Name: %s, Email: %s, Team: %s.', new.requested_role, tournament_name, new.full_name, new.email, coalesce(new.team, 'Not specified'))
  );
  return new;
end;
$$;

drop trigger if exists on_tournament_member_created on public.tournament_members;
create trigger on_tournament_member_created
after insert on public.tournament_members
for each row execute procedure public.queue_registration_notification();

insert into public.tournaments (name, description, status)
select 'Winter Cricket Tournament', 'First winter cricket player auction', 'open'
where not exists (select 1 from public.tournaments where name = 'Winter Cricket Tournament');

-- Player photo storage. The bucket is public for rendering photos in the spinner/profile;
-- uploads still require an authenticated user and are restricted to that user's folder.
insert into storage.buckets (id, name, public)
values ('player-photos', 'player-photos', true)
on conflict (id) do update set public = true;

create policy "Authenticated users can upload player photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'player-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can view player photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'player-photos');

alter table public.tournament_members drop constraint if exists tournament_members_tournament_id_user_id_key;
