-- Solo las cuentas habilitadas publican proyectos (al principio, solo 12/12).
-- Más adelante el permiso se activará con una suscripción paga.
create table public.publicadores (
  usuario uuid primary key references auth.users on delete cascade,
  desde timestamptz not null default now(),
  hasta timestamptz -- null = sin vencimiento
);
alter table public.publicadores enable row level security;
create policy "nadie desde la API" on public.publicadores for select using (false);

create function privado.puede_publicar(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.publicadores p
    where p.usuario = u and (p.hasta is null or p.hasta > now())
  );
$$;
grant execute on function privado.puede_publicar(uuid) to authenticated;

create function public.puedo_publicar() returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.puede_publicar((select auth.uid()));
$$;
revoke execute on function public.puedo_publicar() from public, anon;
grant execute on function public.puedo_publicar() to authenticated;

drop policy "publicar proyecto" on public.proyectos;
create policy "publicar proyecto" on public.proyectos for insert to authenticated
  with check (
    cliente_id = (select auth.uid())
    and estado = 'abierto'
    and profesional_id is null
    and privado.puede_publicar((select auth.uid()))
  );
