"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { aSlug, especialidades } from "@/lib/red";
import { destinoAlEntrar, supabase, usuarioId } from "@/lib/supabase/server";

export type Estado = { error?: string; ok?: string; email?: string };

const txt = (d: FormData, k: string) => String(d.get(k) ?? "").trim();
const opc = (d: FormData, k: string) => txt(d, k) || null;
const lista = (d: FormData, k: string) =>
  d.getAll(k).map(String).filter((e) => (especialidades as readonly string[]).includes(e));

async function sesion() {
  const id = await usuarioId();
  if (!id) redirect("/red/entrar");
  return { id, db: await supabase() };
}

/* Entrar con un código por mail, sin contraseña. */

export async function enviarCodigo(_: Estado, d: FormData): Promise<Estado> {
  const email = txt(d, "email").toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Revisá el mail." };
  const h = await headers();
  const origen = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const { error } = await (await supabase()).auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origen}/red/auth/confirmar` },
  });
  if (error) return { error: "No pudimos mandar el mail. Probá de nuevo en un rato." };
  return { email, ok: "Te mandamos un mail con un código y un link para entrar." };
}

export async function verificarCodigo(_: Estado, d: FormData): Promise<Estado> {
  const email = txt(d, "email");
  const token = txt(d, "codigo").replace(/\s/g, "");
  const { error } = await (await supabase()).auth.verifyOtp({ email, token, type: "email" });
  if (error) return { email, error: "El código no es válido o venció. Pedí uno nuevo." };
  redirect(await destinoAlEntrar());
}

/* Entrar con mail y contraseña. */

const mailOk = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

export async function entrarConClave(_: Estado, d: FormData): Promise<Estado> {
  const email = txt(d, "email").toLowerCase();
  const password = String(d.get("clave") ?? "");
  if (!mailOk(email) || !password) return { email, error: "Completá mail y contraseña." };
  const { error } = await (await supabase()).auth.signInWithPassword({ email, password });
  if (error)
    return {
      email,
      error:
        error.code === "email_not_confirmed"
          ? "Todavía no confirmaste tu mail. Buscá el link que te mandamos."
          : "Mail o contraseña incorrectos. Si nunca pusiste contraseña, entrá con código.",
    };
  redirect(await destinoAlEntrar());
}

export async function crearCuenta(_: Estado, d: FormData): Promise<Estado> {
  const email = txt(d, "email").toLowerCase();
  const password = String(d.get("clave") ?? "");
  if (!mailOk(email)) return { email, error: "Revisá el mail." };
  if (password.length < 8) return { email, error: "La contraseña tiene que tener al menos 8 caracteres." };
  if (password !== String(d.get("clave2") ?? "")) return { email, error: "Las contraseñas no coinciden." };
  const { data, error } = await (await supabase()).auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await origen()}/red/auth/confirmar` },
  });
  if (error)
    return {
      email,
      error:
        error.code === "user_already_exists"
          ? "Ya hay una cuenta con ese mail. Entrá con tu contraseña o con código."
          : error.code === "weak_password"
            ? "Elegí una contraseña más difícil."
            : "No pudimos crear la cuenta. Probá de nuevo en un rato.",
    };
  if (data.session) redirect(await destinoAlEntrar());
  return { email, ok: "Listo. Te mandamos un mail para confirmar tu cuenta: abrí el link y entrás." };
}

export async function cambiarClave(_: Estado, d: FormData): Promise<Estado> {
  const { db } = await sesion();
  const password = String(d.get("clave") ?? "");
  if (password.length < 8) return { error: "La contraseña tiene que tener al menos 8 caracteres." };
  if (password !== String(d.get("clave2") ?? "")) return { error: "Las contraseñas no coinciden." };
  const { error } = await db.auth.updateUser({ password });
  if (error) return { error: error.code === "same_password" ? "Es la misma que ya tenías." : "No se pudo cambiar. Probá de nuevo." };
  return { ok: "Contraseña guardada. La próxima vez podés entrar con mail y contraseña." };
}

async function origen() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

export async function salir() {
  await (await supabase()).auth.signOut();
  redirect("/red");
}

/* Perfil */

export async function guardarPerfil(_: Estado, d: FormData): Promise<Estado> {
  const { id, db } = await sesion();
  const nombre = txt(d, "nombre");
  if (nombre.length < 2) return { error: "Poné tu nombre." };
  const tipo = txt(d, "tipo") === "profesional" ? "profesional" : "cliente";
  const enlace = opc(d, "enlace");
  if (enlace && !enlace.startsWith("https://")) return { error: "El link tiene que empezar con https://" };
  const anios = txt(d, "anios") ? Number(txt(d, "anios")) : null;

  const { data: actual } = await db.from("perfiles").select("slug").eq("id", id).maybeSingle();
  let slug = actual?.slug;
  if (!slug) {
    const base = aSlug(nombre).padEnd(3, "x");
    const { count } = await db.from("perfiles").select("id", { count: "exact", head: true }).like("slug", `${base}%`);
    slug = count ? `${base}-${count + 1}` : base;
  }

  const fila = {
    id,
    slug,
    tipo,
    nombre,
    rol: opc(d, "rol"),
    zona: opc(d, "zona"),
    bio: opc(d, "bio"),
    especialidades: tipo === "profesional" ? lista(d, "especialidades") : [],
    anios: anios !== null && Number.isFinite(anios) ? Math.round(anios) : null,
    enlace,
    disponible: d.get("disponible") === "on",
  };
  const { error } = await db.from("perfiles").upsert(fila);
  if (error) return { error: "No se pudo guardar. Revisá los datos." };

  // Experiencia: se reemplaza entera.
  let exp: { titulo: string; lugar: string; periodo: string }[] = [];
  try {
    exp = JSON.parse(txt(d, "experiencia") || "[]");
  } catch {}
  await db.from("experiencias").delete().eq("perfil_id", id);
  const filas = exp
    .filter((e) => e.titulo?.trim())
    .slice(0, 12)
    .map((e, orden) => ({
      perfil_id: id,
      titulo: e.titulo.trim().slice(0, 120),
      lugar: e.lugar?.trim().slice(0, 120) || null,
      periodo: e.periodo?.trim().slice(0, 40) || null,
      orden,
    }));
  if (filas.length) await db.from("experiencias").insert(filas);

  revalidatePath("/red", "layout");
  return { ok: "Guardado." };
}

/* Proyectos */

export async function publicarProyecto(_: Estado, d: FormData): Promise<Estado> {
  const { id, db } = await sesion();
  const { data: perfil } = await db.from("perfiles").select("id").eq("id", id).maybeSingle();
  if (!perfil) return { error: "Primero completá tu perfil." };
  const { data: habilitada } = await db.rpc("puedo_publicar");
  if (habilitada !== true) return { error: "Por ahora los proyectos los publica 12/12." };
  const titulo = txt(d, "titulo");
  const descripcion = txt(d, "descripcion");
  if (titulo.length < 5) return { error: "El título es muy corto." };
  if (descripcion.length < 20) return { error: "Contanos un poco más del proyecto." };
  const { data, error } = await db
    .from("proyectos")
    .insert({
      cliente_id: id,
      titulo,
      descripcion,
      busca: lista(d, "busca"),
      zona: opc(d, "zona"),
      escala: opc(d, "escala"),
      plazo: opc(d, "plazo"),
      presupuesto: opc(d, "presupuesto"),
    })
    .select("id")
    .single();
  if (error || !data) return { error: "No se pudo publicar. Probá de nuevo." };
  revalidatePath("/red/proyectos");
  redirect(`/red/proyectos/${data.id}`);
}

export async function postularse(_: Estado, d: FormData): Promise<Estado> {
  const { id, db } = await sesion();
  const proyecto = txt(d, "proyecto");
  const mensaje = txt(d, "mensaje");
  if (mensaje.length < 10) return { error: "Contale al cliente cómo lo encararías." };
  const { error } = await db.from("postulaciones").insert({ proyecto_id: proyecto, profesional_id: id, mensaje });
  if (error) return { error: error.code === "23505" ? "Ya te postulaste." : "No se pudo enviar. ¿Tu perfil es de profesional?" };
  revalidatePath(`/red/proyectos/${proyecto}`);
  return { ok: "Postulación enviada. Te avisamos en tu panel cuando te respondan." };
}

export async function aceptar(d: FormData) {
  const { db } = await sesion();
  await db.rpc("aceptar_postulacion", { postulacion: txt(d, "postulacion") });
  revalidatePath(`/red/proyectos/${txt(d, "proyecto")}`);
}

export async function cambiarEstado(d: FormData) {
  const { id, db } = await sesion();
  const estado = txt(d, "estado");
  if (estado !== "cerrado" && estado !== "cancelado") return;
  await db.from("proyectos").update({ estado }).eq("id", txt(d, "proyecto")).eq("cliente_id", id);
  revalidatePath(`/red/proyectos/${txt(d, "proyecto")}`);
}

/* Reseñas */

export async function resenar(_: Estado, d: FormData): Promise<Estado> {
  const { id, db } = await sesion();
  const n = (k: string) => Number(txt(d, k));
  const [calidad, plazos, comunicacion] = [n("calidad"), n("plazos"), n("comunicacion")];
  if (![calidad, plazos, comunicacion].every((x) => x >= 1 && x <= 5)) return { error: "Elegí las tres notas." };
  const texto = txt(d, "texto");
  if (texto.length < 10) return { error: "Escribí al menos una frase." };
  const proyecto = txt(d, "proyecto");
  const { error } = await db.from("resenas").insert({
    proyecto_id: proyecto,
    autor_id: id,
    destinatario_id: txt(d, "destinatario"),
    calidad,
    plazos,
    comunicacion,
    texto,
  });
  if (error) return { error: error.code === "23505" ? "Ya calificaste este proyecto." : "No se pudo guardar la reseña." };
  revalidatePath("/red", "layout");
  return { ok: "Gracias. Se publica cuando la otra parte califique, o en 14 días." };
}

export async function responder(_: Estado, d: FormData): Promise<Estado> {
  const { db } = await sesion();
  const texto = txt(d, "texto");
  if (texto.length < 3) return { error: "Escribí tu respuesta." };
  const { error } = await db.rpc("responder_resena", { resena: txt(d, "resena"), texto: texto.slice(0, 800) });
  if (error) return { error: "No se pudo responder." };
  revalidatePath("/red", "layout");
  return { ok: "Respuesta publicada." };
}

/* Admin */

export async function verificar(d: FormData) {
  const { db } = await sesion();
  const { data: admin } = await db.rpc("soy_admin");
  if (!admin) return;
  await db.from("perfiles").update({ verificado: d.get("valor") === "si" }).eq("id", txt(d, "perfil"));
  revalidatePath("/red", "layout");
}
