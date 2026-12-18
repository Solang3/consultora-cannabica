import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Estrellas } from "@/components/red/Estrellas";
import { iniciales } from "@/components/red/TarjetaPro";
import { verificar } from "@/app/red/acciones";
import { FormResponder } from "@/components/red/Formularios";
import { esDestacado, fecha, formatoNota, type Experiencia, type Perfil, type Resena, type Reputacion } from "@/lib/red";
import { redConectada, supabase, usuarioId } from "@/lib/supabase/server";

type Props = { params: Promise<{ slug: string }> };

async function cargar(slug: string) {
  if (!redConectada || !/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const db = await supabase();
  const { data } = await db.from("perfiles").select("*").eq("slug", slug).maybeSingle();
  return data ? { db, p: data as Perfil } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await cargar((await params).slug);
  if (!r) return { title: "Perfil" };
  return { title: r.p.nombre, description: [r.p.rol, r.p.zona, r.p.bio].filter(Boolean).join(". ").slice(0, 160) };
}

export default async function PaginaPerfil({ params }: Props) {
  const r = await cargar((await params).slug);
  if (!r) notFound();
  const { db, p } = r;
  const yo = await usuarioId();

  const [{ data: exp }, { data: rep }, { data: res }] = await Promise.all([
    db.from("experiencias").select("titulo,lugar,periodo").eq("perfil_id", p.id).order("orden"),
    db.from("reputacion").select("*").eq("perfil_id", p.id).maybeSingle(),
    db.rpc("resenas_publicas", { perfil: p.id }),
  ]);
  const reputacion = rep as Reputacion | null;
  const resenas = (res ?? []) as Resena[];
  const ids = [...new Set(resenas.map((x) => x.autor_id))];
  const [{ data: autores }, { data: proys }] = ids.length
    ? await Promise.all([
        db.from("perfiles").select("id,nombre,zona,tipo").in("id", ids),
        db.from("proyectos").select("id,titulo").in("id", resenas.map((x) => x.proyecto_id)),
      ])
    : [{ data: [] }, { data: [] }];
  const autor = new Map((autores ?? []).map((a) => [a.id, a]));
  const proy = new Map((proys ?? []).map((x) => [x.id, x.titulo as string]));
  const pro = p.tipo === "profesional";
  const admin = yo ? Boolean((await db.rpc("soy_admin")).data) : false;

  return (
    <section className="band">
      <div className="in">
        <p className="miga">
          <a href="/red">Profesionales</a> / Perfil
        </p>
        <div className="perfil-top">
          <span className="ini grande-ini" aria-hidden="true">
            {iniciales(p.nombre)}
          </span>
          <div>
            <div className="marcas">
              {esDestacado(p, reputacion) && <span className="m m-top">Destacado</span>}
              {p.verificado && <span className="m m-ok">Verificado por 12/12</span>}
              {pro && <span className="m">{p.disponible ? "Con cupo" : "Sin cupo"}</span>}
            </div>
            <h1>{p.nombre}</h1>
            <p className="rol">{[p.rol, p.zona].filter(Boolean).join(" · ") || (pro ? "" : "Cliente de la red")}</p>
          </div>
        </div>

        <div className="det" style={{ marginTop: 20 }}>
          <div className="det-main">
            {(p.bio || p.especialidades.length > 0 || p.enlace) && (
              <section className="tarjeta">
                <h2>Sobre {pro ? "su trabajo" : p.nombre}</h2>
                {p.bio && <p className="texto-largo">{p.bio}</p>}
                {p.especialidades.length > 0 && (
                  <ul className="chips">
                    {p.especialidades.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                )}
                {p.enlace && (
                  <p>
                    <a href={p.enlace} rel="nofollow noopener" target="_blank">
                      LinkedIn, portfolio o CV ↗
                    </a>
                  </p>
                )}
              </section>
            )}

            {exp && exp.length > 0 && (
              <section className="tarjeta">
                <h2>Experiencia</h2>
                <ul className="exp-lista">
                  {(exp as Experiencia[]).map((e, i) => (
                    <li key={i}>
                      <h3>{e.titulo}</h3>
                      <p>{[e.lugar, e.periodo].filter(Boolean).join(" · ")}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="tarjeta">
              <h2>Reseñas ({resenas.length})</h2>
              {resenas.length ? (
                <ul className="resenas">
                  {resenas.map((x) => {
                    const a = autor.get(x.autor_id);
                    return (
                      <li key={x.id}>
                        <div className="res-top">
                          <Estrellas nota={(x.calidad + x.plazos + x.comunicacion) / 3} />
                          <span className="s">{fecha(x.creado)}</span>
                        </div>
                        <p className="res-t">{x.texto}</p>
                        <p className="s">
                          {a?.nombre}
                          {a?.zona ? `, ${a.zona}` : ""} · {proy.get(x.proyecto_id)}
                        </p>
                        {x.respuesta && (
                          <p className="res-r">
                            <b>Respuesta de {p.nombre.split(" ")[0]}:</b> {x.respuesta}
                          </p>
                        )}
                        {yo === p.id && !x.respuesta && <FormResponder resena={x.id} />}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="dash-vacio">
                  Todavía no tiene reseñas. Las reseñas solo llegan de proyectos cerrados dentro de la red.
                </p>
              )}
            </section>
          </div>

          <aside className="det-side">
            <section className="tarjeta rep">
              <h2>Reputación</h2>
              {reputacion?.nota ? (
                <p className="rep-nota">{formatoNota(reputacion.nota)}</p>
              ) : (
                <p className="rep-vacia">Sin reseñas todavía</p>
              )}
              <Estrellas nota={reputacion?.nota ?? null} cantidad={reputacion?.cantidad ?? 0} />
              <dl>
                {[
                  ["Calidad", reputacion?.calidad],
                  ["Plazos", reputacion?.plazos],
                  ["Comunicación", reputacion?.comunicacion],
                ].map(([k, v]) => (
                  <div key={k as string}>
                    <dt>{k}</dt>
                    <dd>
                      <span className="barra">
                        <span style={{ width: `${((v as number) ?? 0) * 20}%` }} />
                      </span>
                      {formatoNota(v as number)}
                    </dd>
                  </div>
                ))}
              </dl>
              {pro && (
                <p className="dato">
                  {reputacion?.proyectos ?? 0} proyectos cerrados en la red
                  {p.anios ? ` · ${p.anios} años de experiencia` : ""}
                </p>
              )}
            </section>
            {yo === p.id && (
              <a className="b b-3" href="/red/perfil">
                Editar mi perfil
              </a>
            )}
            {admin && pro && (
              <form action={verificar} className="admin-box">
                <input type="hidden" name="perfil" value={p.id} />
                <p className="s">Solo lo ven los admins de 12/12.</p>
                <button className="b" name="valor" value={p.verificado ? "no" : "si"}>
                  {p.verificado ? "Quitar verificado" : "Marcar como verificado"}
                </button>
              </form>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
