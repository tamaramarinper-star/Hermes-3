"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Copy, Download, MapPin, Search, Star, Trash2 } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { OutreachPanel, type PanelLead } from "@/components/crm/outreach-panel";
import { useLeads } from "@/lib/b2b/local-leads";
import { LEAD_STATUSES, LEAD_STATUS_LABEL, type Lead, type LeadStatus } from "@/lib/b2b/types";
import { portablePath } from "@/lib/demo/portable";
import { DEFAULT_TEMPLATES } from "@/lib/outreach/templates";

const CHANNEL_LABEL: Record<string, string> = { whatsapp: "WhatsApp", sms: "SMS", email: "correo", call: "llamada" };
const SENDER = "Tamara · Hermes 3";

const demoUrl = (l: Lead) =>
  `${window.location.origin}${portablePath({
    b: l.businessName,
    c: l.city ?? undefined,
    s: l.sector,
    r: l.rating ?? undefined,
    n: l.reviewsCount ?? undefined,
  })}`;

const csvCell = (v: string | number | null) => `"${String(v ?? "").replace(/"/g, '""')}"`;

function exportCsv(leads: Lead[]) {
  const head = ["Negocio", "Dirección", "Ciudad", "Teléfono", "Web", "Valoración", "Reseñas", "Estado", "Enlace único"];
  const rows = leads.map((l) =>
    [l.businessName, l.address, l.city, l.phoneE164, l.website, l.rating, l.reviewsCount, LEAD_STATUS_LABEL[l.status], demoUrl(l)]
      .map(csvCell)
      .join(","),
  );
  const blob = new Blob(["\ufeff" + [head.map(csvCell).join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "leads-hermes3.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function LeadsView() {
  const { leads, loaded, update } = useLeads();
  const [filter, setFilter] = useState<LeadStatus | "todos">("todos");
  const [copied, setCopied] = useState<string | null>(null);

  const visible = useMemo(() => (filter === "todos" ? leads : leads.filter((l) => l.status === filter)), [leads, filter]);

  const patch = (id: string, fn: (l: Lead) => Lead) => update((all) => all.map((l) => (l.id === id ? fn(l) : l)));

  function setStatus(id: string, status: LeadStatus) {
    patch(id, (l) => ({
      ...l,
      status,
      history: [{ text: `Estado: ${LEAD_STATUS_LABEL[status]}`, at: new Date().toISOString() }, ...l.history],
    }));
  }

  function logContact(id: string, channel: string) {
    patch(id, (l) => ({
      ...l,
      status: l.status === "nuevo" ? "contactado" : l.status,
      history: [{ text: `Contacto por ${CHANNEL_LABEL[channel] ?? channel}`, at: new Date().toISOString() }, ...l.history],
    }));
  }

  async function copy(l: Lead) {
    try {
      await navigator.clipboard.writeText(demoUrl(l));
      setCopied(l.id);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      window.prompt("Copia el enlace:", demoUrl(l));
    }
  }

  function remove(l: Lead) {
    if (window.confirm(`¿Borrar el lead «${l.businessName}»?`)) update((all) => all.filter((x) => x.id !== l.id));
  }

  return (
    <div className="min-h-dvh bg-surface-soft">
      <header className="safe-top sticky top-0 z-20 border-b border-surface-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <Link href="/b2b/buscar" className="flex items-center gap-2 text-ink-soft" aria-label="Volver al buscador">
            <ArrowLeft className="h-5 w-5" />
            <Logo size={26} />
          </Link>
          <Link href="/b2b/buscar" className="flex items-center gap-1 rounded-xl bg-brand-gradient px-3 py-2 text-sm font-semibold text-white">
            <Search className="h-4 w-4" /> Buscar
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold">Mis leads {loaded && <span className="text-ink-muted">({leads.length})</span>}</h1>
          {leads.length > 0 && (
            <button onClick={() => exportCsv(leads)} className="flex items-center gap-1 rounded-xl border border-surface-line bg-white px-3 py-2 text-sm font-semibold text-ink-soft">
              <Download className="h-4 w-4" /> CSV
            </button>
          )}
        </div>

        {loaded && leads.length > 0 && (
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrar por estado">
            {(["todos", ...LEAD_STATUSES] as const).map((s) => {
              const n = s === "todos" ? leads.length : leads.filter((l) => l.status === s).length;
              if (s !== "todos" && n === 0) return null;
              return (
                <button
                  key={s}
                  role="tab"
                  aria-selected={filter === s}
                  onClick={() => setFilter(s)}
                  className={
                    filter === s
                      ? "rounded-full bg-brand-gradient px-3 py-1.5 text-xs font-semibold text-white"
                      : "rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink-soft ring-1 ring-surface-line"
                  }
                >
                  {s === "todos" ? "Todos" : LEAD_STATUS_LABEL[s]} ({n})
                </button>
              );
            })}
          </div>
        )}

        {loaded && leads.length === 0 && (
          <section className="card p-6 text-center">
            <p className="font-semibold">Aún no tienes leads</p>
            <p className="mt-1 text-sm text-ink-soft">Busca un negocio o una calle y pulsa «Guardar».</p>
            <Link href="/b2b/buscar" className="mt-4 inline-flex h-11 items-center rounded-xl bg-brand-gradient px-5 font-semibold text-white">
              Ir al buscador
            </Link>
          </section>
        )}

        {leads.length > 0 && (
          <p className="text-xs text-ink-muted">Los leads se guardan en este dispositivo. Exporta el CSV de vez en cuando como copia de seguridad.</p>
        )}

        <ul className="space-y-3">
          {visible.map((l) => {
            const panelLead: PanelLead = {
              id: l.id,
              business_name: l.businessName,
              city: l.city,
              sector: l.sector,
              rating: l.rating,
              reviews_count: l.reviewsCount,
              phone_e164: l.phoneE164,
              email: l.email,
              demo_url: demoUrl(l),
            };
            return (
              <li key={l.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-bold">{l.businessName}</h2>
                    {l.address && (
                      <p className="mt-1 flex items-start gap-1 text-sm text-ink-muted">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {l.address}
                      </p>
                    )}
                    {l.rating !== null && (
                      <p className="mt-1 flex items-center gap-1 text-sm text-ink-soft">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                        {l.rating.toLocaleString("es-ES", { minimumFractionDigits: 1 })} ({l.reviewsCount ?? 0})
                      </p>
                    )}
                  </div>
                  <select
                    value={l.status}
                    onChange={(e) => setStatus(l.id, e.target.value as LeadStatus)}
                    aria-label={`Estado de ${l.businessName}`}
                    className="shrink-0 rounded-xl border border-surface-line bg-white px-2 py-2 text-sm font-semibold text-brand-indigo"
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>{LEAD_STATUS_LABEL[s]}</option>
                    ))}
                  </select>
                </div>

                <div className="mt-4">
                  <OutreachPanel lead={panelLead} templates={DEFAULT_TEMPLATES} senderName={SENDER} onLog={(ch) => logContact(l.id, ch)} />
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-surface-soft p-2 text-sm">
                  <span className="truncate pl-1 text-ink-muted">Enlace único de la demo</span>
                  <button onClick={() => void copy(l)} className="flex shrink-0 items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-semibold text-brand-blue ring-1 ring-surface-line">
                    <Copy className="h-4 w-4" /> {copied === l.id ? "Copiado" : "Copiar"}
                  </button>
                </div>

                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer font-medium text-ink-soft">Historial ({l.history.length})</summary>
                  <ol className="mt-2 space-y-2 border-l-2 border-surface-line pl-3">
                    {l.history.slice(0, 8).map((h, i) => (
                      <li key={i}>
                        <p className="font-medium">{h.text}</p>
                        <p className="text-xs text-ink-muted">{fmt(h.at)}</p>
                      </li>
                    ))}
                  </ol>
                </details>

                <button onClick={() => remove(l)} className="mt-3 flex items-center gap-1 text-xs font-medium text-red-600">
                  <Trash2 className="h-3.5 w-3.5" /> Borrar lead
                </button>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
