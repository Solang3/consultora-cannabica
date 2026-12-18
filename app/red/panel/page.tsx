import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { salir } from "@/app/red/acciones";
import { estados, fecha, formatoNota, type Proyecto, type Reputacion } from "@/lib/red";
import { puedoPublicar, supabase, usuarioId } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mi panel" };

const filtros = [
  { v: "", t: "Todos" },
  { v: "abierto", t: "Abiertos" },
  { v: "en_curso", t: "En curso" },
  { v: "cerrado", t: "Cerrados" },
  { v: "cancelado", t: "Cancelados" },
] as const;

function Kpi({ n, t, acento, href }: { n: string | number; t: string; acento?: boolean; href?: string }) {
  const contenido = (
    <>
      <span className="kpi-n">{n}</span>
      <span className="kpi-t">{t}</span>
    </>
  );
  return (
    <li className={acento ? "kpi kpi-on" : "kpi"}>
      {href && n !== 0 ? <a href={href}>{contenido}</a> : <div>{contenido}</div>}
    </li>
  );
}

export default async function Panel({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const yo = await usuarioId();
  const publica = await puedoPublicar();
  if (!yo) redirect("/red/entrar");
  const { estado } = await searchParams;
  const db = await supabase();
  const { data: perfil } = await db.from("perfiles").select("nombre,slug,tipo,verificado").eq("id", yo).maybeSingle();
  if (!perfil) redirect("/red/perfil");
  const pro = perfil.tipo === "profesional";

  const [{ data: mios }, { data: trabajos }, { data: misPostus }, { data: hechas }, { data: rep }, { data: admin }] =
    await Promise.all([
      db.from("proyectos").select("*").eq("cliente_id", yo).order("creado", { ascending: false }),
      db.from("proyectos").select("*").eq("profesional_id", yo).order("creado", { ascending: false }),
      db.from("postulaciones").select("id,estado,proyecto_id,creado").eq("profesional_id", yo).order("creado", { ascending: false }),
      db.from("resenas").select("proyecto_id").eq("autor_id", yo),
      db.from("reputacion").select("*").eq("perfil_id", yo).maybeSingle(),
      db.rpc("soy_admin"),
    ]);
  const proyectos = (mios ?? []) as Proyecto[];
  const ids = proyectos.map((p) => p.id);
  // Postulaciones que recibieron mis proyectos (la base solo me deja ver las mías).
  const { data: recibidas } = ids.length
    ? await db.from("postulaciones").select("proyecto_id,estado").in("proyecto_id", ids)
    : { data: [] };
  const porProyecto = new Map<string, { total: number; nuevas: number }>();
  for (const r of recibidas ?? []) {
    const c = porProyecto.get(r.proyecto_id) ?? { total: 0, nuevas: 0 };
    c.total++;
    if (r.estado === "enviada") c.nuevas++;
    porProyecto.set(r.proyecto_id, c);
  }

  const calificados = new Set((hechas ?? []).map((x) => x.proyecto_id));
  const pendientes = [...proyectos, ...((trabajos ?? []) as Proyecto[])].filter(
    (p) => p.estado === "cerrado" && p.profesional_id && !calificados.has(p.id),
  );
  const cuenta = (e: Proyecto["estado"]) => proyectos.filter((p) => p.estado === e).length;
  const porRevisar = proyectos
    .filter((p) => p.estado === "abierto")
    .reduce((n, p) => n + (porProyecto.get(p.id)?.nuevas ?? 0), 0);
  // Primero lo que pide atención: abiertos con postulaciones nuevas, abiertos, en curso, cerrados, cancelados.
  const orden: Record<Proyecto["estado"], number> = { abierto: 0, en_curso: 1, cerrado: 2, cancelado: 3 };
  const peso = (p: Proyecto) => orden[p.estado] * 2 - ((porProyecto.get(p.id)?.nuevas ?? 0) > 0 && p.estado === "abierto" ? 1 : 0);
  const visibles = (estado ? proyectos.filter((p) => p.estado === estado) : proyectos)
    .slice()
    .sort((a, b) => peso(a) - peso(b));

  const postuIds = (misPostus ?? []).map((x) => x.proyecto_id);
  const { data: postuProys } = postuIds.length
    ? await db.from("proyectos").select("id,titulo,zona,estado").in("id", postuIds)
    : { data: [] };
  const proy = new Map((postuProys ?? []).map((x) => [x.id, x]));
  const reputacion = rep as Reputacion | null;

  return (
    <div className="dash">
      <div className="dash-in">
        <div className="dash-top">
          <div>
            <p className="dash-eti">
              Mi panel · {pro ? "Profesional" : "Cliente"}
              {admin && " · Admin"}
            </p>
            <h1>Hola, {perfil.nombre.split(" ")[0]}</h1>
          </div>
          <div className="dash-acc">
            {publica && (
              <a className="b" href="/red/publicar">
                + Publicar proyecto
              </a>
            )}
            {admin && (
              <a className="b b-3" href="/red/admin">
                Admin
              </a>
            )}
            <a className="b b-3" href={`/red/p/${perfil.slug}`}>
              Ver mi perfil
            </a>
            <a className="b b-3" href="/red/perfil">
              Editar perfil
            </a>
            <form action={salir}>
              <button className="b b-3">Salir</button>
            </form>
          </div>
        </div>

        <ul className="kpis">
          {pro ? (
            <>
              <Kpi n={(misPostus ?? []).filter((x) => x.estado === "enviada").length} t="Postulaciones esperando" />
              <Kpi n={(misPostus ?? []).filter((x) => x.estado === "aceptada").length} t="Veces que te eligieron" acento />
              <Kpi n={(trabajos ?? []).filter((x) => x.estado === "en_curso").length} t="Trabajos en curso" />
              <Kpi n={formatoNota(reputacion?.nota)} t={`Nota promedio (${reputacion?.cantidad ?? 0} reseñas)`} />
            </>
          ) : (
            <>
              <Kpi n={cuenta("abierto")} t="Proyectos abiertos" href="/red/panel?estado=abierto" />
              <Kpi n={porRevisar} t="Postulaciones por revisar" acento={porRevisar > 0} href="/red/panel?estado=abierto" />
              <Kpi n={cuenta("en_curso")} t="En curso" href="/red/panel?estado=en_curso" />
              <Kpi n={pendientes.length} t="Reseñas pendientes" acento={pendientes.length > 0} />
            </>
          )}
        </ul>

        {pro && !perfil.verificado && (
          <p className="dash-aviso">
            Tu perfil todavía no está verificado. 12/12 revisa títulos, matrículas y antecedentes antes de darte la marca.
          </p>
        )}

        {pendientes.length > 0 && (
          <section className="dash-card dash-alerta">
            <h2>Te falta calificar</h2>
            <ul className="filas">
              {pendientes.map((p) => (
                <li key={p.id}>
                  <span className="f-tit">{p.titulo}</span>
                  <a className="b" href={`/red/proyectos/${p.id}`}>
                    Calificar
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {(!pro || proyectos.length > 0) && (
          <section className="dash-card">
            <div className="card-top">
              <h2>Mis proyectos</h2>
              <nav className="tabs" aria-label="Filtrar proyectos">
                {filtros.map((f) => {
                  const n = f.v ? cuenta(f.v) : proyectos.length;
                  const actual = (estado ?? "") === f.v;
                  if (n === 0 && !actual)
                    return (
                      <span key={f.v} className="tab-off" aria-disabled="true">
                        {f.t} <span>0</span>
                      </span>
                    );
                  return (
                    <a
                      key={f.v}
                      href={f.v ? `/red/panel?estado=${f.v}` : "/red/panel"}
                      aria-current={actual ? "page" : undefined}
                    >
                      {f.t} <span>{n}</span>
                    </a>
                  );
                })}
              </nav>
            </div>
            {visibles.length ? (
              <div className="tabla" role="table" aria-label="Mis proyectos">
                <div className="t-fila t-head" role="row">
                  <span role="columnheader">Proyecto</span>
                  <span role="columnheader">Estado</span>
                  <span role="columnheader">Postulaciones</span>
                  <span role="columnheader">Publicado</span>
                  <span role="columnheader">
                    <span className="sr">Acción</span>
                  </span>
                </div>
                {visibles.map((p) => {
                  const c = porProyecto.get(p.id) ?? { total: 0, nuevas: 0 };
                  const revisar = p.estado === "abierto" && c.nuevas > 0;
                  return (
                    <div key={p.id} className="t-fila" role="row">
                      <span role="cell" className="f-tit">
                        <a href={`/red/proyectos/${p.id}`}>{p.titulo}</a>
                        {p.zona && <small>{p.zona}</small>}
                      </span>
                      <span role="cell">
                        <span className={`pill est-${p.estado}`}>{estados[p.estado]}</span>
                      </span>
                      <span role="cell" className="f-num">
                        <b>{c.total}</b>
                        {revisar && <span className="nuevas">{c.nuevas === 1 ? "1 nueva" : `${c.nuevas} nuevas`}</span>}
                      </span>
                      <span role="cell" className="f-fecha">
                        {fecha(p.creado)}
                      </span>
                      <span role="cell" className="f-acc">
                        <a className={revisar ? "b" : "b b-3"} href={`/red/proyectos/${p.id}`}>
                          {revisar ? "Revisar" : "Ver"}
                        </a>
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="dash-vacio">
                {proyectos.length ? "No hay proyectos en este estado." : "Todavía no publicaste proyectos."}{" "}
                {publica && <a href="/red/publicar">Publicar uno</a>}
              </p>
            )}
          </section>
        )}

        {pro && (
          <section className="dash-card">
            <div className="card-top">
              <h2>Mis postulaciones</h2>
              <a className="b b-3" href="/red/proyectos">
                Buscar proyectos
              </a>
            </div>
            {misPostus?.length ? (
              <ul className="filas">
                {misPostus.map((x) => {
                  const pr = proy.get(x.proyecto_id);
                  return (
                    <li key={x.id}>
                      <span className="f-tit">
                        <a href={`/red/proyectos/${x.proyecto_id}`}>{pr?.titulo}</a>
                        <small>
                          {[pr?.zona, `enviada el ${fecha(x.creado)}`].filter(Boolean).join(" · ")}
                        </small>
                      </span>
                      <span className={`pill est-${x.estado}`}>
                        {x.estado === "enviada" ? "Esperando" : x.estado === "aceptada" ? "Te eligieron" : "No elegida"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="dash-vacio">
                Todavía no te postulaste. <a href="/red/proyectos">Mirá los proyectos abiertos</a>.
              </p>
            )}
          </section>
        )}

        {pro && trabajos && trabajos.length > 0 && (
          <section className="dash-card">
            <h2>Mis trabajos</h2>
            <ul className="filas">
              {(trabajos as Proyecto[]).map((p) => (
                <li key={p.id}>
                  <span className="f-tit">
                    <a href={`/red/proyectos/${p.id}`}>{p.titulo}</a>
                    {p.zona && <small>{p.zona}</small>}
                  </span>
                  <span className={`pill est-${p.estado}`}>{estados[p.estado]}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
