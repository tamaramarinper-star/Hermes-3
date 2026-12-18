import { NextResponse } from "next/server";
import { z } from "zod";
import { codeMatches } from "@/lib/b2b/access";
import { hasSupabaseAdmin } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const schema = z.object({
  code: z.string().min(1).max(200),
  email: z.string().trim().email(),
  password: z.string().min(8).max(100),
});

/**
 * Primer arranque: crea a la administradora. Solo funciona si
 *  - existe B2B_ACCESS_CODE y el código enviado coincide, y
 *  - todavía NO hay ningún super_admin.
 */
export async function POST(request: Request) {
  const expected = process.env.B2B_ACCESS_CODE;
  if (!expected || !hasSupabaseAdmin()) return NextResponse.json({ error: "config" }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "datos" }, { status: 400 });
  if (!codeMatches(parsed.data.code, expected)) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: "codigo" }, { status: 401 });
  }

  const db = createAdminClient();
  const { count, error: countError } = await db
    .from("users")
    .select("id", { count: "exact", head: true })
    .eq("role", "super_admin");
  if (countError) return NextResponse.json({ error: "tablas", detail: countError.message }, { status: 500 });
  if ((count ?? 0) > 0) return NextResponse.json({ error: "ya_existe" }, { status: 409 });

  const { data, error } = await db.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
  });
  if (error || !data.user) return NextResponse.json({ error: "usuario", detail: error?.message }, { status: 400 });

  const { error: profileError } = await db
    .from("users")
    .insert({ id: data.user.id, role: "super_admin", tenant_id: null, full_name: "Administradora" });
  if (profileError) {
    await db.auth.admin.deleteUser(data.user.id);
    return NextResponse.json({ error: "perfil", detail: profileError.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
