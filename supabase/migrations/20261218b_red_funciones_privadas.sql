-- Las funciones auxiliares de las reglas no se exponen en la API.
create schema if not exists privado;
grant usage on schema privado to anon, authenticated;
alter function public.es_admin() set schema privado;
alter function public.es_cliente_de(uuid) set schema privado;
alter function public.resena_publica(uuid, uuid, timestamptz) set schema privado;
alter function public.puede_resenar(uuid, uuid) set schema privado;

create or replace function public.proteger_verificado() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.verificado is distinct from old.verificado and not privado.es_admin() then
    new.verificado := old.verificado;
  end if;
  return new;
end $$;

create or replace function public.responder_resena(resena uuid, texto text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.resenas r set respuesta = responder_resena.texto
  where r.id = responder_resena.resena and r.destinatario_id = (select auth.uid()) and r.respuesta is null
    and privado.resena_publica(r.proyecto_id, r.autor_id, r.creado);
  if not found then raise exception 'No podés responder esta reseña'; end if;
end $$;

create or replace view public.reputacion with (security_invoker = on) as
select p.id as perfil_id,
  count(r.id)::int as cantidad,
  round(avg((r.calidad + r.plazos + r.comunicacion) / 3.0), 2)::float as nota,
  round(avg(r.calidad), 2)::float as calidad,
  round(avg(r.plazos), 2)::float as plazos,
  round(avg(r.comunicacion), 2)::float as comunicacion,
  (select count(*)::int from public.proyectos pr where pr.profesional_id = p.id and pr.estado = 'cerrado') as proyectos
from public.perfiles p
left join public.resenas r on r.destinatario_id = p.id and privado.resena_publica(r.proyecto_id, r.autor_id, r.creado)
group by p.id;

-- admins solo se lee y escribe desde el panel de Supabase.
create policy "nadie desde la API" on public.admins for select using (false);
