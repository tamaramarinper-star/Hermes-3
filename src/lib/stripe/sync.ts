import "server-only";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";

/** Estados de Stripe que coinciden con el enum subscription_status de la base de datos. */
const KNOWN = ["trialing", "active", "past_due", "canceled", "unpaid", "incomplete", "incomplete_expired", "paused"] as const;

const iso = (unix: number | null | undefined) => (unix ? new Date(unix * 1000).toISOString() : null);

/** Sincroniza una suscripción de Stripe con la tabla subscriptions (idempotente: se puede reintentar). */
export async function syncSubscription(sub: Stripe.Subscription): Promise<void> {
  const supabase = createAdminClient();
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const status = (KNOWN as readonly string[]).includes(sub.status) ? sub.status : "incomplete";

  const { data: tenant } = await supabase.from("tenants").select("id").eq("stripe_customer_id", customerId).maybeSingle();
  if (!tenant) return;

  const item = sub.items.data[0];
  await supabase.from("subscriptions").upsert(
    {
      tenant_id: tenant.id,
      stripe_subscription_id: sub.id,
      stripe_price_id: item?.price.id ?? null,
      status,
      trial_end: iso(sub.trial_end),
      current_period_end: iso(sub.current_period_end),
      cancel_at_period_end: sub.cancel_at_period_end,
    },
    { onConflict: "stripe_subscription_id" },
  );

  // Una suscripción cancelada o impagada suspende el acceso del negocio.
  const suspended = status === "canceled" || status === "unpaid";
  await supabase.from("tenants").update({ status: suspended ? "suspended" : "active" }).eq("id", tenant.id);
}
