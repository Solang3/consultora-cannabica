import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { destinoAlEntrar, supabase } from "@/lib/supabase/server";

/** Link del mail: entra con ?code= (PKCE) o con ?token_hash=&type=. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const destino = request.nextUrl.clone();
  destino.search = "";
  const db = await supabase();
  const code = q.get("code");
  const token_hash = q.get("token_hash");
  const type = q.get("type") as EmailOtpType | null;

  const { error } = code
    ? await db.auth.exchangeCodeForSession(code)
    : token_hash && type
      ? await db.auth.verifyOtp({ token_hash, type })
      : { error: true };

  if (error) {
    destino.pathname = "/red/entrar";
    destino.searchParams.set("error", "link");
    return NextResponse.redirect(destino);
  }
  return NextResponse.redirect(new URL(await destinoAlEntrar(), request.nextUrl.origin));
}
