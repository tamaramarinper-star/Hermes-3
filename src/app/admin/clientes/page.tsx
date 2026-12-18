import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, Empty, Flash, PageTitle } from "@/components/panel/ui";
import { dbMessage } from "@/lib/db/guards";
import type { TenantRow } from "@/lib/db/types";
import { daysUntil, eur } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const PLAN_LABEL = { prueba: "Prueba", basico: "Básico", pro: "Pro" } as const;

export default async function Clientes({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { data, error } = await (await createClient()).from("tenants").select("*").order("created_at", { ascending: false });
  if (error) return <Empty title="No se pueden leer los clientes">{dbMessage(error)}</Empty>;
  const tenants = (data ?? []) as TenantRow[];

  return (
    <>
      <PageTitle title={`Clientes (${tenants.length})`}>
        <Link href="/admin/clientes/nuevo" className="flex items-center gap-1 rounded-xl bg-brand-gradient px-3 py-2 text-sm font-semibold text-white">
          <Plus className="h-4 w-4" /> Nuevo cliente
        </Link>
      </PageTitle>
      <Flash sp={sp} />
      {tenants.length === 0 ? (
        <Empty title="Aún no tienes clientes">
          Crea el primero o convierte un lead desde <Link href="/admin/leads" className="font-semibold text-brand-indigo underline">Leads</Link>.
        </Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {tenants.map((t) => {
            const left = daysUntil(t.trial_ends_at);
            return (
              <li key={t.id}>
                <Link href={`/admin/clientes/${t.id}`} className="card block p-4 transition hover:border-brand-indigo/40">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-bold">{t.name}</h2>
                      <p className="truncate text-sm text-ink-soft">{[t.contact_name, t.city].filter(Boolean).join(" · ") || "Sin datos de contacto"}</p>
                    </div>
                    {t.status !== "active" ? <Badge tone="red">Suspendido</Badge> : <Badge tone={t.plan === "prueba" ? "amber" : "green"}>{PLAN_LABEL[t.plan]}</Badge>}
                  </div>
                  <p className="mt-3 text-sm text-ink-muted">
                    {t.plan === "prueba"
                      ? left < 0
                        ? "La prueba ya terminó"
                        : `Prueba: ${left === 0 ? "acaba hoy" : `quedan ${left} ${left === 1 ? "día" : "días"}`}`
                      : `${eur(Number(t.monthly_price_eur))} al mes`}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
