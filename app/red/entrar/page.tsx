import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Entrar } from "@/components/red/Formularios";
import { usuarioId } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Entrar" };

export default async function PaginaEntrar({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await usuarioId()) redirect("/red/panel");
  const { error } = await searchParams;
  return (
    <section className="band chica">
      <div className="in">
        <h1 className="t-red">Entrar</h1>
        {error && <p className="msj err">El link venció o ya se usó. Pedí un código nuevo.</p>}
        <Entrar />
      </div>
    </section>
  );
}
