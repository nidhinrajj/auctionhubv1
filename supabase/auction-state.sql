-- Run this in Supabase SQL Editor after profiles.sql and tournaments.sql.
-- Shares the live auction (players, sales, squads, current nomination) for each tournament,
-- so captains can watch the auction live while the admin runs it.
-- Everyone signed in can read it; only approved admins can change it.

create table if not exists public.auction_state (
  tournament_id uuid primary key references public.tournaments(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default timezone('utc', now()),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.auction_state enable row level security;

drop policy if exists "Signed-in users can view the live auction" on public.auction_state;
create policy "Signed-in users can view the live auction"
  on public.auction_state for select to authenticated
  using (true);

drop policy if exists "Admins can start the live auction" on public.auction_state;
create policy "Admins can start the live auction"
  on public.auction_state for insert to authenticated
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.approval_status = 'approved'));

drop policy if exists "Admins can update the live auction" on public.auction_state;
create policy "Admins can update the live auction"
  on public.auction_state for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.approval_status = 'approved'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.approval_status = 'approved'));

drop policy if exists "Admins can reset the live auction" on public.auction_state;
create policy "Admins can reset the live auction"
  on public.auction_state for delete to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.approval_status = 'approved'));

-- Send changes to captains' screens instantly.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'auction_state'
  ) then
    alter publication supabase_realtime add table public.auction_state;
  end if;
end $$;
