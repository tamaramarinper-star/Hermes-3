import { NextResponse } from "next/server";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** Cierra la sesión (solo POST, para que un enlace externo no pueda cerrarla). */
export async function POST(request: Request) {
  if (hasSupabase()) await (await createClient()).auth.signOut();
  return NextResponse.redirect(new URL("/login", request.url), 303);
}
