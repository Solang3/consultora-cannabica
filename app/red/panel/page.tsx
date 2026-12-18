import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { salir } from "@/app/red/acciones";
import { TarjetaProyecto } from "@/components/red/TarjetaProyecto";
import { estados, type Proyecto } from "@/lib/red";
import { supabase, usuarioId } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mi panel" };

export default async function Panel() {
  const yo = await usuarioId();
  if (!yo) redirect("/red/entrar");
  const db = await supabase();
  const { data: perfil } = await db.from("perfiles").select("nombre,slug,tipo,verificado").eq("id", yo).maybeSingle();
  if (!perfil) redirect("/red/perfil");

  const [{ data: mios }, { data: trabajos }, { data: postus }, { data: hechas }] = await Promise.all([
    db.from("proyectos").select("*").eq("cliente_id", yo).order("creado", { ascending: false }),
    db.from("proyectos").select("*").eq("profesional_id", yo).order("creado", { ascending: false }),
    db.from("postulaciones").select("id,estado,proyecto_id").eq("profesional_id", yo).order("creado", { ascending: false }),
    db.from("resenas").select("proyecto_id").eq("autor_id", yo),
  ]);
  const calificados = new Set((hechas ?? []).map((x) => x.proyecto_id));
  const todos = [...((mios ?? []) as Proyecto[]), ...((trabajos ?? []) as Proyecto[])];
  const pendientes = todos.filter((p) => p.estado === "cerrado" && p.profesional_id && !calificados.has(p.id));
  const ids = (postus ?? []).map((x) => x.proyecto_id);
  const { data: postuProys } = ids.length ? await db.from("proyectos").select("id,titulo,estado").in("id", ids) : { data: [] };
  const titulo = new Map((postuProys ?? []).map((x) => [x.id, x]));

  return (
    <section className="band">
      <div className="in panel">
        <p className="eti">Mi panel</p>
        <h1 className="t-red">Hola, {perfil.nombre.split(" ")[0]}</h1>
        <div className="acciones">
          <a className="b" href="/red/publicar">
            Publicar un proyecto
          </a>
          <a className="b b-2" href={`/red/p/${perfil.slug}`}>
            Ver mi perfil
          </a>
          <a className="b b-2" href="/red/perfil">
            Editar perfil
          </a>
          <form action={salir}>
            <button className="b b-2">Salir</button>
          </form>
        </div>
        {perfil.tipo === "profesional" && !perfil.verificado && (
          <p className="caja">
            Tu perfil todavía no está verificado. 12/12 revisa títulos, matrículas y antecedentes antes de darte la marca.
          </p>
        )}

        {pendientes.length > 0 && (
          <>
            <h2 className="t-sub">Te falta calificar</h2>
            <ul className="proys">
              {pendientes.map((p) => (
                <TarjetaProyecto key={p.id} p={p} />
              ))}
            </ul>
          </>
        )}

        {perfil.tipo === "profesional" && (
          <>
            <h2 className="t-sub">Mis postulaciones</h2>
            {postus?.length ? (
              <ul className="lista-simple">
                {postus.map((x) => {
                  const pr = titulo.get(x.proyecto_id);
                  return (
                    <li key={x.id}>
                      <a href={`/red/proyectos/${x.proyecto_id}`}>{pr?.titulo}</a>
                      <span className={`m est-${x.estado}`}>
                        {x.estado === "enviada" ? "Esperando respuesta" : x.estado === "aceptada" ? "¡Te eligieron!" : "No elegida"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="lead">
                Todavía no te postulaste. <a href="/red/proyectos">Mirá los proyectos abiertos</a>.
              </p>
            )}
            {trabajos && trabajos.length > 0 && (
              <>
                <h2 className="t-sub">Mis trabajos</h2>
                <ul className="proys">
                  {(trabajos as Proyecto[]).map((p) => (
                    <TarjetaProyecto key={p.id} p={p} />
                  ))}
                </ul>
              </>
            )}
          </>
        )}

        <h2 className="t-sub">Mis proyectos publicados</h2>
        {mios?.length ? (
          <ul className="lista-simple">
            {(mios as Proyecto[]).map((p) => (
              <li key={p.id}>
                <a href={`/red/proyectos/${p.id}`}>{p.titulo}</a>
                <span className={`m est-${p.estado}`}>{estados[p.estado]}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="lead">No publicaste proyectos.</p>
        )}
      </div>
    </section>
  );
}
