import { NextResponse } from "next/server";
import { z } from "zod";
import { hasSupabase, hasSupabaseAdmin } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/supabase/server";

const schema = z.object({
  channel: z.enum(["whatsapp", "sms", "email", "call"]),
  templateId: z.string().max(60).nullable().optional(),
});

/** Registra un contacto con el lead (se abrió WhatsApp/SMS/correo/llamada) y pasa Nuevo -> Contactado. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!hasSupabase() || !hasSupabaseAdmin()) return NextResponse.json({ error: "config" }, { status: 503 });
  const user = await requireRole(["sales_agent", "super_admin"]);
  if (!user) return NextResponse.json({ error: "no_autorizado" }, { status: 403 });

  const { id } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "datos" }, { status: 400 });

  const supabase = createAdminClient();
  await supabase.from("lead_events").insert({
    lead_id: id,
    type: `outreach_${parsed.data.channel}`,
    meta: { template_id: parsed.data.templateId ?? null, by: user.id },
  });
  await supabase.from("leads").update({ status: "contactado" }).eq("id", id).eq("status", "nuevo");

  return NextResponse.json({ ok: true });
}
