"use client";

import { useState, type FormEvent } from "react";
import { carrera } from "@/lib/contenido";

const opciones = [...carrera.areas.map((a) => a.nombre), "Otra"];

export function Carrera() {
  const [aviso, setAviso] = useState("");

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!carrera.email) return setAviso("Todavía no hay un mail cargado para recibir CV.");
    const d = new FormData(e.currentTarget);
    const asunto = `CV para ${d.get("area")}: ${d.get("nombre")}`;
    const cuerpo = [
      `Hola, soy ${d.get("nombre")} y me interesa el área de ${d.get("area")}.`,
      d.get("cv") ? `Mi CV: ${d.get("cv")}` : "",
      String(d.get("mensaje") ?? ""),
    ]
      .filter(Boolean)
      .join("\n\n");
    window.location.href = `mailto:${carrera.email}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
    setAviso("Abrimos tu correo con el mensaje escrito. Adjuntá tu CV en PDF y envialo.");
  }

  return (
    <section className="band carrera" id="carrera">
      <div className="in">
        <h2 data-kin="">Carrera</h2>
        <div className="cols">
          <div>
            <p className="grande">{carrera.frase}</p>
            <p>{carrera.texto}</p>
            <ul>
              {carrera.areas.map((a) => (
                <li key={a.nombre}>
                  <h3>{a.nombre}</h3>
                  <p>{a.detalle}</p>
                </li>
              ))}
            </ul>
          </div>
          <form className="cv" onSubmit={enviar}>
            <label>
              Nombre
              <input name="nombre" required autoComplete="name" />
            </label>
            <label>
              Área
              <select name="area" defaultValue={opciones[0]}>
                {opciones.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <label>
              <span>
                Link a tu CV o LinkedIn <span className="op">(opcional)</span>
              </span>
              <input name="cv" type="url" inputMode="url" placeholder="https://" />
            </label>
            <label>
              Contanos de vos
              <textarea name="mensaje" rows={5} required placeholder="Experiencia, zona y disponibilidad." />
            </label>
            <button className="b">Enviar CV por mail</button>
            <p role="status">{aviso}</p>
          </form>
        </div>
      </div>
    </section>
  );
}
