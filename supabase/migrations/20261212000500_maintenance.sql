-- =====================================================================
-- PAGALBA – priežiūros funkcijos
-- Nepriskirtų (pvz., uždarius formą neužbaigtų) įkėlimų paieška.
-- =====================================================================

create or replace function public.orphan_storage_objects(p_older_than_hours integer default 72)
returns table (bucket_id text, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.bucket_id, o.name
  from storage.objects o
  where o.bucket_id in ('request-files', 'deliverables')
    and o.created_at < now() - make_interval(hours => p_older_than_hours)
    and not exists (select 1 from public.request_files f where f.storage_path = o.name)
    and not exists (select 1 from public.deliverables d where d.storage_path = o.name)
  limit 1000;
$$;

revoke execute on function public.orphan_storage_objects(integer) from public, anon, authenticated;
grant execute on function public.orphan_storage_objects(integer) to service_role;
