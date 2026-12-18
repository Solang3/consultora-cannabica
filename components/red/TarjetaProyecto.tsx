import { estados, fecha, type Proyecto } from "@/lib/red";

export function TarjetaProyecto({ p, postulaciones }: { p: Proyecto; postulaciones?: number }) {
  return (
    <li className="proy">
      <a href={`/red/proyectos/${p.id}`}>
        <div className="proy-top">
          <span className={`m est-${p.estado}`}>{estados[p.estado]}</span>
          <span className="s">{fecha(p.creado)}</span>
        </div>
        <h3>{p.titulo}</h3>
        <p className="dato">{[p.zona, p.escala, p.plazo].filter(Boolean).join(" · ")}</p>
        {p.busca.length > 0 && (
          <ul className="chips">
            {p.busca.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        {postulaciones !== undefined && (
          <p className="s">{postulaciones === 1 ? "1 postulación" : `${postulaciones} postulaciones`}</p>
        )}
      </a>
    </li>
  );
}
