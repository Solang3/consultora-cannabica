import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormClave, FormPerfil } from "@/components/red/Formularios";
import type { Experiencia, Perfil } from "@/lib/red";
import { supabase, usuarioId } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mi perfil" };

export default async function PaginaPerfil({ searchParams }: { searchParams: Promise<{ tipo?: string; bienvenida?: string }> }) {
  const id = await usuarioId();
  if (!id) redirect("/red/entrar");
  const { tipo, bienvenida } = await searchParams;
  const db = await supabase();
  const [{ data: perfil }, { data: exp }] = await Promise.all([
    db.from("perfiles").select("*").eq("id", id).maybeSingle(),
    db.from("experiencias").select("id,titulo,lugar,periodo").eq("perfil_id", id).order("orden"),
  ]);
  return (
    <section className="band chica">
      <div className="in">
        <h1 className="t-red">{bienvenida ? "Ya estás en La Red" : perfil ? "Mi perfil" : "Armá tu perfil"}</h1>
        {bienvenida && perfil && (
          <p className="dash-aviso">
            {perfil.tipo === "profesional"
              ? "12/12 te armó el perfil. Completalo con tu experiencia, especialidades y zona: así te encuentran."
              : "Tu organización ya puede publicar proyectos. Revisá estos datos y después publicá el primero."}
          </p>
        )}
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
        {perfil && <FormClave />}
      </div>
    </section>
  );
}
