const remitente = "La Red de 12/12 <red@docedoce.work>";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type Invitacion = {
  email: string;
  nombre: string | null;
  tipo: "ong" | "profesional";
  mensaje: string | null;
  link: string;
};

/** Manda la invitación por Resend. Devuelve false si no hay clave o si falló. */
export async function mandarInvitacion(inv: Invitacion): Promise<boolean> {
  const clave = process.env.RESEND_API_KEY;
  if (!clave) return false;
  const hola = inv.nombre ? `Hola, ${inv.nombre}:` : "Hola:";
  const que =
    inv.tipo === "ong"
      ? "Te invitamos a La Red de 12/12 para que publiques los proyectos de tu organización y elijas profesionales con reputación verificada."
      : "Te invitamos a sumarte como profesional a La Red de 12/12. Ya te armamos el perfil: solo falta que lo completes con tu experiencia.";
  const texto = [hola, "", que, inv.mensaje ? `\n${inv.mensaje}\n` : "", `Entrá acá: ${inv.link}`, "", "12/12"].join("\n");
  const html = `<div style="font-family:Inter,Arial,sans-serif;font-size:16px;line-height:1.5;color:#111;max-width:520px">
<p style="font-weight:800;font-size:22px;margin:0 0 20px">12/12</p>
<p>${esc(hola)}</p>
<p>${esc(que)}</p>
${inv.mensaje ? `<p style="border-left:3px solid #ff2e88;padding-left:12px;color:#333">${esc(inv.mensaje).replace(/\n/g, "<br>")}</p>` : ""}
<p style="margin:28px 0"><a href="${esc(inv.link)}" style="background:#111;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">Entrar a La Red</a></p>
<p style="font-size:13px;color:#666">Entrás con este mail (${esc(inv.email)}). Si no esperabas esta invitación, ignorala.</p>
</div>`;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: remitente,
        to: [inv.email],
        subject: inv.tipo === "ong" ? "Te invitamos a publicar en La Red de 12/12" : "Te invitamos a La Red de 12/12",
        html,
        text: texto,
      }),
      cache: "no-store",
    });
    return r.ok;
  } catch {
    return false;
  }
}
