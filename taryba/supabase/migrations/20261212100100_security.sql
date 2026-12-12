-- =====================================================================
-- 2. Teisės: pagalbinės funkcijos, trigeriai, RLS, privilegijuoti RPC
-- =====================================================================

-- Pagalbinės funkcijos laikomos atskiroje schemoje, kuri neeksponuojama per API.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Dabartinio naudotojo duomenys (security definer – apeina RLS, todėl
-- policy gali jas naudoti be rekursijos). Grąžina null / false, jei
-- paskyra nepatvirtinta ar neaktyvi.
-- ---------------------------------------------------------------------
create function private.my_role()
returns public.app_role
language sql stable security definer set search_path = ''
as $$
  select p.role from public.profiles p
  where p.id = (select auth.uid()) and p.status = 'active'
$$;

create function private.my_committee()
returns smallint
language sql stable security definer set search_path = ''
as $$
  select p.committee_id from public.profiles p
  where p.id = (select auth.uid()) and p.status = 'active'
$$;

create function private.is_active()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.status = 'active')
$$;

create function private.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(private.my_role() = 'admin', false)
$$;

-- Prezidentė, viceprezidentas ir administratorius – visos tarybos lygmuo.
create function private.is_leader()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(private.my_role() in ('admin', 'president', 'vice_president'), false)
$$;

create function private.is_coordinator_of(p_committee smallint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select p_committee is not null
     and coalesce(private.my_role() = 'committee_coordinator', false)
     and private.my_committee() = p_committee
$$;

-- Ar galima kurti / keisti / šalinti šios auditorijos susirinkimus.
create function private.can_manage_events_of(p_committee smallint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select private.is_leader() or private.is_coordinator_of(p_committee)
$$;

create function private.profile_committee(p_profile uuid)
returns smallint
language sql stable security definer set search_path = ''
as $$
  select committee_id from public.profiles where id = p_profile
$$;

-- Ar narys turi dalyvauti susirinkime (pagal auditoriją).
-- Visos tarybos susirinkimuose dalyvauja visi aktyvūs nariai, išskyrus
-- administratorius be komiteto (techninės paskyros).
create function private.is_expected_attendee(p_event_committee smallint, p_role public.app_role, p_member_committee smallint, p_status public.account_status)
returns boolean
language sql immutable set search_path = ''
as $$
  select p_status = 'active' and case
    when p_event_committee is null then (p_role <> 'admin' or p_member_committee is not null)
    else coalesce(p_member_committee = p_event_committee, false)
  end
$$;

create function private.log(p_action text, p_entity_type text, p_entity_id text, p_summary text, p_details jsonb default '{}'::jsonb)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary, details)
  values ((select auth.uid()), p_action, p_entity_type, p_entity_id, coalesce(p_summary, ''), coalesce(p_details, '{}'::jsonb))
$$;

-- Ar užklausa vykdoma serverio (service_role) ar duomenų bazės savininko vardu.
create function private.is_privileged_session()
returns boolean
language sql stable set search_path = ''
as $$
  select (select auth.uid()) is null
      or coalesce((select auth.role()), '') = 'service_role'
$$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated, service_role;
-- Istoriją rašo tik trigeriai (savininko teisėmis), ne naudotojai.
revoke execute on function private.log(text, text, text, text, jsonb) from authenticated;

-- ---------------------------------------------------------------------
-- Naujas naudotojas → profilis. Vaidmuo ir būsena NIEKADA neimami iš
-- metaduomenų: visada „member“ ir „pending“.
-- ---------------------------------------------------------------------
create function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_first text := left(coalesce(nullif(btrim(meta ->> 'first_name'), ''), 'Naujas'), 60);
  v_last text := left(coalesce(nullif(btrim(meta ->> 'last_name'), ''), 'Narys'), 60);
begin
  insert into public.profiles (id, first_name, last_name, email, class_name)
  values (new.id, v_first, v_last, lower(new.email), left(coalesce(btrim(meta ->> 'class_name'), ''), 12));

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary, details)
  values (null, 'member.registered', 'profile', new.id::text,
          'Nauja registracija: ' || v_first || ' ' || v_last,
          jsonb_build_object('email', lower(new.email)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Profilio apsauga: vaidmenį, būseną, komitetą ir el. paštą gali keisti
-- tik administratorius (arba serveris). Paskutinio administratoriaus
-- pašalinti neleidžiama.
-- ---------------------------------------------------------------------
create function private.protect_profile()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.updated_at := now();
  new.id := old.id;
  new.created_at := old.created_at;

  if (new.role, new.status, new.committee_id, new.email, new.approved_at, new.approved_by)
     is distinct from (old.role, old.status, old.committee_id, old.email, old.approved_at, old.approved_by) then
    if not private.is_privileged_session() and not private.is_admin() then
      raise exception 'Neturite teisių keisti vaidmens, būsenos ar komiteto.' using errcode = '42501';
    end if;
  end if;

  if old.role = 'admin' and old.status = 'active' and (new.role <> 'admin' or new.status <> 'active') then
    if not exists (select 1 from public.profiles where role = 'admin' and status = 'active' and id <> old.id) then
      raise exception 'Sistemoje turi likti bent vienas aktyvus administratorius.' using errcode = '22023';
    end if;
  end if;

  if new.status = 'active' and old.status <> 'active' and new.approved_at is null then
    new.approved_at := now();
    new.approved_by := (select auth.uid());
  end if;

  return new;
end;
$$;

create trigger profiles_protect
  before update on public.profiles
  for each row execute function private.protect_profile();

create function private.prevent_last_admin_delete()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.role = 'admin' and old.status = 'active'
     and not exists (select 1 from public.profiles where role = 'admin' and status = 'active' and id <> old.id) then
    raise exception 'Negalima ištrinti paskutinio administratoriaus.' using errcode = '22023';
  end if;
  return old;
end;
$$;

create trigger profiles_prevent_last_admin_delete
  before delete on public.profiles
  for each row execute function private.prevent_last_admin_delete();

-- ---------------------------------------------------------------------
-- Susirinkimai: autorius ir laikai nustatomi serveryje, veiksmai
-- registruojami istorijoje.
-- ---------------------------------------------------------------------
create function private.events_before_write()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce((select auth.uid()), new.created_by);
    new.updated_by := new.created_by;
    new.created_at := now();
    new.updated_at := now();
  else
    new.id := old.id;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.updated_by := coalesce((select auth.uid()), new.updated_by);
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create trigger events_before_write
  before insert or update on public.events
  for each row execute function private.events_before_write();

create function private.events_after_write()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.log('event.created', 'event', new.id::text, 'Sukurtas susirinkimas „' || new.title || '“',
      jsonb_build_object('starts_at', new.starts_at, 'committee_id', new.committee_id));
  elsif tg_op = 'UPDATE' then
    -- Pakeitus auditoriją, pašalinami nebeaktualūs lankomumo įrašai.
    if new.committee_id is distinct from old.committee_id then
      delete from public.attendance a
      using public.profiles p
      where a.event_id = new.id and p.id = a.profile_id
        and not private.is_expected_attendee(new.committee_id, p.role, p.committee_id, p.status);
    end if;
    perform private.log('event.updated', 'event', new.id::text, 'Atnaujintas susirinkimas „' || new.title || '“',
      jsonb_build_object('starts_at', new.starts_at, 'committee_id', new.committee_id));
  else
    perform private.log('event.deleted', 'event', old.id::text, 'Ištrintas susirinkimas „' || old.title || '“',
      jsonb_build_object('starts_at', old.starts_at, 'committee_id', old.committee_id));
  end if;
  return null;
end;
$$;

create trigger events_after_write
  after insert or update or delete on public.events
  for each row execute function private.events_after_write();

-- ---------------------------------------------------------------------
-- Pranešimai
-- ---------------------------------------------------------------------
create function private.announcements_before_write()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.author_id := coalesce((select auth.uid()), new.author_id);
    new.published_at := now();
    new.created_at := now();
    new.updated_at := now();
  else
    new.id := old.id;
    new.author_id := old.author_id;
    new.published_at := old.published_at;
    new.created_at := old.created_at;
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create trigger announcements_before_write
  before insert or update on public.announcements
  for each row execute function private.announcements_before_write();

create function private.announcements_after_write()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.log('announcement.created', 'announcement', new.id::text, 'Paskelbtas pranešimas „' || new.title || '“',
      jsonb_build_object('priority', new.priority, 'committee_id', new.committee_id));
  elsif tg_op = 'UPDATE' then
    perform private.log('announcement.updated', 'announcement', new.id::text, 'Atnaujintas pranešimas „' || new.title || '“',
      jsonb_build_object('priority', new.priority, 'committee_id', new.committee_id));
  else
    perform private.log('announcement.deleted', 'announcement', old.id::text, 'Ištrintas pranešimas „' || old.title || '“', '{}'::jsonb);
  end if;
  return null;
end;
$$;

create trigger announcements_after_write
  after insert or update or delete on public.announcements
  for each row execute function private.announcements_after_write();

-- ---------------------------------------------------------------------
-- Komitetai ir nustatymai
-- ---------------------------------------------------------------------
create function private.committees_before_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.id := old.id;
  new.slug := old.slug;
  new.created_at := old.created_at;
  new.updated_at := now();
  perform private.log('committee.updated', 'committee', new.id::text, 'Atnaujinta komiteto „' || new.name || '“ informacija', '{}'::jsonb);
  return new;
end;
$$;

create trigger committees_before_update before update on public.committees
  for each row execute function private.committees_before_update();

create function private.settings_before_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.id := 1;
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  perform private.log('settings.updated', 'settings', '1', 'Pakeisti sistemos nustatymai',
    jsonb_build_object('registration_open', new.registration_open, 'allowed_email_domain', new.allowed_email_domain,
                       'school_year_start', new.school_year_start, 'attendance_goal', new.attendance_goal));
  return new;
end;
$$;

create trigger settings_before_update before update on public.app_settings
  for each row execute function private.settings_before_update();

revoke all on all functions in schema private from public, anon;

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.committees enable row level security;
alter table public.events enable row level security;
alter table public.attendance enable row level security;
alter table public.announcements enable row level security;
alter table public.activity_logs enable row level security;
alter table public.app_settings enable row level security;
alter table public.rate_limit_events enable row level security;

-- Pradedame nuo nulio: anoniminiai lankytojai neturi jokių teisių.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on functions from anon;
alter default privileges in schema public revoke all on sequences from anon;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- profiles -----------------------------------------------------------
grant select on public.profiles to authenticated;
grant update (first_name, last_name, class_name) on public.profiles to authenticated;

-- Savo profilį mato visada (net laukdamas patvirtinimo).
create policy "profiles: savo profilis" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

-- Administratorius mato visus (taip pat laukiančius patvirtinimo).
create policy "profiles: administratorius mato visus" on public.profiles
  for select to authenticated
  using ((select private.is_admin()));

-- Prezidentė ir viceprezidentas – visus patvirtintus ir buvusius narius.
create policy "profiles: vadovybė mato tarybą" on public.profiles
  for select to authenticated
  using ((select private.is_leader()) and status in ('active', 'inactive'));

-- Nariai ir koordinatoriai – savo komiteto narius ir tarybos vadovybę.
create policy "profiles: komiteto nariai ir vadovybė" on public.profiles
  for select to authenticated
  using (
    status = 'active'
    and (select private.is_active())
    and (
      committee_id = (select private.my_committee())
      or role in ('admin', 'president', 'vice_president')
    )
  );

create policy "profiles: savo duomenų keitimas" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) and (select private.is_active()))
  with check (id = (select auth.uid()));

-- committees ---------------------------------------------------------
grant select on public.committees to authenticated;
grant update (name, description, color) on public.committees to authenticated;

create policy "committees: matomumas" on public.committees
  for select to authenticated
  using ((select private.is_leader()) or id = (select private.my_committee()));

create policy "committees: keičia administratorius" on public.committees
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- events -------------------------------------------------------------
grant select, insert, delete on public.events to authenticated;
grant update (title, description, location, event_type, starts_at, ends_at, committee_id, track_attendance) on public.events to authenticated;

create policy "events: matomumas" on public.events
  for select to authenticated
  using (
    (select private.is_active())
    and (committee_id is null or (select private.is_leader()) or committee_id = (select private.my_committee()))
  );

create policy "events: kūrimas" on public.events
  for insert to authenticated
  with check (private.can_manage_events_of(committee_id));

create policy "events: redagavimas" on public.events
  for update to authenticated
  using (private.can_manage_events_of(committee_id))
  with check (private.can_manage_events_of(committee_id));

create policy "events: šalinimas" on public.events
  for delete to authenticated
  using (private.can_manage_events_of(committee_id));

-- attendance ---------------------------------------------------------
-- Rašoma TIK per public.save_attendance() (tikrina teises kiekvienam įrašui).
grant select on public.attendance to authenticated;

create policy "attendance: matomumas" on public.attendance
  for select to authenticated
  using (
    (profile_id = (select auth.uid()) and (select private.is_active()))
    or (select private.is_leader())
    or (
      (select private.my_role()) = 'committee_coordinator'
      and private.profile_committee(profile_id) = (select private.my_committee())
    )
  );

-- announcements ------------------------------------------------------
grant select, insert, delete on public.announcements to authenticated;
grant update (title, body, priority, committee_id) on public.announcements to authenticated;

create policy "announcements: matomumas" on public.announcements
  for select to authenticated
  using (
    (select private.is_active())
    and (committee_id is null or (select private.is_leader()) or committee_id = (select private.my_committee()))
  );

create policy "announcements: kūrimas" on public.announcements
  for insert to authenticated
  with check (
    (select private.is_leader())
    or (private.is_coordinator_of(committee_id) and priority <> 'critical')
  );

create policy "announcements: redagavimas" on public.announcements
  for update to authenticated
  using ((select private.is_leader()) or (author_id = (select auth.uid()) and private.is_coordinator_of(committee_id)))
  with check ((select private.is_leader()) or (private.is_coordinator_of(committee_id) and priority <> 'critical'));

create policy "announcements: šalinimas" on public.announcements
  for delete to authenticated
  using ((select private.is_leader()) or (author_id = (select auth.uid()) and private.is_coordinator_of(committee_id)));

-- activity_logs ------------------------------------------------------
grant select on public.activity_logs to authenticated;

create policy "activity_logs: tik administratorius" on public.activity_logs
  for select to authenticated
  using ((select private.is_admin()));

-- app_settings -------------------------------------------------------
grant select on public.app_settings to authenticated;
grant update (registration_open, allowed_email_domain, school_year_start, attendance_goal) on public.app_settings to authenticated;

create policy "app_settings: skaito patvirtinti nariai" on public.app_settings
  for select to authenticated
  using ((select private.is_active()));

create policy "app_settings: keičia administratorius" on public.app_settings
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- rate_limit_events: jokių teisių klientams (tik service_role).

-- =====================================================================
-- Privilegijuotos funkcijos (RPC)
-- =====================================================================

-- Administratorius: patvirtinti / atmesti registraciją, keisti vaidmenį,
-- komitetą ar būseną.
create function public.admin_update_member(
  p_user uuid,
  p_role public.app_role,
  p_committee smallint,
  p_status public.account_status
)
returns public.profiles
language plpgsql security definer set search_path = ''
as $$
declare
  v_old public.profiles;
  v_new public.profiles;
  v_action text;
begin
  if not private.is_admin() then
    raise exception 'Šį veiksmą gali atlikti tik administratorius.' using errcode = '42501';
  end if;

  select * into v_old from public.profiles where id = p_user for update;
  if not found then
    raise exception 'Narys nerastas.' using errcode = 'P0002';
  end if;

  if p_role = 'committee_coordinator' and p_committee is null then
    raise exception 'Koordinatoriui būtina priskirti komitetą.' using errcode = '22023';
  end if;
  if p_status = 'pending' and v_old.status <> 'pending' then
    raise exception 'Patvirtintos paskyros negalima grąžinti į laukiančias.' using errcode = '22023';
  end if;
  if p_user = (select auth.uid()) and (p_role <> 'admin' or p_status <> 'active') then
    raise exception 'Negalite pašalinti savo paties administratoriaus teisių.' using errcode = '22023';
  end if;
  if p_committee is not null and not exists (select 1 from public.committees where id = p_committee) then
    raise exception 'Komitetas nerastas.' using errcode = '22023';
  end if;

  update public.profiles
     set role = p_role, committee_id = p_committee, status = p_status
   where id = p_user
  returning * into v_new;

  v_action := case
    when v_old.status = 'pending' and p_status = 'active' then 'member.approved'
    when v_old.status <> 'rejected' and p_status = 'rejected' then 'member.rejected'
    when v_old.status = 'active' and p_status = 'inactive' then 'member.deactivated'
    when v_old.status in ('inactive', 'rejected') and p_status = 'active' then 'member.reactivated'
    else 'member.updated'
  end;

  perform private.log(v_action, 'profile', p_user::text,
    v_new.first_name || ' ' || v_new.last_name,
    jsonb_build_object(
      'old', jsonb_build_object('role', v_old.role, 'committee_id', v_old.committee_id, 'status', v_old.status),
      'new', jsonb_build_object('role', v_new.role, 'committee_id', v_new.committee_id, 'status', v_new.status)
    ));

  return v_new;
end;
$$;

revoke execute on function public.admin_update_member(uuid, public.app_role, smallint, public.account_status) from public, anon;
grant execute on function public.admin_update_member(uuid, public.app_role, smallint, public.account_status) to authenticated;

-- Lankomumo išsaugojimas. p_entries: [{"profile_id": "...", "status": "present", "note": ""}]
-- Teisės tikrinamos kiekvienam įrašui:
--   * prezidentė, viceprezidentas, administratorius – visi susirinkimo dalyviai;
--   * koordinatorius – tik savo komiteto nariai (komiteto ir visos tarybos susirinkimuose).
create function public.save_attendance(p_event uuid, p_entries jsonb)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_event public.events;
  v_role public.app_role := private.my_role();
  v_my_committee smallint := private.my_committee();
  v_entry jsonb;
  v_profile public.profiles;
  v_status public.attendance_status;
  v_note text;
  v_existing public.attendance;
  v_found boolean;
  v_changed integer := 0;
  v_counts jsonb := '{}'::jsonb;
begin
  if v_role is null or v_role = 'member' then
    raise exception 'Neturite teisių žymėti lankomumo.' using errcode = '42501';
  end if;

  select * into v_event from public.events where id = p_event;
  if not found then
    raise exception 'Susirinkimas nerastas.' using errcode = 'P0002';
  end if;
  if not v_event.track_attendance then
    raise exception 'Šiam susirinkimui lankomumas nežymimas.' using errcode = '22023';
  end if;
  if (v_event.starts_at at time zone 'Europe/Vilnius')::date > (now() at time zone 'Europe/Vilnius')::date then
    raise exception 'Lankomumą galima žymėti tik nuo susirinkimo dienos.' using errcode = '22023';
  end if;
  if v_role = 'committee_coordinator'
     and v_event.committee_id is not null and v_event.committee_id is distinct from v_my_committee then
    raise exception 'Galite žymėti tik savo komiteto susirinkimų lankomumą.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_entries) <> 'array' or jsonb_array_length(p_entries) > 500 then
    raise exception 'Neteisingi lankomumo duomenys.' using errcode = '22023';
  end if;

  for v_entry in select * from jsonb_array_elements(p_entries) loop
    begin
      v_status := (v_entry ->> 'status')::public.attendance_status;
      select * into v_profile from public.profiles where id = (v_entry ->> 'profile_id')::uuid;
      v_found := found;
    exception when invalid_text_representation then
      raise exception 'Neteisingi lankomumo duomenys.' using errcode = '22023';
    end;
    v_note := left(coalesce(btrim(v_entry ->> 'note'), ''), 300);

    if v_status is null or not v_found
       or not private.is_expected_attendee(v_event.committee_id, v_profile.role, v_profile.committee_id, v_profile.status) then
      raise exception 'Narys nėra šio susirinkimo dalyvis.' using errcode = '22023';
    end if;
    if v_role = 'committee_coordinator' and v_profile.committee_id is distinct from v_my_committee then
      raise exception 'Galite žymėti tik savo komiteto narių lankomumą.' using errcode = '42501';
    end if;

    select * into v_existing from public.attendance where event_id = p_event and profile_id = v_profile.id;
    v_found := found;

    if v_status = 'unmarked' and v_note = '' then
      if v_found then
        delete from public.attendance where event_id = p_event and profile_id = v_profile.id;
        v_changed := v_changed + 1;
      end if;
    elsif not v_found then
      insert into public.attendance (event_id, profile_id, status, note, marked_by, marked_at)
      values (p_event, v_profile.id, v_status, v_note, (select auth.uid()), now());
      v_changed := v_changed + 1;
    elsif v_existing.status <> v_status or v_existing.note <> v_note then
      update public.attendance
         set status = v_status, note = v_note, marked_by = (select auth.uid()), marked_at = now()
       where event_id = p_event and profile_id = v_profile.id;
      v_changed := v_changed + 1;
    end if;

    v_counts := jsonb_set(v_counts, array[v_status::text], to_jsonb(coalesce((v_counts ->> v_status::text)::int, 0) + 1));
  end loop;

  if v_changed > 0 then
    perform private.log('attendance.saved', 'event', p_event::text,
      'Pažymėtas lankomumas: „' || v_event.title || '“ (pakeitimų: ' || v_changed || ')',
      jsonb_build_object('changed', v_changed, 'counts', v_counts));
  end if;

  return v_changed;
end;
$$;

revoke execute on function public.save_attendance(uuid, jsonb) from public, anon;
grant execute on function public.save_attendance(uuid, jsonb) to authenticated;

-- Piktnaudžiavimo ribojimas (kviečia tik serveris).
create function public.check_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_count integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_key, 0));
  delete from public.rate_limit_events where created_at < now() - interval '1 day';
  select count(*) into v_count from public.rate_limit_events
   where key = p_key and created_at > now() - make_interval(secs => p_window_seconds);
  if v_count >= p_max then
    return false;
  end if;
  insert into public.rate_limit_events (key) values (p_key);
  return true;
end;
$$;

revoke execute on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

-- Serverio veiksmams, atliekamiems service_role vardu (pvz. paskyros
-- ištrynimas), kad istorijoje būtų nurodytas tikrasis vykdytojas.
create function public.log_activity_as(p_actor uuid, p_action text, p_entity_type text, p_entity_id text, p_summary text, p_details jsonb default '{}'::jsonb)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary, details)
  values (p_actor, p_action, p_entity_type, p_entity_id, coalesce(p_summary, ''), coalesce(p_details, '{}'::jsonb))
$$;

revoke execute on function public.log_activity_as(uuid, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.log_activity_as(uuid, text, text, text, text, jsonb) to service_role;
