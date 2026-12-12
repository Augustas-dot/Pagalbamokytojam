-- =====================================================================
-- 3. Statistika. Funkcijos vykdomos kviečiančiojo teisėmis
--    (security invoker), todėl kiekvienas mato tik tai, ką leidžia RLS.
-- =====================================================================

-- Lankomumo suvestinė kiekvienam aktyviam nariui per laikotarpį.
-- meetings – praėję susirinkimai (su lankomumo žymėjimu), kuriuose narys
-- turėjo dalyvauti; nežymėti = meetings − (present + absent + excused + late).
create function public.attendance_summary(
  p_from timestamptz,
  p_to timestamptz,
  p_committee smallint default null,
  p_profile uuid default null
)
returns table (
  profile_id uuid,
  first_name text,
  last_name text,
  class_name text,
  role public.app_role,
  committee_id smallint,
  meetings integer,
  present integer,
  absent integer,
  excused integer,
  late integer
)
language sql stable security invoker set search_path = ''
as $$
  select p.id, p.first_name, p.last_name, p.class_name, p.role, p.committee_id,
         count(e.id)::int,
         count(a.status) filter (where a.status = 'present')::int,
         count(a.status) filter (where a.status = 'absent')::int,
         count(a.status) filter (where a.status = 'excused')::int,
         count(a.status) filter (where a.status = 'late')::int
    from public.profiles p
    left join public.events e
      on e.track_attendance
     and e.starts_at >= p_from and e.starts_at < p_to
     and e.starts_at <= now()
     and private.is_expected_attendee(e.committee_id, p.role, p.committee_id, p.status)
    left join public.attendance a on a.event_id = e.id and a.profile_id = p.id
   where p.status = 'active'
     and (p.role <> 'admin' or p.committee_id is not null)
     and (p_committee is null or p.committee_id = p_committee)
     and (p_profile is null or p.id = p_profile)
   group by p.id
   order by p.last_name, p.first_name
$$;

-- Mėnesių dinamika (Vilniaus laiku).
create function public.attendance_monthly(
  p_from timestamptz,
  p_to timestamptz,
  p_committee smallint default null,
  p_profile uuid default null
)
returns table (
  month date,
  meetings integer,
  present integer,
  absent integer,
  excused integer,
  late integer
)
language sql stable security invoker set search_path = ''
as $$
  select date_trunc('month', e.starts_at at time zone 'Europe/Vilnius')::date,
         count(distinct e.id)::int,
         count(*) filter (where a.status = 'present')::int,
         count(*) filter (where a.status = 'absent')::int,
         count(*) filter (where a.status = 'excused')::int,
         count(*) filter (where a.status = 'late')::int
    from public.events e
    join public.attendance a on a.event_id = e.id
    join public.profiles p on p.id = a.profile_id
   where e.track_attendance
     and e.starts_at >= p_from and e.starts_at < p_to
     and (p_committee is null or p.committee_id = p_committee)
     and (p_profile is null or p.id = p_profile)
   group by 1
   order by 1
$$;

-- Susirinkimų žymėjimo būklė (kiek dalyvių matoma, kiek pažymėta).
create function public.event_attendance_counts(p_events uuid[])
returns table (
  event_id uuid,
  expected integer,
  marked integer,
  present integer,
  absent integer,
  excused integer,
  late integer
)
language sql stable security invoker set search_path = ''
as $$
  select e.id,
         (select count(*)::int from public.profiles p
           where private.is_expected_attendee(e.committee_id, p.role, p.committee_id, p.status)),
         count(a.status) filter (where a.status <> 'unmarked')::int,
         count(a.status) filter (where a.status = 'present')::int,
         count(a.status) filter (where a.status = 'absent')::int,
         count(a.status) filter (where a.status = 'excused')::int,
         count(a.status) filter (where a.status = 'late')::int
    from public.events e
    left join public.attendance a on a.event_id = e.id
   where e.id = any (p_events)
   group by e.id
$$;

-- Narių pasiskirstymas pagal komitetus ir būsenas.
create function public.member_overview()
returns table (
  committee_id smallint,
  status public.account_status,
  members integer
)
language sql stable security invoker set search_path = ''
as $$
  select committee_id, status, count(*)::int
    from public.profiles
   group by committee_id, status
$$;

revoke execute on function public.attendance_summary(timestamptz, timestamptz, smallint, uuid) from public, anon;
revoke execute on function public.attendance_monthly(timestamptz, timestamptz, smallint, uuid) from public, anon;
revoke execute on function public.event_attendance_counts(uuid[]) from public, anon;
revoke execute on function public.member_overview() from public, anon;
grant execute on function public.attendance_summary(timestamptz, timestamptz, smallint, uuid) to authenticated, service_role;
grant execute on function public.attendance_monthly(timestamptz, timestamptz, smallint, uuid) to authenticated, service_role;
grant execute on function public.event_attendance_counts(uuid[]) to authenticated, service_role;
grant execute on function public.member_overview() to authenticated, service_role;
