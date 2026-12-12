-- =====================================================================
-- 4. profiles: viena SELECT taisyklė vietoj keturių (Supabase advisor:
--    multiple_permissive_policies). Logika nepakitusi.
-- =====================================================================
drop policy "profiles: savo profilis" on public.profiles;
drop policy "profiles: administratorius mato visus" on public.profiles;
drop policy "profiles: vadovybė mato tarybą" on public.profiles;
drop policy "profiles: komiteto nariai ir vadovybė" on public.profiles;

create policy "profiles: matomumas" on public.profiles
  for select to authenticated
  using (
    -- savo profilis visada (net laukiant patvirtinimo)
    id = (select auth.uid())
    -- administratorius – visi
    or (select private.is_admin())
    -- prezidentė ir viceprezidentas – patvirtinti ir buvę nariai
    or ((select private.is_leader()) and status in ('active', 'inactive'))
    -- nariai ir koordinatoriai – savo komitetas ir tarybos vadovybė
    or (
      status = 'active'
      and (select private.is_active())
      and (committee_id = (select private.my_committee()) or role in ('admin', 'president', 'vice_president'))
    )
  );
