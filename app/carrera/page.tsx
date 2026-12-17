import type { Metadata } from "next";
import { Carrera } from "@/components/Carrera";

export const metadata: Metadata = {
  title: "Carrera · 12/12",
  description: "Trabajá con 12/12: cultivo, armado de salas, laboratorio, y atención y ventas. Mandanos tu CV.",
};

export default function PaginaCarrera() {
  return (
    <>
      <header>
        <a className="logo" href="/" aria-label="12/12, inicio">
          12/12
        </a>
        <nav aria-label="Principal">
          <a href="/#salas">Servicios</a>
          <a href="/#planes">Paquetes</a>
          <a href="/#contacto">Contacto</a>
        </nav>
      </header>
      <main>
        <Carrera />
        <footer>
          <p className="k" aria-hidden="true">
            12/12
          </p>
          <p>Doce horas de luz, doce de oscuridad. Así empieza la floración.</p>
          <p className="pie-l">
            <a href="/">Volver al inicio</a>
          </p>
        </footer>
      </main>
    </>
  );
}
