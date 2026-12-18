import { TarjetaPro } from "@/components/red/TarjetaPro";
import { especialidades, reglas, type Perfil, type Reputacion } from "@/lib/red";
import { redConectada, supabase } from "@/lib/supabase/server";

type Busqueda = { q?: string; esp?: string; zona?: string; orden?: string };

async function buscar(b: Busqueda) {
  if (!redConectada) return [];
  const db = await supabase();
  let consulta = db.from("perfiles").select("*").eq("tipo", "profesional").limit(200);
  if (b.esp && (especialidades as readonly string[]).includes(b.esp)) consulta = consulta.contains("especialidades", [b.esp]);
  const limpio = (s?: string) => (s ?? "").replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 60);
  if (limpio(b.zona)) consulta = consulta.ilike("zona", `%${limpio(b.zona)}%`);
  const q = limpio(b.q);
  if (q) consulta = consulta.or(`nombre.ilike.%${q}%,rol.ilike.%${q}%,bio.ilike.%${q}%`);
  const { data: perfiles } = await consulta;
  if (!perfiles?.length) return [];
  const { data: reps } = await db
    .from("reputacion")
    .select("*")
    .in(
      "perfil_id",
      perfiles.map((p) => p.id),
    );
  const rep = new Map((reps ?? []).map((r) => [r.perfil_id as string, r as Reputacion]));
  const lista = (perfiles as Perfil[]).map((p) => ({ p, r: rep.get(p.id) ?? null }));
  const puntaje = (x: (typeof lista)[number]) =>
    b.orden === "proyectos" ? (x.r?.proyectos ?? 0) : (x.r?.nota ?? 0) * 10 + (x.p.verificado ? 5 : 0);
  return lista.sort((a, c) => puntaje(c) - puntaje(a));
}

export default async function Red({ searchParams }: { searchParams: Promise<Busqueda> }) {
  const b = await searchParams;
  const lista = await buscar(b);
  const filtrando = Boolean(b.q || b.esp || b.zona);

  return (
    <section className="band">
      <div className="in">
        <div className="red-hero">
          <div>
            <p className="eti">La Red de 12/12</p>
            <h1>
              Profesionales del cultivo, <em>con reputación real</em>
            </h1>
            <p className="lead">
              Agrónomos, abogados, directores de cultivo, instaladores y extractores. Cada reseña viene de un proyecto
              cerrado dentro de la red.
            </p>
          </div>
          <div className="tarjeta">
            <ol className="como">
              <li>Armás tu perfil con tu experiencia.</li>
              <li>12/12 publica proyectos y te postulás.</li>
              <li>Cada trabajo cerrado suma reseñas a tu reputación.</li>
            </ol>
            <div className="acciones">
              <a className="b" href="/red/perfil?tipo=profesional">
                Sumarme como profesional
              </a>
              <a className="b b-3" href="/red/proyectos">
                Ver proyectos
              </a>
            </div>
          </div>
        </div>

        <h2 id="t-pros" className="sr">
          Profesionales
        </h2>
        <form className="filtros" role="search" aria-labelledby="t-pros">
          <label>
            Buscar
            <input name="q" defaultValue={b.q} placeholder="Nombre, rol o tema" />
          </label>
          <label>
            Especialidad
            <select name="esp" defaultValue={b.esp ?? ""}>
              <option value="">Todas</option>
              {especialidades.map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
          </label>
          <label>
            Zona
            <input name="zona" defaultValue={b.zona} placeholder="Ciudad o provincia" />
          </label>
          <label>
            Ordenar por
            <select name="orden" defaultValue={b.orden ?? "reputacion"}>
              <option value="reputacion">Reputación</option>
              <option value="proyectos">Proyectos cerrados</option>
            </select>
          </label>
          <button className="b">Filtrar</button>
        </form>

        {lista.length ? (
          <>
            <p className="resultados">
              {lista.length === 1 ? "1 profesional" : `${lista.length} profesionales`}
              {filtrando && (
                <>
                  {" "}
                  · <a href="/red">Quitar filtros</a>
                </>
              )}
            </p>
            <ul className="pros">
              {lista.map(({ p, r }) => (
                <TarjetaPro key={p.id} p={p} r={r} />
              ))}
            </ul>
          </>
        ) : (
          <div className="caja vacio">
            <p className="grande">{filtrando ? "No encontramos a nadie con esos filtros." : "La red se está armando."}</p>
            <p>
              {filtrando ? (
                <a href="/red">Ver todos</a>
              ) : (
                <>
                  ¿Sos profesional del cultivo? <a href="/red/perfil?tipo=profesional">Armá tu perfil</a> y sé de los
                  primeros.
                </>
              )}
            </p>
          </div>
        )}

        <ul className="reglas" aria-label="Cómo funciona la reputación">
          {reglas.map((r) => (
            <li key={r.titulo}>
              <h3>{r.titulo}</h3>
              <p>{r.texto}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
