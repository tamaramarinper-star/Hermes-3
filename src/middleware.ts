import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/** Rutas públicas dentro de zonas protegidas (previsualizaciones sin base de datos). */
const PUBLIC_EXCEPTIONS = ["/b2b/ejemplo", "/b2b/buscar", "/b2b/leads"]; // buscar se protege con código; leads vive en el dispositivo
const PROTECTED_PREFIXES = ["/app", "/b2b", "/admin"];

export async function middleware(request: NextRequest) {
  // Sin Supabase configurado no hay sesión que gestionar: la app sirve solo las páginas públicas.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.next();
  }

  const { response, user } = await updateSession(request);
  const path = request.nextUrl.pathname;

  const isProtected =
    PROTECTED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`)) &&
    !PUBLIC_EXCEPTIONS.some((p) => path === p || path.startsWith(`${p}/`));

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/registro";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|icons/|brand-logo|manifest.webmanifest|sw.js|offline.html|api/stripe/webhook).*)",
  ],
};
