import { nosotros } from "@/lib/contenido";

export function Nosotros() {
  return (
    <section className="band nos" id="nosotros" data-s="6">
      <div className="in">
        <h2 data-kin="">Quiénes somos</h2>
        <div className="cols">
          <div>
            <p className="grande">{nosotros.frase}</p>
            <p>{nosotros.texto}</p>
          </div>
          <div>
            <h3 className="eti">Nuestra red</h3>
            <ul>
              {nosotros.red.map((p) => (
                <li key={p.titulo}>
                  <h3>{p.titulo}</h3>
                  <p>{p.texto}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <ol className="pasos">
          {nosotros.pasos.map((p, i) => (
            <li key={p.titulo}>
              <span>0{i + 1}</span>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </li>
          ))}
        </ol>
        <p className="pie-l">
          <a className="b" href="/red">
            Conocé La Red de profesionales
          </a>
        </p>
      </div>
    </section>
  );
}
