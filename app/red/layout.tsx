import type { Metadata } from "next";
import { puedoPublicar, redConectada, supabase, usuarioId } from "@/lib/supabase/server";
import "@fontsource-variable/inter";
import "./red.css";

export const metadata: Metadata = {
  title: { default: "La Red · 12/12", template: "%s · La Red · 12/12" },
  description:
    "Profesionales del cannabis con reputación verificada: agrónomos, abogados, directores de cultivo, instaladores y extractores.",
};

export default async function LayoutRed({ children }: { children: React.ReactNode }) {
  const id = await usuarioId();
  const publica = await puedoPublicar();
  const admin = id ? (await (await supabase()).rpc("soy_admin")).data === true : false;
  return (
    <div className="red">
      <header>
        <a className="logo" href="/red" aria-label="La Red de 12/12, inicio">
          12/12
        </a>
        <nav aria-label="La Red">
          <a href="/red">Profesionales</a>
          <a href="/red/proyectos">Proyectos</a>
          {publica && <a href="/red/publicar">Publicar</a>}
          {admin && (
            <a className="nav-admin" href="/red/admin">
              Admin
            </a>
          )}
          <a className="nav-cta" href={id ? "/red/panel" : "/red/entrar"}>
            {id ? "Mi panel" : "Entrar"}
          </a>
        </nav>
      </header>
      <main>
        {!redConectada && (
          <p className="aviso-red" role="status">
            La red todavía no está conectada a la base de datos.
          </p>
        )}
        {children}
      </main>
      <footer>
        <p className="k" aria-hidden="true">
          12/12
        </p>
        <p>La red de profesionales del cultivo autorizado.</p>
        <p className="pie-l">
          <a href="/">Volver a 12/12</a>
        </p>
      </footer>
    </div>
  );
}
