-- Reseñas ya publicadas de un perfil (sin las que siguen a ciegas, aunque las haya escrito quien mira).
create or replace function public.resenas_publicas(perfil uuid)
returns setof public.resenas
language sql stable security definer set search_path = '' as $$
  select r.* from public.resenas r
  where r.destinatario_id = perfil and privado.resena_publica(r.proyecto_id, r.autor_id, r.creado)
  order by r.creado desc;
$$;
grant execute on function public.resenas_publicas(uuid) to anon, authenticated;
