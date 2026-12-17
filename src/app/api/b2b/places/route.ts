import { NextResponse } from "next/server";
import { z } from "zod";
import { searchPlaces } from "@/lib/b2b/places";
import { hasB2bAccess } from "@/lib/b2b/access";

export const runtime = "nodejs";

const schema = z.object({ q: z.string().trim().min(2).max(160) });

/** Busca negocios por nombre/tipo o por calle. Protegido: cada búsqueda consume cuota de Google. */
export async function GET(request: Request) {
  if (!process.env.GOOGLE_PLACES_API_KEY) return NextResponse.json({ error: "config" }, { status: 503 });
  if (!(await hasB2bAccess())) return NextResponse.json({ error: "no_autorizado" }, { status: 401 });

  const parsed = schema.safeParse({ q: new URL(request.url).searchParams.get("q") });
  if (!parsed.success) return NextResponse.json({ error: "datos" }, { status: 400 });

  try {
    return NextResponse.json({ places: await searchPlaces(parsed.data.q) });
  } catch {
    return NextResponse.json({ error: "proveedor" }, { status: 502 });
  }
}
