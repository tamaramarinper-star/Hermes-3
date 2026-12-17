import { hasSupabaseAdmin } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidSlug } from "@/lib/demo/slug";
import { PORTABLE_SLUG, decodePortable } from "@/lib/demo/portable";

export type DemoData = {
  slug: string;
  lead: {
    businessName: string;
    city: string;
    sector: string;
    rating: number;
    reviewsCount: number;
  };
  defaultName: string;
  defaultContact: string;
};

/** Landing de ejemplo: funciona sin base de datos para previsualizar. */
const EXAMPLE: DemoData = {
  slug: "ejemplo",
  lead: { businessName: "Peluquería Lola", city: "Valencia", sector: "peluqueria", rating: 4.6, reviewsCount: 212 },
  defaultName: "Lola",
  defaultContact: "+34600112233",
};

/** `portable` = parámetro ?d= de los enlaces /demo/p (datos del negocio dentro de la URL, sin base de datos). */
export async function getDemo(slug: string, portable?: string): Promise<DemoData | null> {
  if (slug === "ejemplo") return EXAMPLE;
  if (slug === PORTABLE_SLUG) return decodePortable(portable);
  if (!isValidSlug(slug) || !hasSupabaseAdmin()) return null;

  const supabase = createAdminClient();
  const { data } = await supabase
    .from("demo_pages")
    .select("slug, expires_at, leads(business_name, city, sector, rating, reviews_count, contact_name, phone_e164, email)")
    .eq("slug", slug)
    .maybeSingle();

  if (!data) return null;
  if (data.expires_at && new Date(data.expires_at).getTime() < Date.now()) return null;

  const lead = Array.isArray(data.leads) ? data.leads[0] : data.leads;
  if (!lead) return null;

  return {
    slug: data.slug,
    lead: {
      businessName: lead.business_name,
      city: lead.city ?? "",
      sector: lead.sector ?? "otro",
      rating: Number(lead.rating ?? 0),
      reviewsCount: Number(lead.reviews_count ?? 0),
    },
    defaultName: lead.contact_name ?? "",
    defaultContact: lead.phone_e164 ?? lead.email ?? "",
  };
}
