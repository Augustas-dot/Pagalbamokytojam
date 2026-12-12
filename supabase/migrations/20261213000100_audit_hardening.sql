-- =====================================================================
-- PAGALBA – audito pataisymai (2026-12)
--
-- 1. Failų įrašai (request_files, deliverables) tikrinami duomenų bazėje,
--    ne tik serverio veiksmuose. Anksčiau prisijungęs naudotojas tiesiogiai
--    per PostgREST galėjo užregistruoti failą su bet kokiu pavadinimu
--    (pvz., „.exe“), suklastotu dydžiu/tipu, neegzistuojantį objektą ar
--    priedą, susietą su kitos užklausos žinute (audito radinys SEC-01).
-- 2. Naudotojai nebegali patys nustatyti created_at / id stulpelių
--    (SEC-05).
-- 3. Užklausų dažnio ribotuvas atominis – lygiagrečios užklausos nebegali
--    viršyti ribos (SEC-07).
-- 4. Indeksas pranešimams pagal užklausą (DB-02).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Failų įrašų patikra
-- ---------------------------------------------------------------------
create or replace function public.verify_file_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_bucket text := case tg_table_name when 'request_files' then 'request-files' else 'deliverables' end;
  v_owner text;
  v_size bigint;
  v_mime text;
  v_ext text;
begin
  -- Serverio procesai (service role, be naudotojo sesijos) – patikimi.
  if v_actor is null then
    return new;
  end if;

  select o.owner_id, (o.metadata ->> 'size')::bigint, o.metadata ->> 'mimetype'
    into v_owner, v_size, v_mime
  from storage.objects o
  where o.bucket_id = v_bucket and o.name = new.storage_path;

  if not found then
    raise exception 'Failas nerastas saugykloje' using errcode = '22023';
  end if;
  if v_owner is distinct from v_actor::text then
    raise exception 'Failas priklauso kitam naudotojui' using errcode = '42501';
  end if;

  -- Pavadinimas: be katalogų ir valdymo simbolių, tik leidžiami plėtiniai
  -- (sutampa su src/lib/files.ts EXTENSION_MIME).
  if new.file_name ~ '[/\\[:cntrl:]]' then
    raise exception 'Netinkamas failo pavadinimas' using errcode = '22023';
  end if;
  v_ext := lower(substring(new.file_name from '\.([A-Za-z0-9]{1,8})$'));
  if v_ext is null or v_ext <> all (array[
    'mp3','wav','m4a','aac','flac','ogg','opus','mp4','mov','webm',
    'jpg','jpeg','png','webp','gif','heic','heif',
    'pdf','doc','docx','ppt','pptx','xls','xlsx','odt','odp','ods','rtf','txt','csv','zip'
  ]) then
    raise exception 'Nepalaikomas failo formatas' using errcode = '22023';
  end if;

  -- Dydis ir tipas – iš saugyklos, ne iš kliento.
  new.file_size := coalesce(v_size, 0);
  new.file_type := coalesce(nullif(v_mime, ''), 'application/octet-stream');
  new.created_at := now();

  if tg_table_name = 'request_files' then
    if new.message_id is not null then
      if not exists (
        select 1 from public.messages m
        where m.id = new.message_id and m.request_id = new.request_id
      ) then
        raise exception 'Žinutė nepriklauso šiai užklausai' using errcode = '22023';
      end if;
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.verify_file_row() from public, anon, authenticated;

create trigger request_files_verify
  before insert on public.request_files
  for each row execute function public.verify_file_row();

create trigger deliverables_verify
  before insert on public.deliverables
  for each row execute function public.verify_file_row();

-- ---------------------------------------------------------------------
-- 2. Stulpelių teisės įterpimui (be id ir created_at)
-- ---------------------------------------------------------------------
revoke insert on public.request_files from authenticated;
grant insert (request_id, message_id, uploaded_by, file_name, storage_path, file_type,
  file_size, file_category, description, sort_order) on public.request_files to authenticated;

revoke insert on public.request_links from authenticated;
grant insert (request_id, url, label, created_by) on public.request_links to authenticated;

revoke insert on public.deliverables from authenticated;
grant insert (request_id, uploaded_by, file_name, storage_path, file_type, file_size,
  version_number, is_final, description) on public.deliverables to authenticated;

-- ---------------------------------------------------------------------
-- 3. Atominis dažnio ribotuvas
-- ---------------------------------------------------------------------
create or replace function public.check_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  -- Tas pats raktas apdorojamas nuosekliai (transakcijos lygio užraktas).
  perform pg_advisory_xact_lock(hashtextextended('rate:' || p_key, 0));

  delete from public.rate_limit_events
  where created_at < now() - interval '1 day';

  select count(*) into v_count
  from public.rate_limit_events
  where key = p_key
    and created_at > now() - make_interval(secs => p_window_seconds);

  if v_count >= p_max then
    return false;
  end if;

  insert into public.rate_limit_events (key) values (p_key);
  return true;
end;
$$;

revoke execute on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

-- ---------------------------------------------------------------------
-- 4. Indeksai
-- ---------------------------------------------------------------------
-- Užklausos ištrynimas kaskadiškai trina pranešimus (related_request_id);
-- be indekso – visos lentelės peržiūra kiekvienam trynimui.
create index if not exists notifications_related_request_idx
  on public.notifications (related_request_id) where related_request_id is not null;

-- Serverio raktui – naujoms funkcijoms (žr. 20261212000700).
grant execute on function public.verify_file_row() to service_role;
