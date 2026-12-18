import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { Copiar, FormInvitar } from "@/components/red/Admin";
import { fecha } from "@/lib/red";
import { supabase, usuarioId } from "@/lib/supabase/server";
import { borrarInvitacion, permisoPublicar, reenviar, verificarCuenta } from "./acciones";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

type Cuenta = {
  id: string;
  email: string;
  creado: string;
  ultimo_ingreso: string | null;
  nombre: string | null;
  slug: string | null;
  tipo: "cliente" | "profesional" | null;
  verificado: boolean;
  publica: boolean;
  admin: boolean;
};

type Inv = {
  id: string;
  email: string;
  nombre: string | null;
  tipo: "ong" | "profesional";
  creada: string;
  enviada: string | null;
  aceptada: string | null;
};

const filtros = [
  { v: "", t: "Todas" },
  { v: "profesional", t: "Profesionales" },
  { v: "cliente", t: "ONG y clientes" },
  { v: "verificar", t: "Por verificar" },
  { v: "sin-perfil", t: "Sin perfil" },
] as const;

function filtrar(c: Cuenta, f: string) {
  if (f === "profesional" || f === "cliente") return c.tipo === f;
  if (f === "verificar") return c.tipo === "profesional" && !c.verificado;
  if (f === "sin-perfil") return !c.tipo;
  return true;
}

function Interruptor({
  accion,
  usuario,
  on,
  si,
  no,
}: {
  accion: (d: FormData) => Promise<void>;
  usuario: string;
  on: boolean;
  si: string;
  no: string;
}) {
  return (
    <form action={accion}>
      <input type="hidden" name="usuario" value={usuario} />
      <input type="hidden" name="valor" value={on ? "no" : "si"} />
      <button className={on ? "sw sw-on" : "sw"} role="switch" aria-checked={on} title={on ? no : si}>
        <span className="sw-t" aria-hidden="true" />
        <span className="sr">{on ? no : si}</span>
      </button>
    </form>
  );
}

export default async function Admin({ searchParams }: { searchParams: Promise<{ cuentas?: string }> }) {
  if (!(await usuarioId())) redirect("/red/entrar");
  const db = await supabase();
  const { data: soy } = await db.rpc("soy_admin");
  if (soy !== true) notFound();
  const { cuentas: f = "" } = await searchParams;

  const [{ data: c }, { data: i }, { count: abiertos }] = await Promise.all([
    db.rpc("admin_usuarios"),
    db.from("invitaciones").select("id,email,nombre,tipo,creada,enviada,aceptada").order("creada", { ascending: false }),
    db.from("proyectos").select("id", { count: "exact", head: true }).eq("estado", "abierto"),
  ]);
  const cuentas = (c ?? []) as Cuenta[];
  const invs = (i ?? []) as Inv[];
  const pendientes = invs.filter((x) => !x.aceptada);
  const porVerificar = cuentas.filter((x) => filtrar(x, "verificar")).length;
  const visibles = cuentas.filter((x) => filtrar(x, f));
  const h = await headers();
  const origen = (process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`).replace(/\/$/, "");

  return (
    <div className="dash adm">
      <div className="dash-in">
        <div className="dash-top">
          <div>
            <p className="dash-eti">La Red · Admin</p>
            <h1>Administración</h1>
          </div>
          <div className="dash-acc">
            <a className="b b-3" href="/red/panel">
              Mi panel
            </a>
          </div>
        </div>

        <ul className="kpis">
          {[
            { n: cuentas.filter((x) => x.tipo === "profesional").length, t: "Profesionales", v: "profesional" },
            { n: cuentas.filter((x) => x.tipo === "cliente").length, t: "ONG y clientes", v: "cliente" },
            { n: porVerificar, t: "Por verificar", v: "verificar", acento: porVerificar > 0 },
            { n: pendientes.length, t: "Invitaciones sin aceptar", href: "#invitaciones" },
            { n: abiertos ?? 0, t: "Proyectos abiertos", href: "/red/proyectos" },
          ].map((k) => {
            const href = k.href ?? `/red/admin?cuentas=${k.v}#cuentas`;
            const dentro = (
              <>
                <span className="kpi-n">{k.n}</span>
                <span className="kpi-t">{k.t}</span>
              </>
            );
            return (
              <li key={k.t} className={k.acento ? "kpi kpi-on" : "kpi"}>
                {k.n !== 0 ? <a href={href}>{dentro}</a> : <div>{dentro}</div>}
              </li>
            );
          })}
        </ul>

        <section className="dash-card">
          <div className="card-top">
            <h2>Invitar a La Red</h2>
          </div>
          <FormInvitar />
        </section>

        <section className="dash-card" id="invitaciones">
          <div className="card-top">
            <h2>Invitaciones</h2>
            <span className="op">
              {pendientes.length} sin aceptar · {invs.length - pendientes.length} aceptadas
            </span>
          </div>
          {invs.length ? (
            <div className="tabla" role="table" aria-label="Invitaciones">
              <div className="t-fila t-inv t-head" role="row">
                <span role="columnheader">Invitada</span>
                <span role="columnheader">Tipo</span>
                <span role="columnheader">Estado</span>
                <span role="columnheader">
                  <span className="sr">Acciones</span>
                </span>
              </div>
              {invs.map((x) => {
                const link = `${origen}/red/entrar?invitacion=${encodeURIComponent(x.email)}`;
                return (
                  <div key={x.id} className="t-fila t-inv" role="row">
                    <span role="cell" className="f-tit">
                      {x.nombre ?? x.email}
                      {x.nombre && <small>{x.email}</small>}
                    </span>
                    <span role="cell">{x.tipo === "ong" ? "ONG o club" : "Profesional"}</span>
                    <span role="cell">
                      {x.aceptada ? (
                        <span className="pill est-aceptada">Aceptada {fecha(x.aceptada)}</span>
                      ) : x.enviada ? (
                        <span className="pill est-enviada">Enviada {fecha(x.enviada)}</span>
                      ) : (
                        <span className="pill est-cerrado">Sin enviar</span>
                      )}
                    </span>
                    <span role="cell" className="f-acc adm-acc">
                      {!x.aceptada && (
                        <>
                          <form action={reenviar}>
                            <input type="hidden" name="id" value={x.id} />
                            <button className="b b-3 b-chico">{x.enviada ? "Reenviar" : "Enviar"}</button>
                          </form>
                          <Copiar texto={link} />
                          <form action={borrarInvitacion}>
                            <input type="hidden" name="id" value={x.id} />
                            <button className="b b-3 b-chico b-quitar" aria-label={`Borrar invitación a ${x.email}`}>
                              Borrar
                            </button>
                          </form>
                        </>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="dash-vacio">Todavía no mandaste invitaciones.</p>
          )}
        </section>

        <section className="dash-card" id="cuentas">
          <div className="card-top">
            <h2>Cuentas</h2>
            <nav className="tabs" aria-label="Filtrar cuentas">
              {filtros.map((t) => {
                const n = cuentas.filter((x) => filtrar(x, t.v)).length;
                const actual = f === t.v;
                if (n === 0 && !actual)
                  return (
                    <span key={t.v} className="tab-off" aria-disabled="true">
                      {t.t} <span>0</span>
                    </span>
                  );
                return (
                  <a
                    key={t.v}
                    href={t.v ? `/red/admin?cuentas=${t.v}#cuentas` : "/red/admin#cuentas"}
                    aria-current={actual ? "page" : undefined}
                  >
                    {t.t} <span>{n}</span>
                  </a>
                );
              })}
            </nav>
          </div>
          {visibles.length ? (
            <div className="tabla" role="table" aria-label="Cuentas">
              <div className="t-fila t-cta t-head" role="row">
                <span role="columnheader">Cuenta</span>
                <span role="columnheader">Tipo</span>
                <span role="columnheader">Último ingreso</span>
                <span role="columnheader">Verificado</span>
                <span role="columnheader">Publica</span>
              </div>
              {visibles.map((x) => (
                <div key={x.id} className="t-fila t-cta" role="row">
                  <span role="cell" className="f-tit">
                    {x.slug ? <a href={`/red/p/${x.slug}`}>{x.nombre}</a> : <span className="op">Sin perfil</span>}
                    <small>
                      {x.email}
                      {x.admin && " · Admin"}
                    </small>
                  </span>
                  <span role="cell">{x.tipo === "profesional" ? "Profesional" : x.tipo === "cliente" ? "ONG o cliente" : "—"}</span>
                  <span role="cell" className="f-fecha">
                    {x.ultimo_ingreso ? fecha(x.ultimo_ingreso) : "Nunca"}
                  </span>
                  <span role="cell" className="adm-sw">
                    <span className="adm-eti">Verificado</span>
                    {x.tipo ? (
                      <Interruptor accion={verificarCuenta} usuario={x.id} on={x.verificado} si="Verificar" no="Quitar verificación" />
                    ) : (
                      <span className="op">—</span>
                    )}
                  </span>
                  <span role="cell" className="adm-sw">
                    <span className="adm-eti">Publica</span>
                    <Interruptor
                      accion={permisoPublicar}
                      usuario={x.id}
                      on={x.publica}
                      si="Habilitar para publicar"
                      no="Quitar permiso para publicar"
                    />
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="dash-vacio">No hay cuentas en este filtro.</p>
          )}
        </section>
      </div>
    </div>
  );
}
