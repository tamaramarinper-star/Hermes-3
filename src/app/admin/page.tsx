import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Badge, Empty, PageTitle, StatCard } from "@/components/panel/ui";
import { LEAD_STATUSES, LEAD_STATUS_LABEL, type LeadStatus } from "@/lib/b2b/types";
import type { TenantRow } from "@/lib/db/types";
import { daysUntil, eur, fmtDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function AdminHome() {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();
  const in7 = new Date(Date.now() + 7 * 86_400_000).toISOString();

  const [leadsRes, tenantsRes, apptsRes, reviewsRes] = await Promise.all([
    supabase.from("leads").select("status"),
    supabase.from("tenants").select("id, name, status, plan, monthly_price_eur, trial_ends_at, created_at"),
    supabase.from("appointments").select("id", { count: "exact", head: true }).gte("starts_at", nowIso).lte("starts_at", in7).in("status", ["pending", "confirmed"]),
    supabase.from("reviews").select("rating"),
  ]);

  const failed = [leadsRes, tenantsRes].find((r) => r.error);
  if (failed?.error) {
    return (
      <Empty title="No se pueden leer los datos">
        {failed.error.code === "42P01" || failed.error.code === "PGRST205"
          ? "Faltan las tablas: pega supabase/instalar.sql en el SQL Editor de Supabase."
          : failed.error.message}
      </Empty>
    );
  }

  const leads = (leadsRes.data ?? []) as { status: LeadStatus }[];
  const tenants = (tenantsRes.data ?? []) as Pick<TenantRow, "id" | "name" | "status" | "plan" | "monthly_price_eur" | "trial_ends_at" | "created_at">[];
  const reviews = (reviewsRes.data ?? []) as { rating: number }[];

  const byStatus = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0])) as Record<LeadStatus, number>;
  for (const l of leads) byStatus[l.status] += 1;

  const active = tenants.filter((t) => t.status === "active");
  const paying = active.filter((t) => t.plan !== "prueba");
  const trials = active.filter((t) => t.plan === "prueba");
  const mrr = paying.reduce((sum, t) => sum + Number(t.monthly_price_eur), 0);
  const ending = trials
    .map((t) => ({ ...t, left: daysUntil(t.trial_ends_at) }))
    .filter((t) => t.left <= 7)
    .sort((a, b) => a.left - b.left);
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const open = leads.length - byStatus.cliente - byStatus.descartado;

  return (
    <>
      <PageTitle title="Resumen" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Ingresos al mes" value={eur(mrr)} hint={`${paying.length} ${paying.length === 1 ? "cliente de pago" : "clientes de pago"}`} tone="good" />
        <StatCard label="Clientes activos" value={active.length} hint={`${trials.length} en prueba`} />
        <StatCard label="Leads abiertos" value={open} hint={`${leads.length} en total`} />
        <StatCard label="Citas próximos 7 días" value={apptsRes.count ?? 0} hint={avg ? `Valoración media ${avg.toFixed(1).replace(".", ",")} ★` : "Aún sin reseñas"} />
      </div>

      {ending.length > 0 && (
        <section className="card border-amber-200 bg-amber-50/50 p-4">
          <h2 className="flex items-center gap-2 font-bold text-amber-800">
            <AlertTriangle className="h-4 w-4" /> Pruebas a punto de acabar
          </h2>
          <ul className="mt-3 divide-y divide-amber-100">
            {ending.map((t) => (
              <li key={t.id}>
                <Link href={`/admin/clientes/${t.id}`} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="font-medium">{t.name}</span>
                  <span className="text-sm text-amber-800">
                    {t.left < 0 ? `acabó el ${fmtDate(t.trial_ends_at)}` : t.left === 0 ? "acaba hoy" : `quedan ${t.left} ${t.left === 1 ? "día" : "días"}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Embudo de leads</h2>
          <Link href="/admin/leads" className="text-sm font-semibold text-brand-indigo">Ver leads</Link>
        </div>
        {leads.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">
            Todavía no hay leads. <Link href="/b2b/buscar" className="font-semibold text-brand-indigo underline">Busca negocios</Link> y guárdalos.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {LEAD_STATUSES.map((s) => (
              <li key={s} className="flex items-center gap-3 text-sm">
                <span className="w-32 shrink-0 text-ink-soft">{LEAD_STATUS_LABEL[s]}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-brand-gradient" style={{ width: `${(byStatus[s] / leads.length) * 100}%` }} />
                </div>
                <span className="w-6 text-right font-semibold">{byStatus[s]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Últimos clientes</h2>
          <Link href="/admin/clientes" className="text-sm font-semibold text-brand-indigo">Ver todos</Link>
        </div>
        {tenants.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">Aún no hay clientes. Convierte un lead o <Link href="/admin/clientes/nuevo" className="font-semibold text-brand-indigo underline">crea uno nuevo</Link>.</p>
        ) : (
          <ul className="mt-2 divide-y divide-surface-line">
            {[...tenants]
              .sort((a, b) => b.created_at.localeCompare(a.created_at))
              .slice(0, 5)
              .map((t) => (
                <li key={t.id}>
                  <Link href={`/admin/clientes/${t.id}`} className="flex items-center justify-between gap-3 py-3">
                    <span className="font-medium">{t.name}</span>
                    <Badge tone={t.status !== "active" ? "red" : t.plan === "prueba" ? "amber" : "green"}>
                      {t.status !== "active" ? "Suspendido" : t.plan === "prueba" ? "En prueba" : t.plan === "pro" ? "Pro" : "Básico"}
                    </Badge>
                  </Link>
                </li>
              ))}
          </ul>
        )}
      </section>
    </>
  );
}
