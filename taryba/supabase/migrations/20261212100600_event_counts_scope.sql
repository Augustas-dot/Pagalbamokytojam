-- Susirinkimo žymėjimo būklė skaičiuojama tik tiems dalyviams, kurių
-- lankomumą naudotojas gali matyti (koordinatoriui – savo komitetas),
-- kad „pažymėta x iš y“ atitiktų tai, ką jis gali pažymėti.
create or replace function public.event_attendance_counts(p_events uuid[])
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
         count(p.id)::int,
         count(a.status) filter (where a.status <> 'unmarked')::int,
         count(a.status) filter (where a.status = 'present')::int,
         count(a.status) filter (where a.status = 'absent')::int,
         count(a.status) filter (where a.status = 'excused')::int,
         count(a.status) filter (where a.status = 'late')::int
    from public.events e
    left join public.profiles p
      on private.is_expected_attendee(e.committee_id, p.role, p.committee_id, p.status)
     and (
       (select private.is_leader())
       or p.id = (select auth.uid())
       or ((select private.my_role()) = 'committee_coordinator' and p.committee_id = (select private.my_committee()))
     )
    left join public.attendance a on a.event_id = e.id and a.profile_id = p.id
   where e.id = any (p_events)
   group by e.id
$$;
