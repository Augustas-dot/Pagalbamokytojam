-- =====================================================================
-- 5. Registracija vyksta per Supabase Auth (signUp) naršyklėje.
--    Taisyklės (ar registracija atvira, leidžiamas el. pašto domenas)
--    tikrinamos duomenų bazėje, todėl jų neįmanoma apeiti per API.
--    Serverio ribotuvas nebereikalingas – naudojami Supabase Auth limitai.
-- =====================================================================

drop function public.check_rate_limit(text, integer, integer);
drop function public.log_activity_as(uuid, text, text, text, text, jsonb);
drop table public.rate_limit_events;

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_first text := left(coalesce(nullif(btrim(meta ->> 'first_name'), ''), 'Naujas'), 60);
  v_last text := left(coalesce(nullif(btrim(meta ->> 'last_name'), ''), 'Narys'), 60);
  v_settings public.app_settings;
begin
  select * into v_settings from public.app_settings where id = 1;
  if not coalesce(v_settings.registration_open, false) then
    raise exception 'Registracija šiuo metu uždaryta.' using errcode = 'P0001';
  end if;
  if v_settings.allowed_email_domain <> ''
     and split_part(lower(new.email), '@', 2) <> v_settings.allowed_email_domain then
    raise exception 'Registruotis galima tik gimnazijos el. pašto adresu.' using errcode = 'P0001';
  end if;

  -- Vaidmuo ir būsena NIEKADA neimami iš metaduomenų.
  insert into public.profiles (id, first_name, last_name, email, class_name)
  values (new.id, v_first, v_last, lower(new.email), left(coalesce(btrim(meta ->> 'class_name'), ''), 12));

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary, details)
  values (null, 'member.registered', 'profile', new.id::text,
          'Nauja registracija: ' || v_first || ' ' || v_last,
          jsonb_build_object('email', lower(new.email)));
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Registracijos formai reikia žinoti tik, ar registracija atvira ir koks
-- domenas leidžiamas. Jokių kitų (vidinių) duomenų ši funkcija negrąžina.
create function public.registration_settings()
returns table (registration_open boolean, allowed_email_domain text)
language sql stable security definer set search_path = ''
as $$
  select registration_open, allowed_email_domain from public.app_settings where id = 1
$$;

revoke execute on function public.registration_settings() from public;
grant execute on function public.registration_settings() to anon, authenticated, service_role;
