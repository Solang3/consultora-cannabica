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
    <>
      <section className="band red-hero">
        <div className="in">
          <p className="eti">Pool de profesionales</p>
          <h1>La Red</h1>
          <p className="grande">Contá tu proyecto. Elegí a quien ya lo hizo bien.</p>
          <p className="lead">
            Agrónomos, abogados, directores de cultivo, instaladores y extractores, con reseñas de clientes reales.
            Publicás lo que necesitás, te llegan postulaciones y elegís con datos.
          </p>
          <div className="acciones">
            <a className="b" href="/red/publicar">
              Publicar un proyecto
            </a>
            <a className="b b-2" href="/red/perfil?tipo=profesional">
              Sumarme como profesional
            </a>
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="t-pros">
        <div className="in">
          <h2 id="t-pros" className="t-red">
            Profesionales
          </h2>
          <form className="filtros" role="search">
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
            <ul className="pros">
              {lista.map(({ p, r }) => (
                <TarjetaPro key={p.id} p={p} r={r} />
              ))}
            </ul>
          ) : (
            <div className="vacio">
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
        </div>
      </section>

      <section className="band reglas" aria-labelledby="t-rep">
        <div className="in">
          <h2 id="t-rep" className="t-red">
            Cómo funciona la reputación
          </h2>
          <ol className="pasos">
            {reglas.map((r, i) => (
              <li key={r.titulo}>
                <span>0{i + 1}</span>
                <h3>{r.titulo}</h3>
                <p>{r.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
