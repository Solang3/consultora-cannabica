import { Capitulos } from "@/components/Capitulos";
import { Carrera } from "@/components/Carrera";
import { Contacto } from "@/components/Contacto";
import { Extracciones } from "@/components/Extracciones";
import { Nosotros } from "@/components/Nosotros";
import { Planes } from "@/components/Planes";
import { Sala } from "@/components/Sala";
import { lema, portada } from "@/lib/contenido";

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
          <a href="#extracciones">Extracciones</a>
          <a href="#nosotros">Nosotros</a>
          <a href="#planes">Paquetes</a>
          <a href="#carrera">Carrera</a>
          <a href="#contacto">Contacto</a>
          {/* El texto y el estado de este botón los maneja lib/sala.js */}
          <button id="luz" type="button" aria-pressed="false" suppressHydrationWarning>
            Apagar luces
          </button>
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
        <Extracciones />
        <section className="noche" data-s="5">
          <div>
            <h2>
              {lema.linea1}
              <br />
              {lema.linea2}
            </h2>
            <p>{lema.bajada}</p>
          </div>
        </section>
        <Nosotros />
        <Planes />
        <Carrera />
        <section id="contacto" data-s="8">
          <Contacto />
          <footer>
            <p className="k" data-kin="" aria-hidden="true">
              12/12
            </p>
            <p>Doce horas de luz, doce de oscuridad. Así empieza la floración.</p>
          </footer>
        </section>
      </main>
    </>
  );
}
