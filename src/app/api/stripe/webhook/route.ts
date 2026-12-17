import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { hasStripe, hasSupabaseAdmin, requireEnv } from "@/lib/env";
import { getStripe } from "@/lib/stripe/client";
import { syncSubscription } from "@/lib/stripe/sync";

export const runtime = "nodejs";

/** Webhook de Stripe: mantiene subscriptions/tenants al día. La firma se verifica con el cuerpo SIN parsear. */
export async function POST(request: Request) {
  if (!hasStripe() || !hasSupabaseAdmin() || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "config" }, { status: 503 });
  }

  const payload = await request.text();
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "firma" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, requireEnv("STRIPE_WEBHOOK_SECRET"));
  } catch {
    return NextResponse.json({ error: "firma_invalida" }, { status: 400 });
  }

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object as Stripe.Subscription);
      break;
    default:
      break;
  }
  return NextResponse.json({ received: true });
}
