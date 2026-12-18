import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Entrar } from "@/components/red/Formularios";
import { usuarioId } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Entrar" };

export default async function PaginaEntrar({ searchParams }: { searchParams: Promise<{ error?: string; invitacion?: string }> }) {
  if (await usuarioId()) redirect("/red/panel");
  const { error, invitacion } = await searchParams;
  const email = invitacion && /^[^@\s]+@[^@\s]+$/.test(invitacion) ? invitacion.toLowerCase() : "";
  return (
    <section className="band chica">
      <div className="in">
        <h1 className="t-red">{email ? "Te invitaron a La Red" : "Entrar"}</h1>
        {email && <p className="lead">Creá tu cuenta con este mail y te llevamos a tu perfil.</p>}
        {error && <p className="msj err">El link venció o ya se usó. Pedí un código nuevo.</p>}
        <Entrar email={email} invitado={Boolean(email)} />
      </div>
    </section>
  );
}
