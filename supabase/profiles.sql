-- Run this in Supabase SQL Editor.
-- Keep authorization data in a public profile table instead of altering auth.users.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  role text not null default 'captain' check (role in ('captain', 'admin')),
  team text check (team in ('Watford Bulls', 'Watford Lions', 'Watford Tigers', 'Watford Tuskers')),
  approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.profiles enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

create policy "Users can create their own captain profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id and role = 'captain');

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, role, team, approval_status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    'captain',
    new.raw_user_meta_data ->> 'team',
    'pending'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Run these statements separately as an administrator after creating the admin user.
-- Replace the UUID with the user's id from Authentication > Users.
-- update public.profiles
-- set role = 'admin', approval_status = 'approved', updated_at = timezone('utc', now())
-- where id = 'USER-UUID-HERE';
