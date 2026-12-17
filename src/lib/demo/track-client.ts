/** Envío de eventos de la landing (visita, clic en CTA, replay del chat). Nunca bloquea ni rompe la UI. */
export function track(slug: string, event: string, meta?: Record<string, string>) {
  try {
    const body = JSON.stringify({ slug, event, meta });
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const ok = navigator.sendBeacon("/api/demo/track", new Blob([body], { type: "application/json" }));
      if (ok) return;
    }
    void fetch("/api/demo/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    });
  } catch {
    /* analítica opcional */
  }
}
