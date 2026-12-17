import { extracciones } from "@/lib/contenido";

export function Extracciones() {
  return (
    <section className="band extr" id="extracciones">
      <div className="in">
        <h2 data-kin="">Extracciones</h2>
        <div className="cols">
          <p className="grande">{extracciones.frase}</p>
          <p className="lead">{extracciones.texto}</p>
        </div>
        <div className="grupos">
          {extracciones.grupos.map((g) => (
            <div key={g.nombre}>
              <h3>{g.nombre}</h3>
              <ul>
                {g.metodos.map((m) => (
                  <li key={m.nombre}>
                    <h4>{m.nombre}</h4>
                    <p>{m.detalle}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="pie">
          <p className="note">{extracciones.nota}</p>
          <a className="b" href="#contacto" data-pick="Extracciones">
            Pedir presupuesto
          </a>
        </div>
      </div>
    </section>
  );
}
