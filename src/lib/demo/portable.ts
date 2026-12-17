import { z } from "zod";
import type { DemoData } from "@/lib/demo/get-demo";

/** Enlace de demo "portátil": los datos del negocio viajan en la propia URL (/demo/p?d=...),
 *  así la landing personalizada funciona sin base de datos. No lleva datos sensibles. */
export const PORTABLE_SLUG = "p";

const schema = z.object({
  b: z.string().trim().min(1).max(120), // negocio
  c: z.string().trim().max(80).optional(), // ciudad
  s: z.string().trim().max(30).optional(), // sector
  r: z.number().min(0).max(5).optional(), // valoración
  n: z.number().int().min(0).max(1_000_000).optional(), // nº de reseñas
});

export type PortablePayload = z.infer<typeof schema>;

const toBase64Url = (bytes: Uint8Array) => {
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromBase64Url = (text: string) => {
  const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
};

export function encodePortable(payload: PortablePayload): string {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
}

export function decodePortable(d: string | undefined): DemoData | null {
  if (!d || d.length > 800) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(new TextDecoder().decode(fromBase64Url(d))));
    if (!parsed.success) return null;
    const p = parsed.data;
    return {
      slug: PORTABLE_SLUG,
      lead: {
        businessName: p.b,
        city: p.c ?? "",
        sector: p.s ?? "otro",
        rating: p.r ?? 0,
        reviewsCount: p.n ?? 0,
      },
      defaultName: "",
      defaultContact: "",
    };
  } catch {
    return null;
  }
}

export const portablePath = (payload: PortablePayload) => `/demo/${PORTABLE_SLUG}?d=${encodePortable(payload)}`;
