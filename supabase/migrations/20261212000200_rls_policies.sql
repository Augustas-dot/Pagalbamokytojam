-- =====================================================================
-- PAGALBA – prieigos teisės (Row Level Security) ir GRANT taisyklės
-- Principas: viskas uždrausta, kol aiškiai neleista.
-- =====================================================================

-- Anoniminiai naudotojai nemato jokių duomenų, išskyrus viešus nustatymus.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon, public;

-- Funkcijos, kurias gali kviesti prisijungę naudotojai.
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_active_member() to authenticated;
grant execute on function public.can_access_request(uuid) to authenticated;
grant execute on function public.vilnius_today() to authenticated;
grant execute on function public.status_label(public.request_status) to authenticated;
grant execute on function public.teacher_cancel_request(uuid, text) to authenticated;
grant execute on function public.teacher_accept_request(uuid, text) to authenticated;
grant execute on function public.teacher_request_changes(uuid, text, uuid) to authenticated;
grant execute on function public.mark_request_messages_read(uuid) to authenticated;
grant execute on function public.admin_set_account_status(uuid, public.account_status) to authenticated;

-- Vidinės funkcijos – tik serveriui.
revoke execute on function public.notify_user(uuid, text, text, text, uuid) from authenticated;
revoke execute on function public.notify_admins(text, text, text, uuid) from authenticated;
revoke execute on function public.log_activity(uuid, text, text, text, text) from authenticated;
revoke execute on function public.check_rate_limit(text, integer, integer) from authenticated;
revoke execute on function public.storage_object_meta(text, text) from authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
grant execute on function public.storage_object_meta(text, text) to service_role;

alter table public.app_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.requests enable row level security;
alter table public.request_files enable row level security;
alter table public.request_links enable row level security;
alter table public.messages enable row level security;
alter table public.internal_notes enable row level security;
alter table public.deliverables enable row level security;
alter table public.notifications enable row level security;
alter table public.request_activity enable row level security;
alter table public.invitations enable row level security;
alter table public.rate_limit_events enable row level security;

-- ---------------------------------------------------------------------
-- app_settings – vieša tik skaitymui (prekės ženklas prisijungimo puslapyje)
-- ---------------------------------------------------------------------
revoke all on public.app_settings from authenticated;
grant select on public.app_settings to anon, authenticated;
grant update (platform_name, tagline, logo_url, support_email, organization_name,
  allow_registration, require_approval, max_upload_mb, file_retention_days, request_prefix)
  on public.app_settings to authenticated;

create policy "settings_read_all" on public.app_settings
  for select to anon, authenticated using (true);

create policy "settings_admin_update" on public.app_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
revoke all on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, email_notifications) on public.profiles to authenticated;

create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- requests
-- ---------------------------------------------------------------------
revoke all on public.requests from authenticated;
grant select, delete on public.requests to authenticated;
grant insert (user_id, title, category, description, priority, due_date, event_date,
  event_start_time, event_end_time, event_location, form_data) on public.requests to authenticated;
grant update (title, description, status, priority, due_date, event_date,
  event_start_time, event_end_time, event_location) on public.requests to authenticated;

create policy "requests_select" on public.requests
  for select to authenticated
  using (public.is_admin() or (user_id = (select auth.uid()) and public.is_active_member()));

create policy "requests_insert_own" on public.requests
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active_member());

-- Mokytojai užklausų tiesiogiai nekeičia – tik per saugias funkcijas.
create policy "requests_admin_update" on public.requests
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "requests_admin_delete" on public.requests
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- request_files
-- ---------------------------------------------------------------------
revoke all on public.request_files from authenticated;
grant select, insert, delete on public.request_files to authenticated;

create policy "request_files_select" on public.request_files
  for select to authenticated
  using (public.can_access_request(request_id));

create policy "request_files_insert" on public.request_files
  for insert to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and public.can_access_request(request_id)
    and storage_path like (select auth.uid())::text || '/%'
    and (file_category <> 'original' or public.is_admin()
         or exists (select 1 from public.requests r
                    where r.id = request_id and r.created_at > now() - interval '10 minutes'))
  );

create policy "request_files_admin_delete" on public.request_files
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- request_links
-- ---------------------------------------------------------------------
revoke all on public.request_links from authenticated;
grant select, insert, delete on public.request_links to authenticated;

create policy "request_links_select" on public.request_links
  for select to authenticated
  using (public.can_access_request(request_id));

create policy "request_links_insert" on public.request_links
  for insert to authenticated
  with check (created_by = (select auth.uid()) and public.can_access_request(request_id));

create policy "request_links_admin_delete" on public.request_links
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- messages
-- ---------------------------------------------------------------------
revoke all on public.messages from authenticated;
grant select on public.messages to authenticated;
grant insert (request_id, sender_id, message) on public.messages to authenticated;

create policy "messages_select" on public.messages
  for select to authenticated
  using (public.can_access_request(request_id));

create policy "messages_insert" on public.messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and kind = 'message'
    and public.can_access_request(request_id)
  );

-- ---------------------------------------------------------------------
-- internal_notes – tik administratoriui
-- ---------------------------------------------------------------------
revoke all on public.internal_notes from authenticated;
grant select, insert, update, delete on public.internal_notes to authenticated;

create policy "internal_notes_admin_all" on public.internal_notes
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin() and admin_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- deliverables
-- ---------------------------------------------------------------------
revoke all on public.deliverables from authenticated;
grant select, insert, delete on public.deliverables to authenticated;

create policy "deliverables_select" on public.deliverables
  for select to authenticated
  using (public.can_access_request(request_id));

create policy "deliverables_admin_insert" on public.deliverables
  for insert to authenticated
  with check (public.is_admin() and uploaded_by = (select auth.uid()));

create policy "deliverables_admin_delete" on public.deliverables
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- notifications – tik savo
-- ---------------------------------------------------------------------
revoke all on public.notifications from authenticated;
grant select, delete on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;

create policy "notifications_select_own" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));

create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "notifications_delete_own" on public.notifications
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- request_activity – mokytojas mato tik viešus įrašus
-- ---------------------------------------------------------------------
revoke all on public.request_activity from authenticated;
grant select on public.request_activity to authenticated;

create policy "activity_select" on public.request_activity
  for select to authenticated
  using (
    public.is_admin()
    or (visibility = 'public' and public.can_access_request(request_id))
  );

-- ---------------------------------------------------------------------
-- invitations ir rate_limit_events – tik serveris (service role)
-- ---------------------------------------------------------------------
revoke all on public.invitations from authenticated;
grant select on public.invitations to authenticated;

create policy "invitations_admin_select" on public.invitations
  for select to authenticated using (public.is_admin());

revoke all on public.rate_limit_events from authenticated;

-- ---------------------------------------------------------------------
-- Realaus laiko pranešimai (Supabase Realtime taiko RLS taisykles)
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.notifications;
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
