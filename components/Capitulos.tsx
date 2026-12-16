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
                Valenveras es un escáner de infrarrojo cercano que entra en la mano. Secamos y molemos una muestra de flor
                o de hoja, la escaneamos y el resultado sale en el celular en minutos, en tu sala. Es una medición
                orientativa: no reemplaza un certificado de laboratorio.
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
