import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { createLead } from "@/app/admin/actions";
import { LeadCard } from "@/components/panel/lead-card";
import { SubmitButton } from "@/components/panel/buttons";
import { Empty, Field, Flash, PageTitle, inputCls } from "@/components/panel/ui";
import { LEAD_STATUSES, LEAD_STATUS_LABEL, type LeadStatus } from "@/lib/b2b/types";
import { dbMessage } from "@/lib/db/guards";
import type { LeadRow } from "@/lib/db/types";
import { appUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export default async function AdminLeads({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const filter = LEAD_STATUSES.includes(sp.estado as LeadStatus) ? (sp.estado as LeadStatus) : null;

  const supabase = await createClient();
  const { data, error } = await supabase.from("leads").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) return <Empty title="No se pueden leer los leads">{dbMessage(error)}</Empty>;

  const leads = (data ?? []) as LeadRow[];
  const counts = Object.fromEntries(LEAD_STATUSES.map((s) => [s, leads.filter((l) => l.status === s).length])) as Record<LeadStatus, number>;
  const visible = filter ? leads.filter((l) => l.status === filter) : leads;

  const chip = (active: boolean) =>
    cn("rounded-full px-3 py-1.5 text-xs font-semibold", active ? "bg-brand-gradient text-white" : "bg-white text-ink-soft ring-1 ring-surface-line");

  return (
    <>
      <PageTitle title={`Leads (${leads.length})`}>
        <Link href="/b2b/buscar" className="flex items-center gap-1 rounded-xl bg-brand-gradient px-3 py-2 text-sm font-semibold text-white">
          <Search className="h-4 w-4" /> Buscar negocios
        </Link>
      </PageTitle>
      <Flash sp={sp} />

      <details className="card p-4">
        <summary className="flex cursor-pointer items-center gap-2 font-semibold text-brand-indigo">
          <Plus className="h-4 w-4" /> Añadir un lead a mano
        </summary>
        <form action={createLead} className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Negocio *"><input name="business_name" required maxLength={160} className={inputCls} /></Field>
          <Field label="Persona de contacto"><input name="contact_name" maxLength={200} className={inputCls} /></Field>
          <Field label="Teléfono / WhatsApp"><input name="phone" type="tel" placeholder="600 11 22 33" className={inputCls} /></Field>
          <Field label="Correo"><input name="email" type="email" className={inputCls} /></Field>
          <Field label="Ciudad"><input name="city" maxLength={80} className={inputCls} /></Field>
          <Field label="Sector">
            <select name="sector" className={inputCls} defaultValue="">
              <option value="">Sin indicar</option>
              {["peluqueria", "estetica", "dental", "fisioterapia", "clinica", "despacho", "taller", "inmobiliaria", "restaurante", "otro"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2"><SubmitButton className="w-full">Guardar lead</SubmitButton></div>
        </form>
      </details>

      {leads.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="Filtrar por estado">
          <Link href="/admin/leads" className={chip(!filter)}>Todos ({leads.length})</Link>
          {LEAD_STATUSES.filter((s) => counts[s] > 0).map((s) => (
            <Link key={s} href={`/admin/leads?estado=${s}`} className={chip(filter === s)}>
              {LEAD_STATUS_LABEL[s]} ({counts[s]})
            </Link>
          ))}
        </div>
      )}

      {leads.length === 0 ? (
        <Empty title="Aún no tienes leads">
          Usa el <Link href="/b2b/buscar" className="font-semibold text-brand-indigo underline">buscador</Link> para guardar negocios, o añade uno a mano.
        </Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {visible.map((l) => (
            <LeadCard key={l.id} lead={l} origin={appUrl()} sender="Tamara · Hermes 3" />
          ))}
        </ul>
      )}
    </>
  );
}
