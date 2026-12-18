"use client";

import { useActionState, useState } from "react";
import { invitar, type EstadoInv } from "@/app/red/admin/acciones";

export function Copiar({ texto, etiqueta = "Copiar link" }: { texto: string; etiqueta?: string }) {
  const [hecho, setHecho] = useState(false);
  return (
    <button
      type="button"
      className="b b-3 b-chico"
      onClick={async () => {
        await navigator.clipboard.writeText(texto);
        setHecho(true);
        setTimeout(() => setHecho(false), 2000);
      }}
    >
      <span aria-live="polite">{hecho ? "Copiado" : etiqueta}</span>
    </button>
  );
}

export function FormInvitar() {
  const [s, accion, pendiente] = useActionState(invitar, {} as EstadoInv);
  const [tipo, setTipo] = useState<"profesional" | "ong">("profesional");
  return (
    <form className="inv-form" action={accion} key={s.ok ? s.email : undefined}>
      <fieldset className="seg">
        <legend className="sr">Qué tipo de cuenta</legend>
        {(
          [
            ["profesional", "Profesional"],
            ["ong", "ONG o club"],
          ] as const
        ).map(([v, t]) => (
          <label key={v} className={tipo === v ? "on" : undefined}>
            <input type="radio" name="tipo" value={v} checked={tipo === v} onChange={() => setTipo(v)} />
            {t}
          </label>
        ))}
      </fieldset>
      <p className="s">
        {tipo === "ong"
          ? "Al entrar, la organización queda habilitada para publicar proyectos."
          : "Al entrar, va directo a completar el perfil que le armás acá."}
      </p>
      <div className="inv-grid">
        <label>
          Mail
          <input name="email" type="email" required autoComplete="off" inputMode="email" />
        </label>
        <label>
          {tipo === "ong" ? "Nombre de la organización" : "Nombre y apellido"}
          <input name="nombre" maxLength={80} autoComplete="off" />
        </label>
        <label>
          {tipo === "ong" ? "Quién la representa (opcional)" : "Rol o título (opcional)"}
          <input
            name="rol"
            maxLength={80}
            autoComplete="off"
            placeholder={tipo === "ong" ? "Ej.: Presidenta" : "Ej.: Ingeniero agrónomo"}
          />
        </label>
      </div>
      <label>
        Mensaje personal (opcional)
        <textarea name="mensaje" rows={2} maxLength={600} placeholder="Va en el mail, arriba del botón." />
      </label>
      <div className="inv-pie">
        <button className="b" disabled={pendiente}>
          {pendiente ? "Mandando…" : "Mandar invitación"}
        </button>
      </div>
      {(s.ok || s.error) && (
        <div role="status" className={s.error ? "msj err" : s.mandado ? "msj" : "msj aviso"}>
          {s.error ?? s.ok}
          {s.link && !s.mandado && (
            <span className="inv-link">
              <code>{s.link}</code>
              <Copiar texto={s.link} />
            </span>
          )}
        </div>
      )}
    </form>
  );
}
