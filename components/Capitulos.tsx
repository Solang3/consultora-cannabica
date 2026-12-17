import { capitulos } from "@/lib/contenido";

export function Capitulos() {
  return capitulos.map(({ id, titulo, escena, tramo, alto, servicios, nota, boton }) => (
    <section key={id} className="ch" id={id} data-s={escena} data-tramo={tramo} style={{ height: `${alto}svh` }}>
      <div className="pin">
        <h2 data-kin="">{titulo}</h2>
        <div className="side">
          <ul>
            {servicios.map((s, i) => (
              <li key={s.nombre} data-n={i} data-of={servicios.length}>
                <h3>{s.nombre}</h3>
                <p>{s.detalle}</p>
              </li>
            ))}
          </ul>
          {nota && <p className="note">{nota}</p>}
          {boton && (
            <a className="b" href="#contacto" data-pick={boton.elige}>
              {boton.texto}
            </a>
          )}
        </div>
      </div>
    </section>
  ));
}
