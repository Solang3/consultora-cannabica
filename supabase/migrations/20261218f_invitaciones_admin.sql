-- Invitaciones y panel de admin.
create type public.tipo_invitacion as enum ('ong', 'profesional');

create table public.invitaciones (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email) and email like '%@%'),
  nombre text check (char_length(nombre) <= 80),
  rol text check (char_length(rol) <= 80),
  tipo public.tipo_invitacion not null,
  mensaje text check (char_length(mensaje) <= 600),
  creada timestamptz not null default now(),
  enviada timestamptz,
  invitada_por uuid references auth.users on delete set null default auth.uid(),
  aceptada timestamptz,
  usuario uuid references auth.users on delete set null
);
create index on public.invitaciones (email);
alter table public.invitaciones enable row level security;
create policy "admins leen" on public.invitaciones for select to authenticated using ((select privado.es_admin()));
create policy "admins crean" on public.invitaciones for insert to authenticated with check ((select privado.es_admin()) and aceptada is null);
create policy "admins editan" on public.invitaciones for update to authenticated using ((select privado.es_admin())) with check ((select privado.es_admin()));
create policy "admins borran" on public.invitaciones for delete to authenticated using ((select privado.es_admin()));

-- Al entrar, la cuenta toma sus invitaciones pendientes. Si no tiene perfil, se lo arma
-- con lo que cargó el admin, para que solo lo complete. Una ONG queda habilitada para publicar.
-- Devuelve el tipo de la invitación aceptada recién, o null si no había ninguna.
create function public.aplicar_mis_invitaciones() returns text
language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := (select auth.uid());
  mail text;
  inv public.invitaciones;
  base text;
  n int;
begin
  if yo is null then return null; end if;
  select lower(email) into mail from auth.users where id = yo;
  select * into inv from public.invitaciones
    where email = mail and aceptada is null order by creada desc limit 1;
  if inv.id is null then return null; end if;

  update public.invitaciones set aceptada = now(), usuario = yo where email = mail and aceptada is null;

  if not exists (select 1 from public.perfiles where id = yo) then
    base := trim(both '-' from regexp_replace(lower(
      translate(coalesce(inv.nombre, split_part(mail, '@', 1)), 'áéíóúüñ', 'aeiouun')), '[^a-z0-9]+', '-', 'g'));
    base := coalesce(nullif(base, ''), 'perfil');
    base := left(case when length(base) < 3 then rpad(base, 3, 'x') else base end, 50);
    n := 1;
    while exists (select 1 from public.perfiles where slug = case when n = 1 then base else base || '-' || n end) loop
      n := n + 1;
    end loop;
    insert into public.perfiles (id, slug, tipo, nombre, rol)
    values (yo, case when n = 1 then base else base || '-' || n end,
            case when inv.tipo = 'profesional' then 'profesional' else 'cliente' end::public.tipo_perfil,
            coalesce(nullif(inv.nombre, ''), split_part(mail, '@', 1)), nullif(inv.rol, ''));
  end if;

  if inv.tipo = 'ong' then
    insert into public.publicadores (usuario) values (yo) on conflict (usuario) do update set hasta = null;
  end if;
  return inv.tipo::text;
end $$;
revoke execute on function public.aplicar_mis_invitaciones() from public, anon;
grant execute on function public.aplicar_mis_invitaciones() to authenticated;

-- Lista de cuentas para el panel de admin (con mail y permisos).
create function public.admin_usuarios()
returns table (id uuid, email text, creado timestamptz, ultimo_ingreso timestamptz,
               nombre text, slug text, tipo public.tipo_perfil, verificado boolean,
               publica boolean, admin boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.es_admin() then raise exception 'solo admins'; end if;
  return query
    select u.id, u.email::text, u.created_at, u.last_sign_in_at,
           p.nombre, p.slug, p.tipo, coalesce(p.verificado, false),
           privado.puede_publicar(u.id),
           exists (select 1 from public.admins a where a.user_id = u.id)
    from auth.users u left join public.perfiles p on p.id = u.id
    order by u.created_at desc;
end $$;
revoke execute on function public.admin_usuarios() from public, anon;
grant execute on function public.admin_usuarios() to authenticated;

-- Dar o sacar permiso para publicar proyectos.
create function public.admin_publicador(u uuid, habilitar boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_admin() then raise exception 'solo admins'; end if;
  if habilitar then
    insert into public.publicadores (usuario) values (u) on conflict (usuario) do update set hasta = null;
  else
    delete from public.publicadores where usuario = u;
  end if;
end $$;
revoke execute on function public.admin_publicador(uuid, boolean) from public, anon;
grant execute on function public.admin_publicador(uuid, boolean) to authenticated;
