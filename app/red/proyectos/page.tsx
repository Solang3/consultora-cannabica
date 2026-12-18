import type { Metadata } from "next";
import { TarjetaProyecto } from "@/components/red/TarjetaProyecto";
import { especialidades, type Proyecto } from "@/lib/red";
import { redConectada, supabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Proyectos" };

export default async function Proyectos({ searchParams }: { searchParams: Promise<{ esp?: string }> }) {
  const { esp } = await searchParams;
  let lista: { p: Proyecto; n: number }[] = [];
  if (redConectada) {
    const db = await supabase();
    let q = db.from("proyectos").select("*").eq("estado", "abierto").order("creado", { ascending: false }).limit(100);
    if (esp && (especialidades as readonly string[]).includes(esp)) q = q.contains("busca", [esp]);
    const { data } = await q;
    lista = await Promise.all(
      ((data ?? []) as Proyecto[]).map(async (p) => ({
        p,
        n: ((await db.rpc("cantidad_postulaciones", { p: p.id })).data as number) ?? 0,
      })),
    );
  }
  return (
    <section className="band">
      <div className="in">
        <h1 className="t-red">Proyectos abiertos</h1>
        <p className="lead">Lo que clientes de la red necesitan hoy. Si sos profesional, postulate con tu propuesta.</p>
        <nav className="chips filtro" aria-label="Filtrar por especialidad">
          <a href="/red/proyectos" aria-current={!esp ? "page" : undefined}>
            Todos
          </a>
          {especialidades.map((e) => (
            <a key={e} href={`/red/proyectos?esp=${encodeURIComponent(e)}`} aria-current={esp === e ? "page" : undefined}>
              {e}
            </a>
          ))}
        </nav>
        {lista.length ? (
          <ul className="proys">
            {lista.map(({ p, n }) => (
              <TarjetaProyecto key={p.id} p={p} postulaciones={n} />
            ))}
          </ul>
        ) : (
          <div className="vacio">
            <p className="grande">No hay proyectos abiertos{esp ? ` de ${esp}` : ""} por ahora.</p>
            <p>
              <a href="/red/publicar">Publicá el tuyo</a>.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
