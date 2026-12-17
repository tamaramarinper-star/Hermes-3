import { NextResponse } from "next/server";
import { z } from "zod";
import { searchPlaces } from "@/lib/b2b/places";
import { requireRole } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/env";

const schema = z.object({ q: z.string().trim().min(2).max(120), zona: z.string().trim().max(80).optional() });

/** Prospección: busca negocios en una zona (solo comerciales y super admin). */
export async function GET(request: Request) {
  if (!hasSupabase() || !process.env.GOOGLE_PLACES_API_KEY) return NextResponse.json({ error: "config" }, { status: 503 });
  if (!(await requireRole(["sales_agent", "super_admin"]))) return NextResponse.json({ error: "no_autorizado" }, { status: 403 });

  const url = new URL(request.url);
  const parsed = schema.safeParse({ q: url.searchParams.get("q"), zona: url.searchParams.get("zona") ?? undefined });
  if (!parsed.success) return NextResponse.json({ error: "datos" }, { status: 400 });

  try {
    const places = await searchPlaces([parsed.data.q, parsed.data.zona].filter(Boolean).join(" "));
    return NextResponse.json({ places });
  } catch {
    return NextResponse.json({ error: "proveedor" }, { status: 502 });
  }
}
