"use client";

import { useActionState, useState } from "react";
import {
  cambiarClave,
  crearCuenta,
  entrarConClave,
  enviarCodigo,
  guardarPerfil,
  postularse,
  publicarProyecto,
  resenar,
  responder,
  verificarCodigo,
  type Estado,
} from "@/app/red/acciones";
import { especialidades, type Experiencia, type Perfil } from "@/lib/red";

const inicial: Estado = {};

function Aviso({ s }: { s: Estado }) {
  return (
    <p role="status" className={s.error ? "msj err" : "msj"}>
      {s.error ?? s.ok}
    </p>
  );
}

function Enviar({ children, pendiente }: { children: React.ReactNode; pendiente: boolean }) {
  return (
    <button className="b" disabled={pendiente}>
      {pendiente ? "Un momento…" : children}
    </button>
  );
}

type Modo = "clave" | "crear" | "codigo";

export function Entrar({ email: emailInicial = "", invitado = false }: { email?: string; invitado?: boolean }) {
  const [modo, setModo] = useState<Modo>(invitado ? "crear" : "clave");
  return (
    <div className="entrar">
      <div className="seg" role="tablist" aria-label="Cómo entrar">
        {(
          [
            ["clave", "Con contraseña"],
            ["codigo", "Con código por mail"],
          ] as const
        ).map(([m, t]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={modo === m || (m === "clave" && modo === "crear")}
            onClick={() => setModo(m)}
          >
            {t}
          </button>
        ))}
      </div>
      {modo === "codigo" ? (
        <ConCodigo email={emailInicial} />
      ) : (
        <ConClave key={modo} crear={modo === "crear"} email={emailInicial} cambiar={setModo} />
      )}
    </div>
  );
}

function ConClave({ crear, email, cambiar }: { crear: boolean; email: string; cambiar: (m: Modo) => void }) {
  const [s, accion, pendiente] = useActionState(crear ? crearCuenta : entrarConClave, inicial);
  if (crear && s.ok)
    return (
      <div className="caja">
        <p>
          {s.ok} Revisá <b>{s.email}</b>, también en spam.
        </p>
      </div>
    );
  return (
    <form className="caja" action={accion}>
      <label>
        Tu mail
        <input name="email" type="email" required autoComplete="email" inputMode="email" defaultValue={s.email ?? email} />
      </label>
      <label>
        {crear ? "Elegí una contraseña" : "Contraseña"}
        <input
          name="clave"
          type="password"
          required
          minLength={crear ? 8 : undefined}
          autoComplete={crear ? "new-password" : "current-password"}
        />
      </label>
      {crear && (
        <label>
          Repetila
          <input name="clave2" type="password" required minLength={8} autoComplete="new-password" />
        </label>
      )}
      <Enviar pendiente={pendiente}>{crear ? "Crear cuenta" : "Entrar"}</Enviar>
      <Aviso s={s} />
      <p className="s">
        {crear ? (
          <>
            ¿Ya tenés cuenta?{" "}
            <button type="button" className="link" onClick={() => cambiar("clave")}>
              Entrá
            </button>
          </>
        ) : (
          <>
            ¿Primera vez?{" "}
            <button type="button" className="link" onClick={() => cambiar("crear")}>
              Creá tu cuenta
            </button>
            . ¿Te olvidaste la contraseña? Entrá con código y cambiala desde tu perfil.
          </>
        )}
      </p>
    </form>
  );
}

function ConCodigo({ email: emailInicial }: { email: string }) {
  const [mail, pedir, p1] = useActionState(enviarCodigo, inicial);
  const [cod, verificar, p2] = useActionState(verificarCodigo, inicial);
  const email = cod.email ?? mail.email;

  if (!email)
    return (
      <form className="caja" action={pedir}>
        <label>
          Tu mail
          <input name="email" type="email" required autoComplete="email" inputMode="email" defaultValue={emailInicial} />
        </label>
        <Enviar pendiente={p1}>Mandarme el código</Enviar>
        <p className="s">Sin contraseña: te llega un código por mail. Si es tu primera vez, se crea tu cuenta.</p>
        <Aviso s={mail} />
      </form>
    );

  return (
    <form className="caja" action={verificar}>
      <p>
        {mail.ok} Revisá <b>{email}</b>, también en spam.
      </p>
      <input type="hidden" name="email" value={email} />
      <label>
        Código
        <input name="codigo" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,10}" />
      </label>
      <Enviar pendiente={p2}>Entrar</Enviar>
      <Aviso s={cod} />
    </form>
  );
}

export function FormClave() {
  const [s, accion, pendiente] = useActionState(cambiarClave, inicial);
  return (
    <form className="caja" action={accion}>
      <h2>Contraseña</h2>
      <p className="s">Para entrar con mail y contraseña en vez de pedir un código cada vez.</p>
      <label>
        Nueva contraseña
        <input name="clave" type="password" required minLength={8} autoComplete="new-password" />
      </label>
      <label>
        Repetila
        <input name="clave2" type="password" required minLength={8} autoComplete="new-password" />
      </label>
      <Enviar pendiente={pendiente}>Guardar contraseña</Enviar>
      <Aviso s={s} />
    </form>
  );
}

function Especialidades({ nombre, marcadas }: { nombre: string; marcadas: string[] }) {
  return (
    <fieldset className="checks">
      <legend>{nombre === "busca" ? "Qué profesionales buscás" : "Especialidades"}</legend>
      {especialidades.map((e) => (
        <label key={e}>
          <input type="checkbox" name={nombre} value={e} defaultChecked={marcadas.includes(e)} />
          {e}
        </label>
      ))}
    </fieldset>
  );
}

export function FormPerfil({
  perfil,
  experiencia,
  tipoInicial,
}: {
  perfil: Perfil | null;
  experiencia: Experiencia[];
  tipoInicial: "cliente" | "profesional";
}) {
  const [s, accion, pendiente] = useActionState(guardarPerfil, inicial);
  const [tipo, setTipo] = useState(perfil?.tipo ?? tipoInicial);
  const [exp, setExp] = useState<Experiencia[]>(experiencia.length ? experiencia : [{ titulo: "", lugar: "", periodo: "" }]);
  const cambiar = (i: number, k: keyof Experiencia, v: string) =>
    setExp((x) => x.map((e, j) => (j === i ? { ...e, [k]: v } : e)));
  const pro = tipo === "profesional";

  return (
    <form className="caja" action={accion}>
      <fieldset className="tipo">
        <legend>Uso la red para</legend>
        <label>
          <input type="radio" name="tipo" value="cliente" checked={!pro} onChange={() => setTipo("cliente")} />
          Contratar profesionales
        </label>
        <label>
          <input type="radio" name="tipo" value="profesional" checked={pro} onChange={() => setTipo("profesional")} />
          Ofrecer mi trabajo
        </label>
      </fieldset>
      <label>
        {pro ? "Nombre y apellido" : "Nombre o nombre de tu organización"}
        <input name="nombre" required maxLength={80} defaultValue={perfil?.nombre} autoComplete="name" />
      </label>
      <label>
        Zona
        <input name="zona" maxLength={80} defaultValue={perfil?.zona ?? ""} placeholder="Ciudad o provincia" />
      </label>
      {pro && (
        <>
          <label>
            Rol
            <input name="rol" maxLength={80} defaultValue={perfil?.rol ?? ""} placeholder="Ej.: Ingeniera agrónoma" />
          </label>
          <Especialidades nombre="especialidades" marcadas={perfil?.especialidades ?? []} />
          <label>
            Años de experiencia
            <input name="anios" type="number" min={0} max={60} defaultValue={perfil?.anios ?? ""} />
          </label>
        </>
      )}
      <label>
        {pro ? "Sobre vos y cómo trabajás" : "Sobre vos (opcional)"}
        <textarea name="bio" rows={5} maxLength={1200} defaultValue={perfil?.bio ?? ""} />
      </label>
      {pro && (
        <>
          <label>
            <span>
              Link a LinkedIn, portfolio o CV <span className="op">(opcional)</span>
            </span>
            <input name="enlace" type="url" defaultValue={perfil?.enlace ?? ""} placeholder="https://" />
          </label>
          <fieldset className="exp">
            <legend>Experiencia</legend>
            {exp.map((e, i) => (
              <div key={i} className="exp-fila">
                <input aria-label="Puesto" placeholder="Puesto" value={e.titulo} onChange={(v) => cambiar(i, "titulo", v.target.value)} />
                <input aria-label="Dónde" placeholder="Dónde" value={e.lugar ?? ""} onChange={(v) => cambiar(i, "lugar", v.target.value)} />
                <input aria-label="Período" placeholder="2020 a hoy" value={e.periodo ?? ""} onChange={(v) => cambiar(i, "periodo", v.target.value)} />
                <button type="button" className="x" aria-label="Quitar" onClick={() => setExp((x) => x.filter((_, j) => j !== i))}>
                  ×
                </button>
              </div>
            ))}
            {exp.length < 12 && (
              <button type="button" className="mas" onClick={() => setExp((x) => [...x, { titulo: "", lugar: "", periodo: "" }])}>
                + Agregar experiencia
              </button>
            )}
            <input type="hidden" name="experiencia" value={JSON.stringify(exp)} />
          </fieldset>
          <label className="check">
            <input type="checkbox" name="disponible" defaultChecked={perfil?.disponible ?? true} />
            Tengo cupo para proyectos nuevos
          </label>
        </>
      )}
      <Enviar pendiente={pendiente}>Guardar perfil</Enviar>
      <Aviso s={s} />
    </form>
  );
}

export function FormProyecto() {
  const [s, accion, pendiente] = useActionState(publicarProyecto, inicial);
  return (
    <form className="caja" action={accion}>
      <label>
        Título
        <input name="titulo" required minLength={5} maxLength={120} placeholder="Ej.: Armar una sala de floración de 3 x 3" />
      </label>
      <label>
        Qué necesitás
        <textarea
          name="descripcion"
          required
          minLength={20}
          maxLength={3000}
          rows={6}
          placeholder="Qué tenés hoy, qué querés lograr y si contás con REPROCANN o habilitación."
        />
      </label>
      <Especialidades nombre="busca" marcadas={[]} />
      <div className="dos">
        <label>
          Zona
          <input name="zona" maxLength={80} placeholder="Ciudad o provincia" />
        </label>
        <label>
          Escala
          <input name="escala" maxLength={120} placeholder="Ej.: 2 salas de 4 x 4" />
        </label>
        <label>
          Plazo
          <input name="plazo" maxLength={80} placeholder="Ej.: arrancar en marzo" />
        </label>
        <label>
          <span>
            Presupuesto <span className="op">(opcional)</span>
          </span>
          <input name="presupuesto" maxLength={80} placeholder="Monto y moneda, o «a conversar»" />
        </label>
      </div>
      <Enviar pendiente={pendiente}>Publicar proyecto</Enviar>
      <Aviso s={s} />
    </form>
  );
}

export function FormPostular({ proyecto }: { proyecto: string }) {
  const [s, accion, pendiente] = useActionState(postularse, inicial);
  if (s.ok) return <p className="caja msj">{s.ok}</p>;
  return (
    <form className="caja" action={accion}>
      <input type="hidden" name="proyecto" value={proyecto} />
      <label>
        Cómo lo encararías
        <textarea name="mensaje" required minLength={10} maxLength={2000} rows={5} placeholder="Experiencia parecida, primeros pasos, plazos y cómo cobrás." />
      </label>
      <Enviar pendiente={pendiente}>Postularme</Enviar>
      <Aviso s={s} />
    </form>
  );
}

function Nota({ nombre, titulo }: { nombre: string; titulo: string }) {
  return (
    <fieldset className="nota">
      <legend>{titulo}</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n}>
          <input type="radio" name={nombre} value={n} required />
          <span>{n}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function FormResena({ proyecto, destinatario, nombre }: { proyecto: string; destinatario: string; nombre: string }) {
  const [s, accion, pendiente] = useActionState(resenar, inicial);
  if (s.ok) return <p className="caja msj">{s.ok}</p>;
  return (
    <form className="caja" action={accion}>
      <p className="grande">Calificá a {nombre}</p>
      <input type="hidden" name="proyecto" value={proyecto} />
      <input type="hidden" name="destinatario" value={destinatario} />
      <Nota nombre="calidad" titulo="Calidad del trabajo" />
      <Nota nombre="plazos" titulo="Cumplimiento de plazos" />
      <Nota nombre="comunicacion" titulo="Comunicación" />
      <label>
        Tu reseña
        <textarea name="texto" required minLength={10} maxLength={1500} rows={4} />
      </label>
      <p className="s">Es a ciegas: la otra parte no ve tu nota hasta calificar, o hasta que pasen 14 días.</p>
      <Enviar pendiente={pendiente}>Publicar reseña</Enviar>
      <Aviso s={s} />
    </form>
  );
}

export function FormResponder({ resena }: { resena: string }) {
  const [s, accion, pendiente] = useActionState(responder, inicial);
  if (s.ok) return <p className="msj">{s.ok}</p>;
  return (
    <details className="responder">
      <summary>Responder</summary>
      <form action={accion}>
        <input type="hidden" name="resena" value={resena} />
        <textarea name="texto" required maxLength={800} rows={3} aria-label="Tu respuesta" />
        <p className="s">Podés responder una sola vez.</p>
        <Enviar pendiente={pendiente}>Publicar respuesta</Enviar>
        <Aviso s={s} />
      </form>
    </details>
  );
}
