import { NextResponse } from "next/server";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Tras iniciar sesión: la administradora va a /admin y cada negocio a /app. */
export async function GET(request: Request) {
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));
  if (!hasSupabase()) return to("/login?e=config");
  const user = await getSessionUser();
  if (!user) return to("/login");
  if (user.role === "super_admin") return to("/admin");
  if (user.tenantId) return to("/app");
  return to("/login?e=sinperfil");
}
