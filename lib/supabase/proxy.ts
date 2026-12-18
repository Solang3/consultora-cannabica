import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Renueva la sesión de Supabase en cada pedido a /red. */
export async function renovarSesion(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let respuesta = NextResponse.next({ request });
  if (!url || !key) return respuesta;

  const cliente = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(lista, headers) {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
        Object.entries(headers).forEach(([k, v]) => respuesta.headers.set(k, v));
      },
    },
  });
  // No poner nada entre createServerClient y getClaims.
  await cliente.auth.getClaims();
  return respuesta;
}
