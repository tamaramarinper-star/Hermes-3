import { NextResponse } from "next/server";
import { z } from "zod";
import { appUrl, hasStripe, hasSupabaseAdmin, requireEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/client";
import { toE164 } from "@/lib/outreach/phone";

const schema = z.object({
  name: z.string().trim().min(1).max(120),
  business: z.string().trim().min(1).max(160),
  email: z.string().trim().email(),
  phone: z.string().trim().max(40).optional(),
  lead: z.string().trim().max(60).optional(),
});

const back = (code: string) => NextResponse.redirect(new URL(`/registro?error=${code}`, appUrl()), 303);

/** Alta de un negocio: tenant + usuario administrador + cliente de Stripe + Checkout con 30 días de prueba sin tarjeta. */
export async function POST(request: Request) {
  const form = Object.fromEntries(await request.formData()) as Record<string, string>;
  const parsed = schema.safeParse({
    name: form.name,
    business: form.business,
    email: form.email,
    phone: form.phone || undefined,
    lead: form.lead || undefined,
  });
  if (!parsed.success) return back("datos");
  if (!hasSupabaseAdmin() || !hasStripe()) return back("config");

  const { name, business, email, phone, lead } = parsed.data;
  const supabase = createAdminClient();
  const stripe = getStripe();

  try {
    const { data: tenant, error: tenantError } = await supabase
      .from("tenants")
      .insert({ name: business, status: "active", phone_e164: phone ? toE164(phone) : null })
      .select("id")
      .single();
    if (tenantError || !tenant) throw tenantError ?? new Error("tenant");

    const { data: created, error: userError } = await supabase.auth.admin.createUser({
      email,
      email_confirm: false,
      user_metadata: { full_name: name },
    });
    if (userError || !created.user) throw userError ?? new Error("user");

    await supabase.from("users").insert({ id: created.user.id, tenant_id: tenant.id, role: "tenant_admin", full_name: name });

    const customer = await stripe.customers.create({ email, name: business, metadata: { tenant_id: tenant.id } });
    await supabase.from("tenants").update({ stripe_customer_id: customer.id }).eq("id", tenant.id);

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customer.id,
      line_items: [{ price: requireEnv("STRIPE_PRICE_ID"), quantity: 1 }],
      payment_method_collection: "if_required",
      subscription_data: {
        trial_period_days: 30,
        trial_settings: { end_behavior: { missing_payment_method: "cancel" } },
        metadata: { tenant_id: tenant.id },
      },
      success_url: `${appUrl()}/?alta=ok`,
      cancel_url: `${appUrl()}/registro`,
    });

    if (lead) {
      const { data: demo } = await supabase.from("demo_pages").select("lead_id").eq("slug", lead).maybeSingle();
      if (demo?.lead_id) {
        await supabase.from("leads").update({ status: "prueba_activada", tenant_id: tenant.id }).eq("id", demo.lead_id);
      }
    }

    return NextResponse.redirect(session.url ?? `${appUrl()}/`, 303);
  } catch {
    return back("error");
  }
}
