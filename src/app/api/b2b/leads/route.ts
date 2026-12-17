import { NextResponse } from "next/server";
import { z } from "zod";
import { appUrl, hasSupabaseAdmin, hasSupabase } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/supabase/server";
import { generateSlug } from "@/lib/demo/slug";
import { toE164 } from "@/lib/outreach/phone";

const ROLES = ["sales_agent", "super_admin"] as const;

export async function GET(request: Request) {
  if (!hasSupabase() || !hasSupabaseAdmin()) return NextResponse.json({ error: "config" }, { status: 503 });
  if (!(await requireRole([...ROLES]))) return NextResponse.json({ error: "no_autorizado" }, { status: 403 });

  const status = new URL(request.url).searchParams.get("status");
  let query = createAdminClient()
    .from("leads")
    .select("id, business_name, city, sector, rating, reviews_count, phone_e164, email, status, created_at, demo_pages(slug)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "db" }, { status: 500 });
  return NextResponse.json({ leads: data });
}

const createSchema = z.object({
  businessName: z.string().trim().min(1).max(160),
  city: z.string().trim().max(80).optional(),
  sector: z.string().trim().max(40).default("otro"),
  rating: z.number().min(0).max(5).optional(),
  reviewsCount: z.number().int().min(0).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().email().optional(),
  website: z.string().trim().max(200).optional(),
  address: z.string().trim().max(240).optional(),
  placeId: z.string().trim().max(200).optional(),
  list: z.string().trim().max(80).optional(),
});

/** Guarda un negocio como lead y genera su enlace único /demo/[slug]. */
export async function POST(request: Request) {
  if (!hasSupabase() || !hasSupabaseAdmin()) return NextResponse.json({ error: "config" }, { status: 503 });
  const user = await requireRole([...ROLES]);
  if (!user) return NextResponse.json({ error: "no_autorizado" }, { status: 403 });

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "datos" }, { status: 400 });
  const d = parsed.data;

  const supabase = createAdminClient();
  const { data: lead, error } = await supabase
    .from("leads")
    .insert({
      business_name: d.businessName,
      city: d.city ?? null,
      sector: d.sector,
      rating: d.rating ?? null,
      reviews_count: d.reviewsCount ?? null,
      phone_e164: d.phone ? toE164(d.phone) : null,
      email: d.email ?? null,
      website: d.website ?? null,
      address: d.address ?? null,
      place_id: d.placeId ?? null,
      list_name: d.list ?? null,
      status: "nuevo",
      owner_id: user.id,
    })
    .select("id")
    .single();
  if (error || !lead) return NextResponse.json({ error: "db" }, { status: 500 });

  const slug = generateSlug(d.businessName);
  const expires = new Date(Date.now() + 60 * 24 * 3600 * 1000).toISOString();
  await supabase.from("demo_pages").insert({ slug, lead_id: lead.id, expires_at: expires });
  await supabase.from("lead_events").insert({ lead_id: lead.id, type: "demo_link_created", meta: { slug } });

  return NextResponse.json({ id: lead.id, slug, demoUrl: `${appUrl()}/demo/${slug}` }, { status: 201 });
}
