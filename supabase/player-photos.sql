-- Run this in Supabase SQL Editor to fix "Bucket not found".
insert into storage.buckets (id, name, public)
values ('player-photos', 'player-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "Authenticated users can upload player photos" on storage.objects;
drop policy if exists "Users can view player photos" on storage.objects;

create policy "Authenticated users can upload player photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'player-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can view player photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'player-photos');
