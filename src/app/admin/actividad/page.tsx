import Link from "next/link";
import { Empty, PageTitle, Stars } from "@/components/panel/ui";
import { dbMessage } from "@/lib/db/guards";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

type Appt = { id: string; tenant_id: string; starts_at: string; status: string; customers: { full_name: string | null } | null; services: { name: string } | null };
type Review = { id: string; tenant_id: string; rating: number; comment: string | null; source: string; created_at: string };

const STATUS: Record<string, string> = { pending: "Pendiente", confirmed: "Confirmada", completed: "Hecha", canceled: "Cancelada", no_show: "No vino" };

export default async function Actividad() {
  const supabase = await createClient();
  const [tenantsRes, apptsRes, reviewsRes] = await Promise.all([
    supabase.from("tenants").select("id, name"),
    supabase
      .from("appointments")
      .select("id, tenant_id, starts_at, status, customers(full_name), services(name)")
      .gte("starts_at", new Date().toISOString())
      .in("status", ["pending", "confirmed"])
      .order("starts_at")
      .limit(30),
    supabase.from("reviews").select("id, tenant_id, rating, comment, source, created_at").order("created_at", { ascending: false }).limit(30),
  ]);
  const err = tenantsRes.error ?? apptsRes.error ?? reviewsRes.error;
  if (err) return <Empty title="No se puede leer la actividad">{dbMessage(err)}</Empty>;

  const names = new Map(((tenantsRes.data ?? []) as { id: string; name: string }[]).map((t) => [t.id, t.name]));
  const appts = (apptsRes.data ?? []) as unknown as Appt[];
  const reviews = (reviewsRes.data ?? []) as Review[];
  const name = (id: string) => (
    <Link href={`/admin/clientes/${id}`} className="font-semibold text-brand-indigo">{names.get(id) ?? "Negocio"}</Link>
  );

  return (
    <>
      <PageTitle title="Actividad de los clientes" />
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-4">
          <h2 className="font-bold">Próximas citas</h2>
          {appts.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">Ningún cliente tiene citas próximas.</p>
          ) : (
            <ul className="mt-2 divide-y divide-surface-line">
              {appts.map((a) => (
                <li key={a.id} className="py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{fmtDateTime(a.starts_at)}</span>
                    <span className="text-xs text-ink-muted">{STATUS[a.status] ?? a.status}</span>
                  </div>
                  <p className="text-ink-soft">{a.customers?.full_name ?? "Sin contacto"}{a.services ? ` · ${a.services.name}` : ""}</p>
                  <p>{name(a.tenant_id)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-4">
          <h2 className="font-bold">Últimas reseñas</h2>
          {reviews.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">Todavía no hay reseñas.</p>
          ) : (
            <ul className="mt-2 divide-y divide-surface-line">
              {reviews.map((r) => (
                <li key={r.id} className="py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <Stars value={r.rating} />
                    <span className="text-xs text-ink-muted">{fmtDate(r.created_at)}</span>
                  </div>
                  {r.comment && <p className="mt-1 text-ink-soft">«{r.comment}»</p>}
                  <p className="mt-1">{name(r.tenant_id)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
