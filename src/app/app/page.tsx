import Link from "next/link";
import { CalendarPlus, MessageCircle } from "lucide-react";
import { Badge, Empty, PageTitle, StatCard } from "@/components/panel/ui";
import { requireTenantPage } from "@/lib/db/guards";
import type { TenantRow } from "@/lib/db/types";
import { daysUntil, fmtTime, todayRange } from "@/lib/format";
import { whatsappUrl } from "@/lib/outreach/deeplinks";
import { createClient } from "@/lib/supabase/server";

type TodayAppt = { id: string; starts_at: string; status: string; customers: { full_name: string | null; phone_e164: string | null } | null; services: { name: string } | null };

export default async function AppHome() {
  const user = await requireTenantPage();
  const supabase = await createClient();
  const { from, to } = todayRange();
  const week = new Date(Date.now() + 7 * 86_400_000).toISOString();

  const [tenantRes, todayRes, weekRes, customersRes, reviewsRes] = await Promise.all([
    supabase.from("tenants").select("*").eq("id", user.tenantId).maybeSingle(),
    supabase
      .from("appointments")
      .select("id, starts_at, status, customers(full_name, phone_e164), services(name)")
      .gte("starts_at", from)
      .lt("starts_at", to)
      .in("status", ["pending", "confirmed"])
      .order("starts_at"),
    supabase.from("appointments").select("id", { count: "exact", head: true }).gte("starts_at", new Date().toISOString()).lte("starts_at", week).in("status", ["pending", "confirmed"]),
    supabase.from("customers").select("id", { count: "exact", head: true }),
    supabase.from("reviews").select("rating"),
  ]);

  const tenant = tenantRes.data as TenantRow | null;
  if (tenantRes.error || !tenant) return <Empty title="No se pueden leer tus datos">Inténtalo de nuevo en unos minutos.</Empty>;

  const today = (todayRes.data ?? []) as unknown as TodayAppt[];
  const ratings = ((reviewsRes.data ?? []) as { rating: number }[]).map((r) => r.rating);
  const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
  const left = daysUntil(tenant.trial_ends_at);

  return (
    <>
      <PageTitle title={`Hola, ${tenant.name}`}>
        <Link href="/app/citas" className="flex items-center gap-1 rounded-xl bg-brand-gradient px-3 py-2 text-sm font-semibold text-white">
          <CalendarPlus className="h-4 w-4" /> Nueva cita
        </Link>
      </PageTitle>

      {tenant.plan === "prueba" && (
        <p className={`rounded-xl px-4 py-3 text-sm ring-1 ${left <= 5 ? "bg-amber-50 text-amber-800 ring-amber-100" : "bg-brand-soft text-brand-indigo ring-indigo-100"}`}>
          {left < 0 ? "Tu prueba gratuita ha terminado." : left === 0 ? "Tu prueba gratuita acaba hoy." : `Te quedan ${left} ${left === 1 ? "día" : "días"} de prueba gratuita.`}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Citas hoy" value={today.length} />
        <StatCard label="Próximos 7 días" value={weekRes.count ?? 0} hint="citas" />
        <StatCard label="Contactos" value={customersRes.count ?? 0} />
        <StatCard label="Valoración media" value={avg ? `${avg.toFixed(1).replace(".", ",")} ★` : "–"} hint={`${ratings.length} ${ratings.length === 1 ? "reseña" : "reseñas"}`} tone={avg && avg >= 4.5 ? "good" : "default"} />
      </div>

      <section className="card p-4">
        <h2 className="font-bold">Agenda de hoy</h2>
        {today.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">No tienes citas hoy. <Link href="/app/citas" className="font-semibold text-brand-indigo underline">Añadir una</Link></p>
        ) : (
          <ul className="mt-2 divide-y divide-surface-line">
            {today.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold">{fmtTime(a.starts_at)} · {a.customers?.full_name ?? "Sin contacto"}</p>
                  <p className="text-sm text-ink-muted">{a.services?.name ?? "Sin servicio"}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {a.status === "pending" && <Badge tone="amber">Pendiente</Badge>}
                  {a.customers?.phone_e164 && (
                    <a
                      href={whatsappUrl(a.customers.phone_e164, `Hola ${a.customers.full_name ?? ""}, te recordamos tu cita de hoy a las ${fmtTime(a.starts_at)} en ${tenant.name}. ¡Te esperamos!`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Recordar a ${a.customers.full_name ?? "este contacto"} por WhatsApp`}
                      className="grid h-10 w-10 place-items-center rounded-xl bg-[#25D366] text-white"
                    >
                      <MessageCircle className="h-5 w-5" />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
