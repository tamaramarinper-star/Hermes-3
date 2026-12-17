import { NextResponse } from "next/server";
import { z } from "zod";
import { recordDemoEvent } from "@/lib/demo/tracking";

const schema = z.object({
  slug: z.string().min(1).max(60),
  name: z.string().trim().min(1).max(120),
  contact: z.string().trim().min(3).max(160),
  consent: z.literal(true),
});

/** CTA de la landing: guarda el consentimiento + datos y lleva al registro con el formulario pre-rellenado. */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "datos" }, { status: 400 });

  const { slug, name, contact } = parsed.data;
  await recordDemoEvent({ slug, event: "activation", meta: { consent: "true" } });

  const params = new URLSearchParams({ lead: slug, name });
  params.set(contact.includes("@") ? "email" : "phone", contact);
  return NextResponse.json({ ok: true, next: `/registro?${params.toString()}` });
}
