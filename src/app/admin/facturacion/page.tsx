import Link from "next/link";
import { Badge, Empty, PageTitle, StatCard } from "@/components/panel/ui";
import { dbMessage } from "@/lib/db/guards";
import type { SubscriptionRow, TenantRow } from "@/lib/db/types";
import { eur, fmtDate } from "@/lib/format";
import { hasStripe } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const PLAN_LABEL = { prueba: "Prueba", basico: "Básico", pro: "Pro" } as const;

export default async function Facturacion() {
  const supabase = await createClient();
  const [tenantsRes, subsRes] = await Promise.all([
    supabase.from("tenants").select("*").order("name"),
    supabase.from("subscriptions").select("*").order("updated_at", { ascending: false }),
  ]);
  const err = tenantsRes.error ?? subsRes.error;
  if (err) return <Empty title="No se puede leer la facturación">{dbMessage(err)}</Empty>;

  const tenants = (tenantsRes.data ?? []) as TenantRow[];
  const subs = new Map<string, SubscriptionRow>();
  for (const s of (subsRes.data ?? []) as SubscriptionRow[]) if (!subs.has(s.tenant_id)) subs.set(s.tenant_id, s);

  const paying = tenants.filter((t) => t.status === "active" && t.plan !== "prueba");
  const mrr = paying.reduce((sum, t) => sum + Number(t.monthly_price_eur), 0);
  const potential = tenants
    .filter((t) => t.status === "active" && t.plan === "prueba")
    .reduce((sum, t) => sum + Number(t.monthly_price_eur), 0);
  const stripe = hasStripe();

  return (
    <>
      <PageTitle title="Cobros" />
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Ingresos al mes" value={eur(mrr)} hint={`${paying.length} de pago`} tone="good" />
        <StatCard label="Si pasan todas las pruebas" value={eur(mrr + potential)} hint="Estimación" />
      </div>

      {!stripe && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-100">
          Stripe no está conectado: aquí ves los planes y precios que tú marcas en cada cliente. Cuando conectes Stripe, el estado del cobro se sincroniza solo.
        </p>
      )}

      {tenants.length === 0 ? (
        <Empty title="Todavía no hay clientes" />
      ) : (
        <section className="card overflow-hidden">
          <ul className="divide-y divide-surface-line">
            {tenants.map((t) => {
              const sub = subs.get(t.id);
              return (
                <li key={t.id}>
                  <Link href={`/admin/clientes/${t.id}`} className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{t.name}</p>
                      <p className="text-sm text-ink-muted">
                        {t.plan === "prueba" ? `Prueba hasta el ${fmtDate(t.trial_ends_at)}` : `${eur(Number(t.monthly_price_eur))} al mes`}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge tone={t.status !== "active" ? "red" : t.plan === "prueba" ? "amber" : "green"}>
                        {t.status !== "active" ? "Suspendido" : PLAN_LABEL[t.plan]}
                      </Badge>
                      {sub && <span className="text-xs text-ink-muted">Stripe: {sub.status}</span>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
