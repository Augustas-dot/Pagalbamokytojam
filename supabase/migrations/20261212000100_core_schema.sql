-- =====================================================================
-- PAGALBA – pagrindinė duomenų bazės schema
-- Lentelės, tipai, indeksai, pagalbinės funkcijos ir trigeriai.
-- Prieigos taisyklės (RLS) – atskiroje migracijoje.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Tipai
-- ---------------------------------------------------------------------
create type public.user_role as enum ('teacher', 'admin');

create type public.account_status as enum ('active', 'pending', 'suspended');

create type public.request_category as enum (
  'music',      -- Muzikos redagavimas
  'event',      -- Renginių techninis aptarnavimas
  'computer',   -- Pagalba su kompiuteriu
  'software',   -- Programos ir skaitmeniniai įrankiai
  'documents',  -- Dokumentai ir prezentacijos
  'other'       -- Kita užklausa
);

create type public.request_status as enum (
  'new',              -- Nauja
  'reviewing',        -- Peržiūrima
  'needs_info',       -- Reikia patikslinimo
  'approved',         -- Patvirtinta
  'in_progress',      -- Vykdoma
  'awaiting_teacher', -- Laukiama mokytojo atsakymo
  'ready_for_review', -- Paruošta peržiūrai
  'completed',        -- Atlikta
  'cancelled'         -- Atšaukta
);

create type public.request_priority as enum ('low', 'normal', 'high', 'urgent');

-- ---------------------------------------------------------------------
-- Bendros pagalbinės funkcijos
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Šiandienos data Lietuvos laiku.
create or replace function public.vilnius_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Europe/Vilnius')::date;
$$;

-- ---------------------------------------------------------------------
-- Platformos nustatymai (viena eilutė)
-- ---------------------------------------------------------------------
create table public.app_settings (
  id smallint primary key default 1 check (id = 1),
  platform_name text not null default 'PAGALBA' check (char_length(platform_name) between 1 and 60),
  tagline text not null default 'Visa reikalinga pagalba mokytojams – vienoje vietoje.'
    check (char_length(tagline) <= 160),
  logo_url text check (logo_url is null or logo_url ~ '^https://'),
  support_email text check (support_email is null or support_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  organization_name text check (organization_name is null or char_length(organization_name) <= 160),
  allow_registration boolean not null default false,
  require_approval boolean not null default true,
  max_upload_mb integer not null default 200 check (max_upload_mb between 1 and 5000),
  file_retention_days integer check (file_retention_days is null or file_retention_days between 30 and 3650),
  request_prefix text not null default 'PG' check (request_prefix ~ '^[A-Z]{1,6}$'),
  updated_at timestamptz not null default now()
);

comment on table public.app_settings is
  'Platformos nustatymai: pavadinimas, prekės ženklas, registracijos režimas, failų ribos.';

insert into public.app_settings (id) values (1);

create trigger app_settings_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Naudotojų profiliai
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text not null,
  role public.user_role not null default 'teacher',
  account_status public.account_status not null default 'active',
  email_notifications boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Naudotojų profiliai. Rolė nustatoma tik serverio pusėje (service role) – niekada per viešą registraciją.';

create index profiles_role_idx on public.profiles (role);
create unique index profiles_email_idx on public.profiles (lower(email));

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Rolės ir būsenos patikra (naudojama RLS taisyklėse).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and account_status = 'active'
  );
$$;

create or replace function public.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and account_status = 'active'
  );
$$;

-- Naujas Auth naudotojas -> profilis. Rolė VISADA 'teacher'.
-- Pradinė būsena gali būti nurodyta tik app_metadata (ją keisti gali tik service role).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_status public.account_status := 'active';
begin
  v_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if v_name is null then
    v_name := split_part(new.email, '@', 1);
  end if;

  if (new.raw_app_meta_data ->> 'initial_status') in ('active', 'pending') then
    v_status := (new.raw_app_meta_data ->> 'initial_status')::public.account_status;
  end if;

  insert into public.profiles (id, full_name, email, role, account_status)
  values (new.id, left(v_name, 120), lower(new.email), 'teacher', v_status);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = lower(new.email) where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- Papildoma apsauga: rolę ir paskyros būseną gali keisti tik service role
-- arba aktyvus administratorius (per saugias funkcijas).
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.role is distinct from old.role
      or new.account_status is distinct from old.account_status
      or new.email is distinct from old.email
      or new.id is distinct from old.id)
     and coalesce(current_setting('request.jwt.claims', true)::jsonb ->> 'role', '') = 'authenticated'
     and not public.is_admin() then
    raise exception 'Neleidžiama keisti šių profilio laukų' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- ---------------------------------------------------------------------
-- Užklausos
-- ---------------------------------------------------------------------
create sequence public.request_number_seq;

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  request_number text not null unique default '', -- nustatoma trigeryje
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 150),
  category public.request_category not null,
  description text not null default '' check (char_length(description) <= 10000),
  status public.request_status not null default 'new',
  priority public.request_priority not null default 'normal',
  due_date date,
  event_date date,
  event_start_time time,
  event_end_time time,
  event_location text check (event_location is null or char_length(event_location) <= 300),
  form_data jsonb not null default '{}'::jsonb
    check (jsonb_typeof(form_data) = 'object' and pg_column_size(form_data) < 65536),
  event_reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  cancelled_at timestamptz
);

comment on table public.requests is
  'Mokytojų užklausos. Pagrindinės savybės normalizuotos, kategorijai specifiniai duomenys – form_data (JSONB).';
comment on column public.requests.form_data is
  'Struktūrizuoti kategorijos formos duomenys (žr. src/lib/requests/schemas.ts).';

create index requests_user_created_idx on public.requests (user_id, created_at desc);
create index requests_status_idx on public.requests (status);
create index requests_category_idx on public.requests (category);
create index requests_created_idx on public.requests (created_at desc);
create index requests_due_date_idx on public.requests (due_date) where due_date is not null;
create index requests_event_date_idx on public.requests (event_date) where event_date is not null;

-- ---------------------------------------------------------------------
-- Pranešimai (susirašinėjimas)
-- ---------------------------------------------------------------------
create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  uploaded_by uuid references public.profiles (id) on delete set null,
  file_name text not null check (char_length(file_name) between 1 and 255),
  storage_path text not null unique,
  file_type text not null default 'application/octet-stream',
  file_size bigint not null default 0 check (file_size >= 0),
  version_number integer not null check (version_number between 1 and 99),
  is_final boolean not null default false,
  description text check (description is null or char_length(description) <= 2000),
  created_at timestamptz not null default now()
);

comment on table public.deliverables is
  'Administratoriaus įkelti rezultatai. Versijos kaupiamos – nauja versija nieko neištrina.';

create index deliverables_request_idx on public.deliverables (request_id, version_number desc, created_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  kind text not null default 'message' check (kind in ('message', 'revision_request', 'acceptance', 'cancellation')),
  message text not null check (char_length(message) between 1 and 5000),
  deliverable_id uuid references public.deliverables (id) on delete set null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index messages_request_idx on public.messages (request_id, created_at);
create index messages_unread_idx on public.messages (request_id) where read_at is null;

-- ---------------------------------------------------------------------
-- Failai ir nuorodos
-- ---------------------------------------------------------------------
create table public.request_files (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  message_id uuid references public.messages (id) on delete set null,
  uploaded_by uuid references public.profiles (id) on delete set null,
  file_name text not null check (char_length(file_name) between 1 and 255),
  storage_path text not null unique,
  file_type text not null default 'application/octet-stream',
  file_size bigint not null default 0 check (file_size >= 0),
  file_category text not null default 'original' check (file_category in ('original', 'additional', 'message')),
  description text check (description is null or char_length(description) <= 1000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

comment on table public.request_files is
  'Mokytojų (ir administratoriaus žinučių) failai. Saugomi privačiame „request-files“ segmente.';

create index request_files_request_idx on public.request_files (request_id, sort_order, created_at);
create index request_files_message_idx on public.request_files (message_id) where message_id is not null;

create table public.request_links (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  url text not null check (char_length(url) <= 2000 and url ~* '^https?://[^\s]+$'),
  label text check (label is null or char_length(label) <= 200),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index request_links_request_idx on public.request_links (request_id, created_at);

-- ---------------------------------------------------------------------
-- Vidinės pastabos (tik administratoriui)
-- ---------------------------------------------------------------------
create table public.internal_notes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  admin_id uuid references public.profiles (id) on delete set null,
  note text not null check (char_length(note) between 1 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index internal_notes_request_idx on public.internal_notes (request_id, created_at desc);

create trigger internal_notes_updated_at
  before update on public.internal_notes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Platformos pranešimai
-- ---------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null check (char_length(title) <= 200),
  content text not null default '' check (char_length(content) <= 1000),
  related_request_id uuid references public.requests (id) on delete cascade,
  is_read boolean not null default false,
  emailed_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where not is_read;
create index notifications_email_queue_idx on public.notifications (created_at) where emailed_at is null;

-- ---------------------------------------------------------------------
-- Veiksmų istorija
-- ---------------------------------------------------------------------
create table public.request_activity (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  old_value text,
  new_value text,
  visibility text not null default 'public' check (visibility in ('public', 'internal')),
  created_at timestamptz not null default now()
);

comment on column public.request_activity.visibility is
  'public – matoma mokytojui; internal – tik administratoriui.';

create index request_activity_request_idx on public.request_activity (request_id, created_at desc);

-- ---------------------------------------------------------------------
-- Pakvietimai
-- ---------------------------------------------------------------------
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  full_name text not null check (char_length(full_name) between 1 and 120),
  token_hash text not null unique,
  invited_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_user_id uuid references public.profiles (id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.invitations is
  'Mokytojų pakvietimai. Saugoma tik žetono SHA-256 maiša, ne pats žetonas.';

create index invitations_email_idx on public.invitations (lower(email));

-- ---------------------------------------------------------------------
-- Piktnaudžiavimo ribojimas
-- ---------------------------------------------------------------------
create table public.rate_limit_events (
  id bigint generated always as identity primary key,
  key text not null,
  created_at timestamptz not null default now()
);

create index rate_limit_events_key_idx on public.rate_limit_events (key, created_at desc);

-- Grąžina true, jei veiksmas leidžiamas (ir užregistruoja jį).
create or replace function public.check_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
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

-- ---------------------------------------------------------------------
-- Prieigos pagalbininkas
-- ---------------------------------------------------------------------
create or replace function public.can_access_request(p_request_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin()
    or exists (
      select 1 from public.requests r
      where r.id = p_request_id
        and r.user_id = (select auth.uid())
        and public.is_active_member()
    );
$$;

-- ---------------------------------------------------------------------
-- Pranešimų kūrimas
-- ---------------------------------------------------------------------
create or replace function public.notify_user(
  p_user_id uuid, p_type text, p_title text, p_content text, p_request_id uuid
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, type, title, content, related_request_id)
  values (p_user_id, p_type, left(p_title, 200), left(coalesce(p_content, ''), 1000), p_request_id);
$$;

create or replace function public.notify_admins(
  p_type text, p_title text, p_content text, p_request_id uuid
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, type, title, content, related_request_id)
  select p.id, p_type, left(p_title, 200), left(coalesce(p_content, ''), 1000), p_request_id
  from public.profiles p
  where p.role = 'admin' and p.account_status = 'active'
    and p.id is distinct from (select auth.uid());
$$;

create or replace function public.log_activity(
  p_request_id uuid, p_action text, p_old text, p_new text, p_visibility text default 'public'
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.request_activity (request_id, actor_id, action, old_value, new_value, visibility)
  values (p_request_id, (select auth.uid()), p_action, p_old, p_new, p_visibility);
$$;

create or replace function public.status_label(p_status public.request_status)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_status
    when 'new' then 'Nauja'
    when 'reviewing' then 'Peržiūrima'
    when 'needs_info' then 'Reikia patikslinimo'
    when 'approved' then 'Patvirtinta'
    when 'in_progress' then 'Vykdoma'
    when 'awaiting_teacher' then 'Laukiama mokytojo atsakymo'
    when 'ready_for_review' then 'Paruošta peržiūrai'
    when 'completed' then 'Atlikta'
    when 'cancelled' then 'Atšaukta'
  end;
$$;

-- ---------------------------------------------------------------------
-- Užklausų trigeriai
-- ---------------------------------------------------------------------
create or replace function public.requests_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prefix text;
begin
  select request_prefix into v_prefix from public.app_settings where id = 1;

  new.request_number := coalesce(v_prefix, 'PG') || '-'
    || to_char(now() at time zone 'Europe/Vilnius', 'YYYY') || '-'
    || lpad(nextval('public.request_number_seq')::text, 4, '0');

  -- Ne administratoriams – serverio pusėje priverstinės reikšmės.
  if not public.is_admin() then
    new.status := 'new';
    new.completed_at := null;
    new.cancelled_at := null;
    new.event_reminder_sent_at := null;
    if new.priority not in ('normal', 'high') then
      new.priority := 'normal';
    end if;
  end if;

  new.created_at := now();
  new.updated_at := now();
  return new;
end;
$$;

create trigger requests_before_insert
  before insert on public.requests
  for each row execute function public.requests_before_insert();

create or replace function public.requests_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Nekeičiami laukai.
  new.id := old.id;
  new.request_number := old.request_number;
  new.user_id := old.user_id;
  new.created_at := old.created_at;
  new.updated_at := now();

  if new.status is distinct from old.status then
    new.completed_at := case when new.status = 'completed' then now() else null end;
    new.cancelled_at := case when new.status = 'cancelled' then now() else null end;
  end if;

  if new.event_date is distinct from old.event_date then
    new.event_reminder_sent_at := null;
  end if;
  return new;
end;
$$;

create trigger requests_before_update
  before update on public.requests
  for each row execute function public.requests_before_update();

create or replace function public.requests_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_teacher text;
begin
  select full_name into v_teacher from public.profiles where id = new.user_id;

  insert into public.request_activity (request_id, actor_id, action, new_value)
  values (new.id, (select auth.uid()), 'created', 'new');

  perform public.notify_user(
    new.user_id, 'request_submitted', 'Užklausa sėkmingai pateikta',
    new.request_number || ' · ' || new.title, new.id);

  perform public.notify_admins(
    'request_new', 'Nauja užklausa: ' || new.title,
    new.request_number || ' · ' || coalesce(v_teacher, ''), new.id);
  return new;
end;
$$;

create trigger requests_after_insert
  after insert on public.requests
  for each row execute function public.requests_after_insert();

create or replace function public.requests_after_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_title text;
begin
  if new.status is distinct from old.status then
    insert into public.request_activity (request_id, actor_id, action, old_value, new_value)
    values (new.id, v_actor, 'status_changed', old.status::text, new.status::text);

    if v_actor is distinct from new.user_id then
      v_title := case new.status
        when 'reviewing' then 'Užklausa pradėta peržiūrėti'
        when 'needs_info' then 'Reikia papildomos informacijos'
        when 'approved' then 'Užklausa patvirtinta'
        when 'in_progress' then 'Užklausa pradėta vykdyti'
        when 'awaiting_teacher' then 'Laukiama jūsų atsakymo'
        when 'ready_for_review' then 'Reikia peržiūrėti rezultatą'
        when 'completed' then 'Užklausa pažymėta kaip atlikta'
        when 'cancelled' then 'Užklausa atšaukta'
        else 'Pasikeitė užklausos būsena'
      end;
      perform public.notify_user(
        new.user_id, 'status_' || new.status::text, v_title,
        new.request_number || ' · ' || new.title, new.id);
    end if;
  end if;

  if new.priority is distinct from old.priority then
    insert into public.request_activity (request_id, actor_id, action, old_value, new_value, visibility)
    values (new.id, v_actor, 'priority_changed', old.priority::text, new.priority::text, 'internal');
  end if;

  if new.due_date is distinct from old.due_date then
    insert into public.request_activity (request_id, actor_id, action, old_value, new_value)
    values (new.id, v_actor, 'due_date_changed', old.due_date::text, new.due_date::text);
  end if;

  if new.event_date is distinct from old.event_date then
    insert into public.request_activity (request_id, actor_id, action, old_value, new_value)
    values (new.id, v_actor, 'event_date_changed', old.event_date::text, new.event_date::text);
  end if;
  return new;
end;
$$;

create trigger requests_after_update
  after update on public.requests
  for each row execute function public.requests_after_update();

-- ---------------------------------------------------------------------
-- Žinučių trigeriai
-- ---------------------------------------------------------------------
create or replace function public.messages_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req public.requests;
  v_sender_is_owner boolean;
begin
  select * into v_req from public.requests where id = new.request_id;
  v_sender_is_owner := new.sender_id = v_req.user_id;

  if new.kind <> 'message' then
    return new; -- specialios žinutės apdorojamos jas kuriančiose funkcijose
  end if;

  if v_sender_is_owner then
    perform public.notify_admins(
      'message_new', 'Nauja mokytojo žinutė',
      v_req.request_number || ' · ' || left(new.message, 140), v_req.id);

    -- Mokytojas atsakė į patikslinimo prašymą – užklausa grįžta administratoriui.
    if v_req.status = 'needs_info' then
      update public.requests set status = 'reviewing' where id = v_req.id;
    elsif v_req.status = 'awaiting_teacher' then
      update public.requests set status = 'in_progress' where id = v_req.id;
    end if;
  else
    perform public.notify_user(
      v_req.user_id, 'message_new', 'Administratorius atsakė į žinutę',
      v_req.request_number || ' · ' || left(new.message, 140), v_req.id);
  end if;
  return new;
end;
$$;

create trigger messages_after_insert
  after insert on public.messages
  for each row execute function public.messages_after_insert();

-- ---------------------------------------------------------------------
-- Rezultatų, failų ir nuorodų trigeriai
-- ---------------------------------------------------------------------
create or replace function public.deliverables_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req public.requests;
  v_label text;
begin
  select * into v_req from public.requests where id = new.request_id;
  v_label := case when new.is_final then 'Final' else 'V' || new.version_number end;

  insert into public.request_activity (request_id, actor_id, action, new_value)
  values (new.request_id, (select auth.uid()), 'deliverable_uploaded', v_label || ': ' || new.file_name);

  perform public.notify_user(
    v_req.user_id, 'deliverable_uploaded',
    case when new.is_final then 'Įkeltas galutinis failas' else 'Įkelta nauja rezultato versija (' || v_label || ')' end,
    v_req.request_number || ' · ' || new.file_name, v_req.id);
  return new;
end;
$$;

create trigger deliverables_after_insert
  after insert on public.deliverables
  for each row execute function public.deliverables_after_insert();

create or replace function public.request_files_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req public.requests;
begin
  if new.file_category = 'additional' then
    select * into v_req from public.requests where id = new.request_id;
    insert into public.request_activity (request_id, actor_id, action, new_value)
    values (new.request_id, (select auth.uid()), 'file_added', new.file_name);
    if new.uploaded_by = v_req.user_id then
      perform public.notify_admins('file_added', 'Mokytojas pridėjo failą',
        v_req.request_number || ' · ' || new.file_name, v_req.id);
    end if;
  end if;
  return new;
end;
$$;

create trigger request_files_after_insert
  after insert on public.request_files
  for each row execute function public.request_files_after_insert();

create or replace function public.request_links_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req public.requests;
begin
  select * into v_req from public.requests where id = new.request_id;
  -- Nuorodos, pridėtos pateikiant užklausą, neregistruojamos atskirai.
  if new.created_at > v_req.created_at + interval '1 minute' then
    insert into public.request_activity (request_id, actor_id, action, new_value)
    values (new.request_id, (select auth.uid()), 'link_added', coalesce(new.label, new.url));
    if new.created_by = v_req.user_id then
      perform public.notify_admins('link_added', 'Mokytojas pridėjo nuorodą',
        v_req.request_number || ' · ' || coalesce(new.label, new.url), v_req.id);
    end if;
  end if;
  return new;
end;
$$;

create trigger request_links_after_insert
  after insert on public.request_links
  for each row execute function public.request_links_after_insert();

create or replace function public.internal_notes_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.request_activity (request_id, actor_id, action, visibility)
  values (new.request_id, (select auth.uid()), 'note_added', 'internal');
  return new;
end;
$$;

create trigger internal_notes_after_insert
  after insert on public.internal_notes
  for each row execute function public.internal_notes_after_insert();

-- ---------------------------------------------------------------------
-- Mokytojo veiksmai (saugios funkcijos)
-- ---------------------------------------------------------------------

-- Atšaukti savo užklausą (kol darbas dar nepradėtas ar laukiama mokytojo).
create or replace function public.teacher_cancel_request(p_request_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req public.requests;
begin
  select * into v_req from public.requests where id = p_request_id for update;
  if v_req.id is null or v_req.user_id <> (select auth.uid()) or not public.is_active_member() then
    raise exception 'Užklausa nerasta' using errcode = 'P0002';
  end if;
  if v_req.status not in ('new', 'reviewing', 'needs_info', 'approved', 'awaiting_teacher') then
    raise exception 'Šios užklausos atšaukti nebegalima' using errcode = '22023';
  end if;

  update public.requests set status = 'cancelled' where id = p_request_id;

  if nullif(trim(coalesce(p_reason, '')), '') is not null then
    insert into public.messages (request_id, sender_id, kind, message)
    values (p_request_id, (select auth.uid()), 'cancellation', left(trim(p_reason), 5000));
  end if;

  perform public.notify_admins('request_cancelled', 'Mokytojas atšaukė užklausą',
    v_req.request_number || ' · ' || v_req.title, v_req.id);
end;
$$;

-- Patvirtinti, kad darbas atliktas ir tinkamas.
create or replace function public.teacher_accept_request(p_request_id uuid, p_comment text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req public.requests;
begin
  select * into v_req from public.requests where id = p_request_id for update;
  if v_req.id is null or v_req.user_id <> (select auth.uid()) or not public.is_active_member() then
    raise exception 'Užklausa nerasta' using errcode = 'P0002';
  end if;
  if v_req.status not in ('ready_for_review', 'in_progress', 'approved') then
    raise exception 'Šios užklausos patvirtinti negalima' using errcode = '22023';
  end if;
  if not exists (select 1 from public.deliverables where request_id = p_request_id) then
    raise exception 'Rezultatų dar nėra' using errcode = '22023';
  end if;

  update public.requests set status = 'completed' where id = p_request_id;

  insert into public.messages (request_id, sender_id, kind, message)
  values (p_request_id, (select auth.uid()), 'acceptance',
    coalesce(nullif(left(trim(coalesce(p_comment, '')), 5000), ''), 'Darbas atliktas ir tinkamas. Ačiū!'));

  perform public.notify_admins('request_accepted', 'Mokytojas patvirtino rezultatą',
    v_req.request_number || ' · ' || v_req.title, v_req.id);
end;
$$;

-- Paprašyti pakeitimų (susiejama su konkrečia rezultato versija, jei nurodyta).
create or replace function public.teacher_request_changes(
  p_request_id uuid, p_comment text, p_deliverable_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req public.requests;
begin
  select * into v_req from public.requests where id = p_request_id for update;
  if v_req.id is null or v_req.user_id <> (select auth.uid()) or not public.is_active_member() then
    raise exception 'Užklausa nerasta' using errcode = 'P0002';
  end if;
  if nullif(trim(coalesce(p_comment, '')), '') is null then
    raise exception 'Aprašykite, ką reikėtų pakeisti' using errcode = '22023';
  end if;
  if not exists (select 1 from public.deliverables where request_id = p_request_id) then
    raise exception 'Rezultatų dar nėra' using errcode = '22023';
  end if;
  if p_deliverable_id is not null and not exists (
    select 1 from public.deliverables where id = p_deliverable_id and request_id = p_request_id
  ) then
    raise exception 'Versija nerasta' using errcode = 'P0002';
  end if;
  if v_req.status = 'cancelled' then
    raise exception 'Užklausa atšaukta' using errcode = '22023';
  end if;

  insert into public.messages (request_id, sender_id, kind, message, deliverable_id)
  values (p_request_id, (select auth.uid()), 'revision_request', left(trim(p_comment), 5000), p_deliverable_id);

  insert into public.request_activity (request_id, actor_id, action, new_value)
  values (p_request_id, (select auth.uid()), 'revision_requested', left(trim(p_comment), 200));

  if v_req.status <> 'in_progress' then
    update public.requests set status = 'in_progress' where id = p_request_id;
  end if;

  perform public.notify_admins('revision_requested', 'Mokytojas prašo pakeitimų',
    v_req.request_number || ' · ' || left(trim(p_comment), 140), v_req.id);
end;
$$;

-- Pažymėti užklausos žinutes kaip perskaitytas (tik kito asmens).
create or replace function public.mark_request_messages_read(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_access_request(p_request_id) then
    raise exception 'Užklausa nerasta' using errcode = 'P0002';
  end if;

  if public.is_admin() then
    -- Administratorius perskaitė mokytojo žinutes.
    update public.messages m set read_at = now()
    from public.requests r
    where m.request_id = p_request_id and r.id = m.request_id
      and m.read_at is null and m.sender_id is not distinct from r.user_id;
  else
    update public.messages set read_at = now()
    where request_id = p_request_id and read_at is null
      and sender_id is distinct from (select auth.uid());
  end if;

  update public.notifications set is_read = true
  where user_id = (select auth.uid()) and related_request_id = p_request_id
    and type in ('message_new') and not is_read;
end;
$$;

-- Administratorius keičia paskyros būseną.
create or replace function public.admin_set_account_status(p_user_id uuid, p_status public.account_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Neleidžiama' using errcode = '42501';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'Negalite pakeisti savo paskyros būsenos' using errcode = '22023';
  end if;
  update public.profiles set account_status = p_status
  where id = p_user_id and role = 'teacher';
  if not found then
    raise exception 'Mokytojas nerastas' using errcode = 'P0002';
  end if;
end;
$$;

-- Saugyklos objekto metaduomenys (naudoja tik serveris su service role).
create or replace function public.storage_object_meta(p_bucket text, p_path text)
returns table (owner_id text, size bigint, mimetype text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.owner_id, (o.metadata ->> 'size')::bigint, o.metadata ->> 'mimetype'
  from storage.objects o
  where o.bucket_id = p_bucket and o.name = p_path;
$$;
