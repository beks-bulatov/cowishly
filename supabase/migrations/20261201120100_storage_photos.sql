-- Cowishly — private Storage bucket "photos" + policies.
-- Paths: <uid>/<entity>/<uuid>.<ext>, avatars: <uid>/avatar/<uuid>.<ext>.
-- Tables store the path, the client gets signed URLs (createSignedUrl / createSignedUrls).
-- Size and MIME limits are enforced by the Storage API (bucket settings below).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 1048576, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Read: any authenticated user (only two of us); anon has no policy -> nothing.
create policy "photos: read for authenticated"
  on storage.objects for select to authenticated
  using (bucket_id = 'photos');

-- Upload: only into own top-level folder <uid>/...
create policy "photos: insert into own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Update (upsert / move): only own objects, and they must stay in own folder.
create policy "photos: update own"
  on storage.objects for update to authenticated
  using (bucket_id = 'photos' and owner_id = (select auth.uid())::text)
  with check (
    bucket_id = 'photos'
    and owner_id = (select auth.uid())::text
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Delete: only own objects.
create policy "photos: delete own"
  on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and owner_id = (select auth.uid())::text);
