import { Capitulos } from "@/components/Capitulos";
import { Contacto } from "@/components/Contacto";
import { Nosotros } from "@/components/Nosotros";
import { Planes } from "@/components/Planes";
import { Sala } from "@/components/Sala";
import { portada } from "@/lib/contenido";

export default function Home() {
  return (
    <>
      <Sala />
      <header>
        <a className="logo" href="#inicio" aria-label="12/12, inicio">
          12/12
        </a>
        <nav aria-label="Principal">
          <a href="#salas">Servicios</a>
          <a href="#laboratorio">Laboratorio</a>
          <a href="#nosotros">Nosotros</a>
          <a href="#planes">Paquetes</a>
          <a href="#contacto">Contacto</a>
        </nav>
      </header>
      <main>
        <section className="hero" id="inicio" data-s="0">
          <div>
            <h1>
              {portada.linea1}
              <br />
              {portada.linea2}
            </h1>
            <p>
              Armamos tu sala, planificamos tus ciclos y medimos tu cosecha con laboratorio portátil. Bajá y mirá cómo
              se arma.
            </p>
            <a className="b" href="#planes">
              Ver paquetes
            </a>
          </div>
        </section>
        <Capitulos />
        <Nosotros />
        <Planes />
        <section id="contacto" data-s="8">
          <Contacto />
          <footer>
            <p className="k" data-kin="" aria-hidden="true">
              12/12
            </p>
            <p>Doce horas de luz, doce de oscuridad. Así empieza la floración.</p>
            <p className="pie-l">
              <a href="/carrera">Carrera</a>
            </p>
          </footer>
        </section>
      </main>
    </>
  );
}
