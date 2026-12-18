import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** La red funciona solo con las variables de Supabase cargadas (ver .env.example). */
export const redConectada = Boolean(url && key);

export async function supabase() {
  if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(lista) {
        try {
          lista.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Desde un Server Component no se pueden escribir cookies; el proxy renueva la sesión.
        }
      },
    },
  });
}

/** Id del usuario con sesión válida, o null. */
export async function usuarioId(): Promise<string | null> {
  if (!redConectada) return null;
  const { data } = await (await supabase()).auth.getClaims();
  return (data?.claims.sub as string | undefined) ?? null;
}
