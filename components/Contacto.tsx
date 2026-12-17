"use client";

import { useEffect, useState, type FormEvent } from "react";
import { contacto, planes } from "@/lib/contenido";

const opciones = ["Un servicio puntual", "Análisis de laboratorio", "Post cosecha y extracciones", ...planes.map((p) => `Paquete ${p.nombre}`)];

export function Contacto() {
  const [interes, setInteres] = useState(opciones[0]);
  const [aviso, setAviso] = useState("");

  // Los botones con data-pick de toda la página dejan elegida la opción en el formulario.
  useEffect(() => {
    const elegir = (e: MouseEvent) => {
      const opcion = (e.target as Element).closest<HTMLElement>("[data-pick]")?.dataset.pick;
      if (opcion) setInteres(opcion);
    };
    document.addEventListener("click", elegir);
    return () => document.removeEventListener("click", elegir);
  }, []);

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!contacto.whatsapp) return setAviso("Todavía no hay un WhatsApp cargado para recibir consultas.");
    const datos = new FormData(e.currentTarget);
    const texto = `Hola, soy ${datos.get("nombre")}. Me interesa: ${interes}.\n\n${datos.get("mensaje")}`.trim();
    window.open(`https://wa.me/${contacto.whatsapp}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
    setAviso("Abrimos WhatsApp con tu consulta escrita. Solo falta que la envíes.");
  }

  return (
    <div className="card">
      <div>
        <h2>Mostranos tu espacio</h2>
        <p>Mandanos las medidas y qué querés lograr. Si no sabés qué paquete te conviene, lo vemos juntos.</p>
        <p>
          <b>
            WhatsApp: {contacto.whatsapp ? `+${contacto.whatsapp}` : "[tu número]"}
            <br />
            Instagram: {contacto.instagram}
            <br />
            Zona de trabajo: {contacto.zona}
          </b>
        </p>
        <p className="s">
          Trabajamos con cultivos de cannabis autorizados: personas inscriptas en REPROCANN y organizaciones
          habilitadas.
        </p>
      </div>
      <form onSubmit={enviar}>
        <label>
          Nombre
          <input name="nombre" required autoComplete="name" />
        </label>
        <label>
          Me interesa
          <select value={interes} onChange={(e) => setInteres(e.target.value)}>
            {opciones.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label>
          Medidas y objetivo
          <textarea name="mensaje" rows={5} required />
        </label>
        <button className="b">Escribir por WhatsApp</button>
        <p role="status">{aviso}</p>
      </form>
    </div>
  );
}
