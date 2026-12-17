import { NextResponse } from "next/server";
import { appUrl, hasStripe, hasSupabaseAdmin, hasSupabase } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe/client";

/** Abre el portal de facturación de Stripe (cambiar tarjeta, ver facturas, cancelar) para el tenant del usuario. */
export async function POST() {
  if (!hasSupabase() || !hasSupabaseAdmin() || !hasStripe()) {
    return NextResponse.json({ error: "config" }, { status: 503 });
  }
  const user = await getSessionUser();
  if (!user?.tenantId || user.role !== "tenant_admin") {
    return NextResponse.json({ error: "no_autorizado" }, { status: 403 });
  }

  const { data: tenant } = await createAdminClient()
    .from("tenants")
    .select("stripe_customer_id")
    .eq("id", user.tenantId)
    .maybeSingle();
  if (!tenant?.stripe_customer_id) return NextResponse.json({ error: "sin_cliente" }, { status: 404 });

  const session = await getStripe().billingPortal.sessions.create({
    customer: tenant.stripe_customer_id,
    return_url: `${appUrl()}/app`,
  });
  return NextResponse.json({ url: session.url });
}
