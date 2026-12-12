-- GoTrue (auth.admin.createUser) įrašo app_metadata atskiru UPDATE jau po
-- INSERT, todėl handle_new_user ne visada mato initial_status. Šis trigeris
-- pritaiko pradinę būseną, kai initial_status atsiranda pirmą kartą.
-- app_metadata gali keisti tik serveris (service role), ne naudotojas.
create or replace function public.handle_user_initial_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.raw_app_meta_data ->> 'initial_status') in ('active', 'pending')
     and (old.raw_app_meta_data ->> 'initial_status') is null then
    update public.profiles
       set account_status = (new.raw_app_meta_data ->> 'initial_status')::public.account_status
     where id = new.id and role = 'teacher';
  end if;
  return new;
end;
$$;

revoke execute on function public.handle_user_initial_status() from public, anon, authenticated;

create trigger on_auth_user_initial_status
  after update of raw_app_meta_data on auth.users
  for each row execute function public.handle_user_initial_status();
