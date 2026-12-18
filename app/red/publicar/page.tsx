import type { Metadata } from "next";
import { FormProyecto } from "@/components/red/Formularios";
import { supabase, usuarioId } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Publicar un proyecto" };

export default async function Publicar() {
  const id = await usuarioId();
  const tienePerfil = id
    ? Boolean((await (await supabase()).from("perfiles").select("id").eq("id", id).maybeSingle()).data)
    : false;
  return (
    <section className="band chica">
      <div className="in">
        <h1 className="t-red">Publicá tu proyecto</h1>
        <p className="lead">
          Contá qué necesitás. Los profesionales de la red se postulan, mirás sus perfiles y reseñas, y elegís.
        </p>
        {!id ? (
          <p className="caja">
            Para publicar, <a href="/red/entrar">entrá con tu mail</a>. Tarda un minuto y no usa contraseña.
          </p>
        ) : !tienePerfil ? (
          <p className="caja">
            Antes de publicar, <a href="/red/perfil">completá tu perfil</a>.
          </p>
        ) : (
          <FormProyecto />
        )}
      </div>
    </section>
  );
}
