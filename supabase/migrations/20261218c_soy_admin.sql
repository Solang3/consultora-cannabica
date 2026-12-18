-- Para que la página sepa si mostrar los controles de admin.
create or replace function public.soy_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.es_admin();
$$;
revoke execute on function public.soy_admin() from anon, public;
grant execute on function public.soy_admin() to authenticated;
