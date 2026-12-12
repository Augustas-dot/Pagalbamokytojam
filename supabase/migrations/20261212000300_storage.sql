-- =====================================================================
-- PAGALBA – privatūs failų saugojimo segmentai
--
--  request-files  – mokytojų originalūs ir papildomi failai, žinučių priedai.
--                   Kelias: {naudotojo_id}/{atsitiktinis_id}/{saugus_pavadinimas}
--  deliverables   – administratoriaus įkelti rezultatai.
--                   Kelias: {užklausos_id}/{atsitiktinis_id}/{saugus_pavadinimas}
--
-- Abu segmentai privatūs. Atsisiuntimui serveris, patikrinęs teises,
-- sukuria trumpo galiojimo pasirašytą nuorodą.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('request-files', 'request-files', false, 209715200, array[
    -- garsas
    'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave',
    'audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/aac', 'audio/x-aac', 'audio/flac',
    'audio/x-flac', 'audio/ogg', 'audio/opus', 'audio/webm',
    -- vaizdo įrašai
    'video/mp4', 'video/quicktime', 'video/webm',
    -- vaizdai
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif',
    -- dokumentai
    'application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.oasis.opendocument.text', 'application/vnd.oasis.opendocument.presentation',
    'application/vnd.oasis.opendocument.spreadsheet', 'application/rtf',
    'text/plain', 'text/csv', 'application/zip'
  ]),
  ('deliverables', 'deliverables', false, 209715200, array[
    'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave',
    'audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/aac', 'audio/x-aac', 'audio/flac',
    'audio/x-flac', 'audio/ogg', 'audio/opus', 'audio/webm',
    'video/mp4', 'video/quicktime', 'video/webm',
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif',
    'application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.oasis.opendocument.text', 'application/vnd.oasis.opendocument.presentation',
    'application/vnd.oasis.opendocument.spreadsheet', 'application/rtf',
    'text/plain', 'text/csv', 'application/zip'
  ])
on conflict (id) do nothing;

-- Mokytojai ir administratoriai įkelia tik į savo aplanką.
create policy "request_files_upload_own_folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'request-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.is_active_member()
  );

-- Rezultatus įkelia tik administratorius.
create policy "deliverables_upload_admin" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'deliverables' and public.is_admin());

-- Pastaba: SELECT/UPDATE/DELETE taisyklių naudotojams nėra.
-- Failų atsisiuntimą ir trynimą atlieka serveris, patikrinęs teises.
