"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { mandarInvitacion } from "@/lib/correo";
import { supabase, usuarioId } from "@/lib/supabase/server";

export type EstadoInv = { error?: string; ok?: string; link?: string; email?: string; mandado?: boolean };

const txt = (d: FormData, k: string) => String(d.get(k) ?? "").trim();

async function admin() {
  if (!(await usuarioId())) notFound();
  const db = await supabase();
  const { data } = await db.rpc("soy_admin");
  if (data !== true) notFound();
  return db;
}

async function origen() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

const linkPara = async (email: string) => `${await origen()}/red/entrar?invitacion=${encodeURIComponent(email)}`;

export async function invitar(_: EstadoInv, d: FormData): Promise<EstadoInv> {
  const db = await admin();
  const email = txt(d, "email").toLowerCase();
  const tipo = txt(d, "tipo") === "ong" ? "ong" : "profesional";
  const nombre = txt(d, "nombre").slice(0, 80) || null;
  const rol = txt(d, "rol").slice(0, 80) || null;
  const mensaje = txt(d, "mensaje").slice(0, 600) || null;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Revisá el mail." };

  const { data: inv, error } = await db
    .from("invitaciones")
    .insert({ email, tipo, nombre, rol, mensaje })
    .select("id")
    .single();
  if (error || !inv) return { error: "No se pudo guardar la invitación." };

  const link = await linkPara(email);
  const mandado = await mandarInvitacion({ email, nombre, tipo, mensaje, link });
  if (mandado) await db.from("invitaciones").update({ enviada: new Date().toISOString() }).eq("id", inv.id);
  revalidatePath("/red/admin");
  return {
    email,
    link,
    mandado,
    ok: mandado
      ? `Listo, le mandamos la invitación a ${email}.`
      : `Invitación guardada, pero el mail no salió. Mandale este link a ${email} por WhatsApp o como prefieras:`,
  };
}

export async function reenviar(d: FormData) {
  const db = await admin();
  const { data: inv } = await db
    .from("invitaciones")
    .select("id,email,tipo,nombre,mensaje")
    .eq("id", txt(d, "id"))
    .is("aceptada", null)
    .maybeSingle();
  if (!inv) return;
  const ok = await mandarInvitacion({ ...inv, link: await linkPara(inv.email) });
  if (ok) await db.from("invitaciones").update({ enviada: new Date().toISOString() }).eq("id", inv.id);
  revalidatePath("/red/admin");
}

export async function borrarInvitacion(d: FormData) {
  const db = await admin();
  await db.from("invitaciones").delete().eq("id", txt(d, "id")).is("aceptada", null);
  revalidatePath("/red/admin");
}

export async function permisoPublicar(d: FormData) {
  const db = await admin();
  await db.rpc("admin_publicador", { u: txt(d, "usuario"), habilitar: d.get("valor") === "si" });
  revalidatePath("/red", "layout");
}

export async function verificarCuenta(d: FormData) {
  const db = await admin();
  await db.from("perfiles").update({ verificado: d.get("valor") === "si" }).eq("id", txt(d, "usuario"));
  revalidatePath("/red", "layout");
}
