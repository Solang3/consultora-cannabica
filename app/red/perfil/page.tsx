import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormPerfil } from "@/components/red/Formularios";
import type { Experiencia, Perfil } from "@/lib/red";
import { supabase, usuarioId } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mi perfil" };

export default async function PaginaPerfil({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const id = await usuarioId();
  if (!id) redirect("/red/entrar");
  const { tipo } = await searchParams;
  const db = await supabase();
  const [{ data: perfil }, { data: exp }] = await Promise.all([
    db.from("perfiles").select("*").eq("id", id).maybeSingle(),
    db.from("experiencias").select("id,titulo,lugar,periodo").eq("perfil_id", id).order("orden"),
  ]);
  return (
    <section className="band chica">
      <div className="in">
        <h1 className="t-red">{perfil ? "Mi perfil" : "Armá tu perfil"}</h1>
        {perfil?.tipo === "profesional" && (
          <p className="lead">
            Así te ven los clientes: <a href={`/red/p/${perfil.slug}`}>ver mi perfil público</a>.
          </p>
        )}
        <FormPerfil
          perfil={perfil as Perfil | null}
          experiencia={(exp ?? []) as Experiencia[]}
          tipoInicial={tipo === "profesional" ? "profesional" : "cliente"}
        />
      </div>
    </section>
  );
}
