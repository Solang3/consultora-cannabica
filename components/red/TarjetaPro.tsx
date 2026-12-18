import { esDestacado, type Perfil, type Reputacion } from "@/lib/red";
import { Estrellas } from "./Estrellas";

export function TarjetaPro({ p, r }: { p: Perfil; r?: Reputacion | null }) {
  return (
    <li className="pro">
      <a href={`/red/p/${p.slug}`}>
        <div className="pro-top">
          <span className="ini" aria-hidden="true">
            {p.nombre
              .split(" ")
              .map((x) => x[0])
              .slice(0, 2)
              .join("")}
          </span>
          <div className="marcas">
            {esDestacado(p, r) && <span className="m m-top">Destacado</span>}
            {p.verificado && <span className="m m-ok">Verificado</span>}
            {!p.disponible && <span className="m">Sin cupo</span>}
          </div>
        </div>
        <h3>{p.nombre}</h3>
        <p className="rol">
          {[p.rol, p.zona].filter(Boolean).join(" · ")}
        </p>
        <Estrellas nota={r?.nota ?? null} cantidad={r?.cantidad ?? 0} />
        <p className="dato">
          {r?.proyectos ?? 0} proyectos cerrados en la red{p.anios ? ` · ${p.anios} años de experiencia` : ""}
        </p>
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
