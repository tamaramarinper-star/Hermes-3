import "server-only";
import { z } from "zod";
import { hasSupabaseAdmin } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidSlug } from "@/lib/demo/slug";

export const trackSchema = z.object({
  slug: z.string().min(1).max(60),
  event: z.enum(["view", "cta", "chat_replay", "activation"]),
  meta: z.record(z.string().max(100)).optional(),
});

export type TrackInput = z.infer<typeof trackSchema>;

/** Registra el evento en lead_events y avanza el estado del lead (nuevo/contactado -> demo_vista). Best-effort. */
export async function recordDemoEvent(input: TrackInput): Promise<void> {
  if (input.slug === "ejemplo" || !isValidSlug(input.slug) || !hasSupabaseAdmin()) return;

  const supabase = createAdminClient();
  const { data: demo } = await supabase.from("demo_pages").select("lead_id").eq("slug", input.slug).maybeSingle();
  if (!demo?.lead_id) return;

  await supabase.from("lead_events").insert({
    lead_id: demo.lead_id,
    type: `demo_${input.event}`,
    meta: input.meta ?? {},
  });

  if (input.event === "view") {
    await supabase
      .from("leads")
      .update({ status: "demo_vista" })
      .eq("id", demo.lead_id)
      .in("status", ["nuevo", "contactado"]);
  }
}
