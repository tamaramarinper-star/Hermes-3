import "server-only";
import { requireEnv } from "@/lib/env";

const GRAPH = "https://graph.facebook.com/v21.0";

/** Envía un mensaje de texto por WhatsApp Cloud API. Solo válido dentro de la ventana de 24 h de conversación. */
export async function sendWhatsAppText(toE164: string, body: string): Promise<{ ok: boolean; id?: string }> {
  const res = await fetch(`${GRAPH}/${requireEnv("WHATSAPP_PHONE_NUMBER_ID")}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireEnv("WHATSAPP_ACCESS_TOKEN")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: toE164.replace(/\D/g, ""),
      type: "text",
      text: { body, preview_url: false },
    }),
  });
  if (!res.ok) return { ok: false };
  const data = (await res.json()) as { messages?: { id: string }[] };
  return { ok: true, id: data.messages?.[0]?.id };
}
