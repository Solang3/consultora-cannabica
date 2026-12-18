import type { Metadata } from "next";
import { especialidades, fecha, type Proyecto } from "@/lib/red";
import { puedoPublicar, redConectada, supabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Proyectos" };

export default async function Proyectos({ searchParams }: { searchParams: Promise<{ esp?: string }> }) {
  const { esp } = await searchParams;
  const publica = await puedoPublicar();
  let todos: { p: Proyecto; n: number }[] = [];
  if (redConectada) {
    const db = await supabase();
    const { data } = await db.from("proyectos").select("*").eq("estado", "abierto").order("creado", { ascending: false }).limit(200);
    todos = await Promise.all(
      ((data ?? []) as Proyecto[]).map(async (p) => ({
        p,
        n: ((await db.rpc("cantidad_postulaciones", { p: p.id })).data as number) ?? 0,
      })),
    );
  }
  const valida = esp && (especialidades as readonly string[]).includes(esp) ? esp : "";
  const lista = valida ? todos.filter(({ p }) => p.busca.includes(valida)) : todos;
  const cuenta = (e: string) => todos.filter(({ p }) => p.busca.includes(e)).length;

  return (
    <section className="band">
      <div className="in">
        <div className="card-top" style={{ marginBottom: 16 }}>
          <div>
            <p className="eti">La Red</p>
            <h1>Proyectos abiertos</h1>
            <p className="lead">Lo que 12/12 busca cubrir hoy. Si sos profesional, postulate con tu propuesta.</p>
          </div>
          {publica && (
            <a className="b" href="/red/publicar">
              + Publicar proyecto
            </a>
          )}
        </div>

        <section className="dash-card">
          <nav className="tabs" aria-label="Filtrar por especialidad">
            <a href="/red/proyectos" aria-current={!valida ? "page" : undefined}>
              Todos <span>{todos.length}</span>
            </a>
            {especialidades.map((e) =>
              cuenta(e) === 0 && valida !== e ? (
                <span key={e} className="tab-off" aria-disabled="true">
                  {e} <span>0</span>
                </span>
              ) : (
                <a
                  key={e}
                  href={`/red/proyectos?esp=${encodeURIComponent(e)}`}
                  aria-current={valida === e ? "page" : undefined}
                >
                  {e} <span>{cuenta(e)}</span>
                </a>
              ),
            )}
          </nav>
          {lista.length ? (
            <div className="tabla" role="table" aria-label="Proyectos abiertos">
              <div className="t-fila t-proy t-head" role="row">
                <span role="columnheader">Proyecto</span>
                <span role="columnheader">Busca</span>
                <span role="columnheader">Postulaciones</span>
                <span role="columnheader">Publicado</span>
                <span role="columnheader">
                  <span className="sr">Acción</span>
                </span>
              </div>
              {lista.map(({ p, n }) => (
                <div key={p.id} className="t-fila t-proy" role="row">
                  <span role="cell" className="f-tit">
                    <a href={`/red/proyectos/${p.id}`}>{p.titulo}</a>
                    <small>{[p.zona, p.escala, p.plazo].filter(Boolean).join(" · ")}</small>
                  </span>
                  <span role="cell">
                    <ul className="chips">
                      {p.busca.map((e) => (
                        <li key={e}>{e}</li>
                      ))}
                    </ul>
                  </span>
                  <span role="cell" className="f-num">
                    <b>{n}</b>
                  </span>
                  <span role="cell" className="f-fecha">
                    {fecha(p.creado)}
                  </span>
                  <span role="cell" className="f-acc">
                    <a className="b" href={`/red/proyectos/${p.id}`}>
                      Ver y postularme
                    </a>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="dash-vacio">
              No hay proyectos abiertos{valida ? ` de ${valida}` : ""} por ahora.{" "}
              {publica && <a href="/red/publicar">Publicar uno</a>}
            </p>
          )}
        </section>
      </div>
    </section>
  );
}
