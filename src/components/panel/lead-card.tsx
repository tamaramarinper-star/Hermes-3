"use client";

import { useState, useTransition } from "react";
import { Copy, MapPin, Star, Trash2, UserCheck } from "lucide-react";
import { OutreachPanel, type PanelLead } from "@/components/crm/outreach-panel";
import { ConfirmButton } from "@/components/panel/buttons";
import { convertLead, deleteLead, logLeadContact, setLeadStatus } from "@/app/admin/actions";
import { LEAD_STATUSES, LEAD_STATUS_LABEL, type LeadStatus } from "@/lib/b2b/types";
import type { LeadRow } from "@/lib/db/types";
import { portablePath } from "@/lib/demo/portable";
import { DEFAULT_TEMPLATES } from "@/lib/outreach/templates";

export function LeadCard({ lead, origin, sender }: { lead: LeadRow; origin: string; sender: string }) {
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState(false);

  const demoUrl = `${origin}${portablePath({
    b: lead.business_name,
    c: lead.city ?? undefined,
    s: lead.sector ?? undefined,
    r: lead.rating ?? undefined,
    n: lead.reviews_count ?? undefined,
  })}`;

  const panelLead: PanelLead = {
    id: lead.id,
    business_name: lead.business_name,
    city: lead.city,
    sector: lead.sector,
    rating: lead.rating,
    reviews_count: lead.reviews_count,
    phone_e164: lead.phone_e164,
    email: lead.email,
    demo_url: demoUrl,
  };

  async function copy() {
    try {
      await navigator.clipboard.writeText(demoUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copia el enlace:", demoUrl);
    }
  }

  return (
    <li className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-bold">{lead.business_name}</h2>
          {lead.contact_name && <p className="text-sm text-ink-soft">{lead.contact_name}</p>}
          {(lead.address || lead.city) && (
            <p className="mt-1 flex items-start gap-1 text-sm text-ink-muted">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {lead.address ?? lead.city}
            </p>
          )}
          {lead.rating !== null && (
            <p className="mt-1 flex items-center gap-1 text-sm text-ink-soft">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {Number(lead.rating).toLocaleString("es-ES", { minimumFractionDigits: 1 })} ({lead.reviews_count ?? 0})
            </p>
          )}
        </div>
        <select
          value={lead.status}
          disabled={pending}
          onChange={(e) => start(() => setLeadStatus(lead.id, e.target.value as LeadStatus))}
          aria-label={`Estado de ${lead.business_name}`}
          className="shrink-0 rounded-xl border border-surface-line bg-white px-2 py-2 text-sm font-semibold text-brand-indigo"
        >
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>{LEAD_STATUS_LABEL[s]}</option>
          ))}
        </select>
      </div>

      <div className="mt-4">
        <OutreachPanel lead={panelLead} templates={DEFAULT_TEMPLATES} senderName={sender} onLog={(channel) => start(() => logLeadContact(lead.id, channel))} />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-surface-soft p-2 text-sm">
        <span className="truncate pl-1 text-ink-muted">Enlace único de la demo</span>
        <button onClick={() => void copy()} className="flex shrink-0 items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-semibold text-brand-blue ring-1 ring-surface-line">
          <Copy className="h-4 w-4" /> {copied ? "Copiado" : "Copiar"}
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between">
        {lead.tenant_id ? (
          <a href={`/admin/clientes/${lead.tenant_id}`} className="flex items-center gap-1 text-sm font-semibold text-emerald-700">
            <UserCheck className="h-4 w-4" /> Ya es cliente
          </a>
        ) : (
          <form action={convertLead.bind(null, lead.id)}>
            <ConfirmButton message={`¿Convertir «${lead.business_name}» en cliente?`} className="flex items-center gap-1 text-sm font-semibold text-brand-indigo">
              <UserCheck className="h-4 w-4" /> Convertir en cliente
            </ConfirmButton>
          </form>
        )}
        <form action={deleteLead.bind(null, lead.id)}>
          <ConfirmButton message={`¿Borrar el lead «${lead.business_name}»?`} className="flex items-center gap-1">
            <Trash2 className="h-3.5 w-3.5" /> Borrar
          </ConfirmButton>
        </form>
      </div>
    </li>
  );
}
