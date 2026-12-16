import { capitulos } from "@/lib/contenido";

export function Capitulos() {
  return capitulos.map(({ id, titulo, escena, alto, servicios }) => (
    <section key={id} className="ch" id={id} data-s={escena} style={{ height: `${alto}svh` }}>
      <div className="pin">
        <h2 data-kin="">{titulo}</h2>
        <div className="side">
          <ul>
            {servicios.map((s, i) => (
              <li key={s.nombre} data-c={escena} data-n={i} data-of={servicios.length}>
                <h3>{s.nombre}</h3>
                <p>{s.detalle}</p>
              </li>
            ))}
          </ul>
          {id === "laboratorio" && (
            <>
              <p className="note">
                Mide flor seca y molida en el momento. Es una medición orientativa y no reemplaza un certificado de
                laboratorio.
              </p>
              <a className="b" href="#contacto" data-pick="Análisis de laboratorio">
                Pedir un análisis
              </a>
            </>
          )}
        </div>
      </div>
    </section>
  ));
}
