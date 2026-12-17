import { NextResponse } from "next/server";
import { z } from "zod";
import { ACCESS_COOKIE, accessToken, codeMatches, hasB2bAccess } from "@/lib/b2b/access";

export const runtime = "nodejs";

/** ¿Está configurado el código y tiene esta persona acceso? */
export async function GET() {
  const configured = Boolean(process.env.B2B_ACCESS_CODE);
  return NextResponse.json({ configured, ok: await hasB2bAccess() });
}

const schema = z.object({ code: z.string().min(1).max(200) });

/** Entrar con el código de acceso: guarda una cookie httpOnly durante 30 días. */
export async function POST(request: Request) {
  const expected = process.env.B2B_ACCESS_CODE;
  if (!expected) return NextResponse.json({ error: "config" }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !codeMatches(parsed.data.code, expected)) {
    await new Promise((r) => setTimeout(r, 600)); // frena los intentos de adivinar el código
    return NextResponse.json({ error: "codigo" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ACCESS_COOKIE, accessToken(expected), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
