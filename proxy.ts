import type { NextRequest } from "next/server";
import { renovarSesion } from "@/lib/supabase/proxy";

export function proxy(request: NextRequest) {
  return renovarSesion(request);
}

// Solo la red usa sesión; el resto del sitio queda estático.
export const config = { matcher: ["/red/:path*"] };
