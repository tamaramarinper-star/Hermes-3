import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { hasSupabase } from "@/lib/env";
import { requireRole } from "@/lib/supabase/server";

export const ACCESS_COOKIE = "h3_b2b";

/** Token de sesión derivado del código: si cambias B2B_ACCESS_CODE, todas las sesiones antiguas dejan de valer. */
export const accessToken = (code: string) => createHmac("sha256", code).update("hermes3:b2b:v1").digest("hex");

const sha = (s: string) => createHash("sha256").update(s).digest();

/** Comparación en tiempo constante (sin filtrar la longitud del código). */
export const codeMatches = (input: string, expected: string) => timingSafeEqual(sha(input), sha(expected));

/** ¿Puede esta petición usar el buscador? Con el código de acceso (cookie) o, si hay Supabase, con rol comercial. */
export async function hasB2bAccess(): Promise<boolean> {
  const code = process.env.B2B_ACCESS_CODE;
  if (code) {
    const value = (await cookies()).get(ACCESS_COOKIE)?.value;
    const expected = accessToken(code);
    if (value && value.length === expected.length && timingSafeEqual(Buffer.from(value), Buffer.from(expected))) {
      return true;
    }
  }
  if (hasSupabase()) return Boolean(await requireRole(["sales_agent", "super_admin"]));
  return false;
}
