"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

/** Abre el portal de facturación de Stripe (cambiar tarjeta, ver facturas, cancelar). */
export function BillingButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const data = (await res.json()) as { url?: string };
      if (res.ok && data.url) window.location.assign(data.url);
      else setError("No se pudo abrir la facturación. Inténtalo más tarde.");
    } catch {
      setError("No hay conexión.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button onClick={() => void open()} disabled={loading} className="inline-flex h-11 items-center gap-2 rounded-xl border border-surface-line bg-white px-4 font-semibold text-ink-soft disabled:opacity-60">
        {loading && <Loader2 className="h-4 w-4 animate-spin" />} Gestionar pago y facturas
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
