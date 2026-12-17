import { NextResponse } from "next/server";
import { hasSupabaseAdmin } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyWhatsAppSignature } from "@/lib/whatsapp/signature";

export const runtime = "nodejs";

/** Verificación inicial del webhook (Meta llama con hub.challenge). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const ok =
    url.searchParams.get("hub.mode") === "subscribe" &&
    Boolean(process.env.WHATSAPP_VERIFY_TOKEN) &&
    url.searchParams.get("hub.verify_token") === process.env.WHATSAPP_VERIFY_TOKEN;
  return ok ? new NextResponse(url.searchParams.get("hub.challenge") ?? "", { status: 200 }) : new NextResponse("Forbidden", { status: 403 });
}

type InboundMessage = { from: string; id: string; timestamp: string; type: string; text?: { body: string } };
type Payload = {
  entry?: { changes?: { value?: { metadata?: { phone_number_id?: string }; messages?: InboundMessage[] } }[] }[];
};

/** Mensajes entrantes de clientes. Se verifica la firma, se guardan y se responde 200 enseguida (Meta reintenta si tarda). */
export async function POST(request: Request) {
  const raw = await request.text();
  const secret = process.env.META_APP_SECRET;
  if (!secret || !verifyWhatsAppSignature(raw, request.headers.get("x-hub-signature-256"), secret)) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  if (!hasSupabaseAdmin()) return NextResponse.json({ received: true });

  let payload: Payload;
  try {
    payload = JSON.parse(raw) as Payload;
  } catch {
    return NextResponse.json({ received: true });
  }

  const supabase = createAdminClient();
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const phoneNumberId = change.value?.metadata?.phone_number_id;
      for (const msg of change.value?.messages ?? []) {
        // Cada número de WhatsApp Business pertenece a un tenant.
        const { data: tenant } = await supabase.from("tenants").select("id").eq("whatsapp_phone_number_id", phoneNumberId ?? "").maybeSingle();
        if (!tenant) continue;
        await supabase.from("whatsapp_messages").upsert(
          {
            tenant_id: tenant.id,
            wa_message_id: msg.id,
            direction: "in",
            from_phone: `+${msg.from}`,
            body: msg.text?.body ?? null,
            type: msg.type,
            received_at: new Date(Number(msg.timestamp) * 1000).toISOString(),
          },
          { onConflict: "wa_message_id" },
        );
        // TODO: la respuesta automática con IA (disponibilidad, reserva, cancelación) se conecta aquí.
      }
    }
  }
  return NextResponse.json({ received: true });
}
