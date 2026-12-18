import { NextResponse } from "next/server";
import { z } from "zod";
import { detectSector } from "@/lib/b2b/sector";
import { hasSupabase } from "@/lib/env";
import { createClient, requireRole } from "@/lib/supabase/server";

export const runtime = "nodejs";

const place = z.object({
  placeId: z.string().min(1).max(300),
  name: z.string().min(1).max(200),
  address: z.string().max(400).nullable(),
  city: z.string().max(120).nullable(),
  phoneE164: z.string().max(30).nullable(),
  website: z.string().max(500).nullable(),
  rating: z.number().min(0).max(5).nullable(),
  reviewsCount: z.number().int().min(0).nullable(),
});
const body = z.object({ query: z.string().trim().max(200), places: z.array(place).min(1).max(40) });

/** Ids de Google Places ya guardados como lead (para marcar «Guardado» en el buscador). */
export async function GET() {
  if (!hasSupabase()) return NextResponse.json({ error: "config" }, { status: 503 });
  const user = await requireRole(["super_admin"]);
  if (!user) return NextResponse.json({ error: "no_autorizado" }, { status: 401 });
  const { data, error } = await (await createClient()).from("leads").select("place_id").not("place_id", "is", null);
  if (error) return NextResponse.json({ error: "db" }, { status: 500 });
  return NextResponse.json({ placeIds: (data ?? []).map((r: { place_id: string }) => r.place_id) });
}

/** Guarda en la base de datos los negocios elegidos (los que ya existían se saltan). */
export async function POST(request: Request) {
  if (!hasSupabase()) return NextResponse.json({ error: "config" }, { status: 503 });
  const user = await requireRole(["super_admin"]);
  if (!user) return NextResponse.json({ error: "no_autorizado" }, { status: 401 });

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "datos" }, { status: 400 });
  const { places, query } = parsed.data;

  const supabase = await createClient();
  const { data: existing, error: readError } = await supabase
    .from("leads")
    .select("place_id")
    .eq("owner_id", user.id)
    .in("place_id", places.map((p) => p.placeId));
  if (readError) return NextResponse.json({ error: "db", detail: readError.message }, { status: 500 });

  const known = new Set((existing ?? []).map((r: { place_id: string }) => r.place_id));
  const sector = detectSector(query);
  const fresh = places
    .filter((p, i, all) => !known.has(p.placeId) && all.findIndex((q) => q.placeId === p.placeId) === i)
    .map((p) => ({
      owner_id: user.id,
      business_name: p.name,
      address: p.address,
      city: p.city,
      sector,
      rating: p.rating,
      reviews_count: p.reviewsCount,
      phone_e164: p.phoneE164,
      website: p.website,
      place_id: p.placeId,
      list_name: query || null,
      status: "nuevo",
    }));

  if (fresh.length > 0) {
    const { error } = await supabase.from("leads").insert(fresh);
    if (error) return NextResponse.json({ error: "db", detail: error.message }, { status: 500 });
  }
  return NextResponse.json({ added: fresh.length, placeIds: places.map((p) => p.placeId) });
}
