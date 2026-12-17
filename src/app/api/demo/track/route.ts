import { NextResponse } from "next/server";
import { recordDemoEvent, trackSchema } from "@/lib/demo/tracking";

/** Analítica de la landing. Siempre responde 204: un fallo de registro no debe afectar a la página. */
export async function POST(request: Request) {
  const parsed = trackSchema.safeParse(await request.json().catch(() => null));
  if (parsed.success) {
    try {
      await recordDemoEvent(parsed.data);
    } catch {
      /* best-effort */
    }
  }
  return new NextResponse(null, { status: 204 });
}
