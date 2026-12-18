import { esDestacado, type Perfil, type Reputacion } from "@/lib/red";
import { Estrellas } from "./Estrellas";

export const iniciales = (nombre: string) =>
  nombre
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export function TarjetaPro({ p, r }: { p: Perfil; r?: Reputacion | null }) {
  return (
    <li className="pro">
      <a href={`/red/p/${p.slug}`}>
        <span className="ini" aria-hidden="true">
          {iniciales(p.nombre)}
        </span>
        <h3>{p.nombre}</h3>
        <p className="rol">{[p.rol, p.zona].filter(Boolean).join(" · ")}</p>
        <div className="marcas">
          {esDestacado(p, r) && <span className="m m-top">Destacado</span>}
          {p.verificado && <span className="m m-ok">Verificado</span>}
          {!p.disponible && <span className="m">Sin cupo</span>}
        </div>
        <div className="pro-datos">
          <Estrellas nota={r?.nota ?? null} cantidad={r?.cantidad ?? 0} />
          <span className="dato">
            {r?.proyectos ?? 0} proyectos{p.anios ? ` · ${p.anios} años` : ""}
          </span>
        </div>
        {p.especialidades.length > 0 && (
          <ul className="chips">
            {p.especialidades.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
      </a>
    </li>
  );
}
