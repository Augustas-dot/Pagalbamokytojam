-- =====================================================================
-- PAGALBA – suplanuoti darbai
-- Priminimai apie artėjančius renginius (pg_cron, kasdien ~8:00 Lietuvos laiku).
-- =====================================================================

create or replace function public.send_event_reminders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req record;
  v_count integer := 0;
begin
  for v_req in
    select r.*
    from public.requests r
    where r.event_date is not null
      and r.event_date between public.vilnius_today() and public.vilnius_today() + 2
      and r.status not in ('cancelled', 'completed')
      and r.event_reminder_sent_at is null
    for update skip locked
  loop
    perform public.notify_user(
      v_req.user_id, 'event_upcoming', 'Artėja renginio data',
      v_req.request_number || ' · ' || v_req.title || ' · ' || to_char(v_req.event_date, 'YYYY-MM-DD'),
      v_req.id);

    insert into public.notifications (user_id, type, title, content, related_request_id)
    select p.id, 'event_upcoming', 'Artėja renginys: ' || left(v_req.title, 150),
      v_req.request_number || ' · ' || to_char(v_req.event_date, 'YYYY-MM-DD'), v_req.id
    from public.profiles p
    where p.role = 'admin' and p.account_status = 'active';

    update public.requests set event_reminder_sent_at = now() where id = v_req.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

revoke execute on function public.send_event_reminders() from public, anon, authenticated;
grant execute on function public.send_event_reminders() to service_role;

-- pg_cron gali būti neprieinamas kai kuriose aplinkose – tuomet priminimus
-- galima paleisti per /api/cron/maintenance maršrutą (žr. README).
do $$
begin
  begin
    create extension if not exists pg_cron with schema pg_catalog;
  exception when others then
    raise notice 'pg_cron neprieinamas: %', sqlerrm;
    return;
  end;

  perform cron.schedule('pagalba-event-reminders', '0 6 * * *', 'select public.send_event_reminders();');
end;
$$;
