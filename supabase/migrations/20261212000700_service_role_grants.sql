-- =====================================================================
-- PAGALBA – serverio (service_role) teisės
-- ---------------------------------------------------------------------
-- Nauji Supabase debesies projektai nebesuteikia numatytųjų lentelių
-- teisių anon / authenticated / service_role (lokalus Supabase jas vis dar
-- suteikia). Naudotojų teisės (authenticated, anon) jau nustatytos
-- aiškiai 20261212000200_rls_policies.sql, tačiau serverio raktas
-- (service_role) liko be teisių – neveikė pakvietimai, registracija per
-- pakvietimą, el. laiškų siuntimas, priežiūra ir piktnaudžiavimo ribojimas.
--
-- service_role naudojamas TIK serveryje (SUPABASE_SECRET_KEY) ir apeina RLS,
-- todėl jam suteikiamos visos duomenų teisės. Naudotojų teisės nekeičiamos.
-- =====================================================================

grant usage on schema public to service_role;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select, update on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Ateityje sukurtiems objektams (migracijos vykdomos kaip postgres).
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges for role postgres in schema public
  grant usage, select, update on sequences to service_role;
alter default privileges for role postgres in schema public
  grant execute on functions to service_role;
