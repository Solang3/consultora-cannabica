import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { aceptar, cambiarEstado } from "@/app/red/acciones";
import { Estrellas } from "@/components/red/Estrellas";
import { FormPostular, FormResena } from "@/components/red/Formularios";
import { estados, fecha, type Perfil, type Proyecto, type Reputacion } from "@/lib/red";
import { redConectada, supabase, usuarioId } from "@/lib/supabase/server";

type Props = { params: Promise<{ id: string }> };

const esUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

async function cargar(id: string) {
  if (!redConectada || !esUuid(id)) return null;
  const db = await supabase();
  const { data } = await db.from("proyectos").select("*").eq("id", id).maybeSingle();
  return data ? { db, p: data as Proyecto } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await cargar((await params).id);
  return { title: r?.p.titulo ?? "Proyecto" };
}

export default async function PaginaProyecto({ params }: Props) {
  const r = await cargar((await params).id);
  if (!r) notFound();
  const { db, p } = r;
  const yo = await usuarioId();
  const dueno = yo === p.cliente_id;
  const asignado = yo !== null && yo === p.profesional_id;

  const [{ data: cliente }, { data: miPerfil }, { data: postus }, { data: miResena }] = await Promise.all([
    db.from("perfiles").select("nombre,slug,verificado").eq("id", p.cliente_id).single(),
    yo ? db.from("perfiles").select("tipo").eq("id", yo).maybeSingle() : Promise.resolve({ data: null }),
    yo
      ? db.from("postulaciones").select("id,mensaje,estado,creado,profesional_id").eq("proyecto_id", p.id).order("creado")
      : Promise.resolve({ data: [] as never[] }),
    yo ? db.from("resenas").select("id").eq("proyecto_id", p.id).eq("autor_id", yo).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  const ids = (postus ?? []).map((x) => x.profesional_id).concat(p.profesional_id ? [p.profesional_id] : []);
  const [{ data: pros }, { data: reps }] = ids.length
    ? await Promise.all([db.from("perfiles").select("*").in("id", ids), db.from("reputacion").select("*").in("perfil_id", ids)])
    : [{ data: [] }, { data: [] }];
  const pro = new Map(((pros ?? []) as Perfil[]).map((x) => [x.id, x]));
  const rep = new Map(((reps ?? []) as (Reputacion & { perfil_id: string })[]).map((x) => [x.perfil_id, x]));
  const miPostulacion = (postus ?? []).find((x) => x.profesional_id === yo);
  const elegido = p.profesional_id ? pro.get(p.profesional_id) : undefined;

  const ficha: [string, React.ReactNode][] = [
    ["Cliente", <a key="c" href={`/red/p/${cliente?.slug}`}>{cliente?.nombre}</a>],
    ["Zona", p.zona],
    ["Escala", p.escala],
    ["Plazo", p.plazo],
    ["Presupuesto", p.presupuesto],
    ["Publicado", fecha(p.creado)],
    ["Profesional", elegido ? <a key="e" href={`/red/p/${elegido.slug}`}>{elegido.nombre}</a> : null],
  ];

  return (
    <section className="band">
      <div className="in">
        <p className="miga">
          <a href={dueno ? "/red/panel" : "/red/proyectos"}>{dueno ? "Mi panel" : "Proyectos"}</a> / Proyecto
        </p>
        <div className="det-head">
          <span className={`pill est-${p.estado}`}>{estados[p.estado]}</span>
          {dueno && <span className="s">Publicado por vos</span>}
        </div>
        <h1>{p.titulo}</h1>

        <div className="det">
          <div className="det-main">
            <section className="tarjeta">
              <h2>Qué necesita</h2>
              <p className="texto-largo">{p.descripcion}</p>
              {p.busca.length > 0 && (
                <ul className="chips" aria-label="Profesionales que busca">
                  {p.busca.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              )}
            </section>

            {dueno && (
              <section className="tarjeta">
                <div className="card-top">
                  <h2>Postulaciones ({postus?.length ?? 0})</h2>
                  <div className="acciones">
                    {p.estado === "en_curso" && (
                      <form action={cambiarEstado}>
                        <input type="hidden" name="proyecto" value={p.id} />
                        <button className="b" name="estado" value="cerrado">
                          Marcar como terminado
                        </button>
                      </form>
                    )}
                    {(p.estado === "abierto" || p.estado === "en_curso") && (
                      <form action={cambiarEstado}>
                        <input type="hidden" name="proyecto" value={p.id} />
                        <button className="b b-3" name="estado" value="cancelado">
                          Cancelar proyecto
                        </button>
                      </form>
                    )}
                  </div>
                </div>
                {postus?.length ? (
                  <ul className="postus">
                    {postus.map((x) => {
                      const pr = pro.get(x.profesional_id);
                      const rr = rep.get(x.profesional_id);
                      return (
                        <li key={x.id} className={`postu postu-${x.estado}`}>
                          <div className="postu-top">
                            <a href={`/red/p/${pr?.slug}`}>
                              <b>{pr?.nombre}</b>
                            </a>
                            {pr?.verificado && <span className="m m-ok">Verificado</span>}
                            <Estrellas nota={rr?.nota ?? null} cantidad={rr?.cantidad ?? 0} />
                            <span className="s">{rr?.proyectos ?? 0} proyectos cerrados</span>
                          </div>
                          <p>{x.mensaje}</p>
                          {p.estado === "abierto" ? (
                            <form action={aceptar}>
                              <input type="hidden" name="postulacion" value={x.id} />
                              <input type="hidden" name="proyecto" value={p.id} />
                              <button className="b">Elegir a {pr?.nombre.split(" ")[0]}</button>
                            </form>
                          ) : (
                            <p className="s">{x.estado === "aceptada" ? "Elegido" : "No elegido"}</p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="dash-vacio">Todavía no hay postulaciones. Te avisamos en tu panel.</p>
                )}
              </section>
            )}

            {p.estado === "cerrado" && (dueno || asignado) && !miResena && (
              dueno && elegido ? (
                <FormResena proyecto={p.id} destinatario={elegido.id} nombre={elegido.nombre} />
              ) : asignado ? (
                <FormResena proyecto={p.id} destinatario={p.cliente_id} nombre={cliente?.nombre ?? "al cliente"} />
              ) : null
            )}
            {p.estado === "cerrado" && miResena && <p className="caja">Ya calificaste este proyecto. Gracias.</p>}
          </div>

          <aside className="det-side">
            <dl className="ficha tarjeta">
              {ficha
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>

            {!yo && p.estado === "abierto" && (
              <p className="caja">
                ¿Sos profesional? <a href="/red/entrar">Entrá</a> para postularte.
              </p>
            )}
            {yo && !dueno && p.estado === "abierto" && miPerfil?.tipo !== "profesional" && (
              <p className="caja">
                Para postularte, <a href="/red/perfil?tipo=profesional">armá tu perfil de profesional</a>.
              </p>
            )}
            {yo &&
              !dueno &&
              p.estado === "abierto" &&
              miPerfil?.tipo === "profesional" &&
              (miPostulacion ? (
                <p className="caja">Ya te postulaste. Te avisamos en tu panel cuando el cliente responda.</p>
              ) : (
                <FormPostular proyecto={p.id} />
              ))}
          </aside>
        </div>
      </div>
    </section>
  );
}
