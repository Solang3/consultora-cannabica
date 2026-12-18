-- La Red de 12/12: perfiles, proyectos, postulaciones y reseñas.

create type public.tipo_perfil as enum ('cliente', 'profesional');
create type public.estado_proyecto as enum ('abierto', 'en_curso', 'cerrado', 'cancelado');
create type public.estado_postulacion as enum ('enviada', 'aceptada', 'rechazada');

-- Quién administra la red (verifica perfiles). Se carga a mano desde el panel de Supabase.
create table public.admins (user_id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

create table public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  slug text unique not null check (slug ~ '^[a-z0-9-]{3,60}$'),
  tipo public.tipo_perfil not null default 'cliente',
  nombre text not null check (char_length(nombre) between 2 and 80),
  rol text check (char_length(rol) <= 80),
  zona text check (char_length(zona) <= 80),
  bio text check (char_length(bio) <= 1200),
  especialidades text[] not null default '{}',
  anios int check (anios between 0 and 60),
  enlace text check (enlace ~ '^https://'),
  disponible boolean not null default true,
  verificado boolean not null default false,
  creado timestamptz not null default now()
);
alter table public.perfiles enable row level security;
create policy "perfiles visibles" on public.perfiles for select using (true);
create policy "crear el propio" on public.perfiles for insert to authenticated
  with check (id = (select auth.uid()) and verificado = false);
create policy "editar el propio" on public.perfiles for update to authenticated
  using (id = (select auth.uid()) or (select public.es_admin()))
  with check (id = (select auth.uid()) or (select public.es_admin()));

-- Solo un admin cambia «verificado».
create or replace function public.proteger_verificado() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.verificado is distinct from old.verificado and not public.es_admin() then
    new.verificado := old.verificado;
  end if;
  return new;
end $$;
create trigger proteger_verificado before update on public.perfiles
  for each row execute function public.proteger_verificado();

create table public.experiencias (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles on delete cascade,
  titulo text not null check (char_length(titulo) <= 120),
  lugar text check (char_length(lugar) <= 120),
  periodo text check (char_length(periodo) <= 40),
  orden int not null default 0
);
create index on public.experiencias (perfil_id);
alter table public.experiencias enable row level security;
create policy "experiencias visibles" on public.experiencias for select using (true);
create policy "experiencias propias" on public.experiencias for all to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));

create table public.proyectos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.perfiles on delete cascade,
  profesional_id uuid references public.perfiles on delete set null,
  titulo text not null check (char_length(titulo) between 5 and 120),
  descripcion text not null check (char_length(descripcion) between 20 and 3000),
  busca text[] not null default '{}',
  zona text check (char_length(zona) <= 80),
  escala text check (char_length(escala) <= 120),
  plazo text check (char_length(plazo) <= 80),
  presupuesto text check (char_length(presupuesto) <= 80),
  estado public.estado_proyecto not null default 'abierto',
  creado timestamptz not null default now(),
  cerrado timestamptz
);
create index on public.proyectos (cliente_id);
create index on public.proyectos (profesional_id);
create index on public.proyectos (estado, creado desc);
alter table public.proyectos enable row level security;
create policy "proyectos visibles" on public.proyectos for select using (true);
create policy "publicar proyecto" on public.proyectos for insert to authenticated
  with check (cliente_id = (select auth.uid()) and estado = 'abierto' and profesional_id is null);
create policy "editar proyecto propio" on public.proyectos for update to authenticated
  using (cliente_id = (select auth.uid())) with check (cliente_id = (select auth.uid()));

create table public.postulaciones (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references public.proyectos on delete cascade,
  profesional_id uuid not null references public.perfiles on delete cascade,
  mensaje text not null check (char_length(mensaje) between 10 and 2000),
  estado public.estado_postulacion not null default 'enviada',
  creado timestamptz not null default now(),
  unique (proyecto_id, profesional_id)
);
create index on public.postulaciones (profesional_id);
alter table public.postulaciones enable row level security;

create or replace function public.es_cliente_de(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.proyectos where id = p and cliente_id = (select auth.uid()));
$$;

create policy "ver postulaciones" on public.postulaciones for select to authenticated
  using (profesional_id = (select auth.uid()) or (select public.es_cliente_de(proyecto_id)));
create policy "postularse" on public.postulaciones for insert to authenticated
  with check (
    profesional_id = (select auth.uid()) and estado = 'enviada'
    and exists (select 1 from public.perfiles where id = (select auth.uid()) and tipo = 'profesional')
    and exists (select 1 from public.proyectos p where p.id = proyecto_id and p.estado = 'abierto'
                and p.cliente_id <> (select auth.uid()))
  );
create policy "responder postulacion" on public.postulaciones for update to authenticated
  using ((select public.es_cliente_de(proyecto_id))) with check ((select public.es_cliente_de(proyecto_id)));
create policy "retirar postulacion" on public.postulaciones for delete to authenticated
  using (profesional_id = (select auth.uid()) and estado = 'enviada');

-- Cantidad de postulaciones por proyecto, visible para todos sin mostrar quién se postuló.
create or replace function public.cantidad_postulaciones(p uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.postulaciones where proyecto_id = p;
$$;

-- Aceptar una postulación: asigna al profesional, pasa el proyecto a «en curso» y rechaza al resto.
create or replace function public.aceptar_postulacion(postulacion uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  select po.proyecto_id, po.profesional_id into v
  from public.postulaciones po join public.proyectos pr on pr.id = po.proyecto_id
  where po.id = postulacion and pr.cliente_id = (select auth.uid()) and pr.estado = 'abierto';
  if not found then raise exception 'No podés aceptar esta postulación'; end if;
  update public.postulaciones set estado = case when id = postulacion then 'aceptada'::public.estado_postulacion
    else 'rechazada'::public.estado_postulacion end where proyecto_id = v.proyecto_id;
  update public.proyectos set estado = 'en_curso', profesional_id = v.profesional_id where id = v.proyecto_id;
end $$;

-- Cuida los cambios de un proyecto: el profesional sale de una postulación aceptada
-- y el estado avanza en orden (abierto > en curso > cerrado; cancelar solo antes de cerrar).
create or replace function public.cuidar_proyecto() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.cliente_id is distinct from old.cliente_id then
    raise exception 'No se puede cambiar el cliente';
  end if;
  if new.profesional_id is distinct from old.profesional_id and (new.profesional_id is null or not exists (
    select 1 from public.postulaciones where proyecto_id = new.id and profesional_id = new.profesional_id and estado = 'aceptada'
  )) then
    raise exception 'El profesional tiene que salir de una postulación aceptada';
  end if;
  if new.estado is distinct from old.estado and not (
    (old.estado = 'abierto' and new.estado in ('en_curso', 'cancelado'))
    or (old.estado = 'en_curso' and new.estado in ('cerrado', 'cancelado'))
  ) then
    raise exception 'Cambio de estado no permitido';
  end if;
  if new.estado = 'en_curso' and new.profesional_id is null then
    raise exception 'Falta elegir profesional';
  end if;
  if new.estado = 'cerrado' and old.estado <> 'cerrado' then
    new.cerrado := now();
  end if;
  return new;
end $$;
create trigger cuidar_proyecto before update on public.proyectos
  for each row execute function public.cuidar_proyecto();

-- Reseñas: solo de proyectos cerrados, entre cliente y profesional, una por persona.
create table public.resenas (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references public.proyectos on delete cascade,
  autor_id uuid not null references public.perfiles on delete cascade,
  destinatario_id uuid not null references public.perfiles on delete cascade,
  calidad smallint not null check (calidad between 1 and 5),
  plazos smallint not null check (plazos between 1 and 5),
  comunicacion smallint not null check (comunicacion between 1 and 5),
  texto text not null check (char_length(texto) between 10 and 1500),
  respuesta text check (char_length(respuesta) <= 800),
  creado timestamptz not null default now(),
  unique (proyecto_id, autor_id)
);
create index on public.resenas (destinatario_id);
alter table public.resenas enable row level security;

-- A ciegas: una reseña se ve cuando la otra parte también calificó, o a los 14 días.
create or replace function public.resena_publica(p uuid, autor uuid, creado timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select creado < now() - interval '14 days'
    or exists (select 1 from public.resenas r where r.proyecto_id = p and r.autor_id <> autor);
$$;

create or replace function public.puede_resenar(p uuid, destinatario uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.proyectos pr where pr.id = p and pr.estado = 'cerrado' and pr.profesional_id is not null
      and ((pr.cliente_id = (select auth.uid()) and pr.profesional_id = destinatario)
        or (pr.profesional_id = (select auth.uid()) and pr.cliente_id = destinatario))
  );
$$;

create policy "ver resenas" on public.resenas for select
  using (autor_id = (select auth.uid()) or public.resena_publica(proyecto_id, autor_id, creado));
create policy "resenar" on public.resenas for insert to authenticated
  with check (autor_id = (select auth.uid()) and respuesta is null and public.puede_resenar(proyecto_id, destinatario_id));

-- El destinatario responde una sola vez y no puede tocar nada más.
create or replace function public.responder_resena(resena uuid, texto text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.resenas r set respuesta = responder_resena.texto
  where r.id = responder_resena.resena and r.destinatario_id = (select auth.uid()) and r.respuesta is null
    and public.resena_publica(r.proyecto_id, r.autor_id, r.creado);
  if not found then raise exception 'No podés responder esta reseña'; end if;
end $$;

-- Reputación de cada perfil con las reseñas ya publicadas.
create or replace view public.reputacion with (security_invoker = on) as
select p.id as perfil_id,
  count(r.id)::int as cantidad,
  round(avg((r.calidad + r.plazos + r.comunicacion) / 3.0), 2)::float as nota,
  round(avg(r.calidad), 2)::float as calidad,
  round(avg(r.plazos), 2)::float as plazos,
  round(avg(r.comunicacion), 2)::float as comunicacion,
  (select count(*)::int from public.proyectos pr where pr.profesional_id = p.id and pr.estado = 'cerrado') as proyectos
from public.perfiles p
left join public.resenas r on r.destinatario_id = p.id and public.resena_publica(r.proyecto_id, r.autor_id, r.creado)
group by p.id;

revoke execute on function public.aceptar_postulacion(uuid) from anon, public;
revoke execute on function public.responder_resena(uuid, text) from anon, public;
grant execute on function public.aceptar_postulacion(uuid) to authenticated;
grant execute on function public.responder_resena(uuid, text) to authenticated;
