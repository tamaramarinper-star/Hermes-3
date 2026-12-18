import { createService, deleteService, updateBusiness } from "@/app/app/actions";
import { BillingButton } from "@/components/panel/billing-button";
import { ConfirmButton, SubmitButton } from "@/components/panel/buttons";
import { Badge, Empty, Field, Flash, PageTitle, inputCls } from "@/components/panel/ui";
import { dbMessage, requireTenantPage } from "@/lib/db/guards";
import type { ServiceRow, TenantRow } from "@/lib/db/types";
import { hasStripe } from "@/lib/env";
import { daysUntil, eur, fmtDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const PLAN = { prueba: "Prueba gratuita", basico: "Básico", pro: "Pro" } as const;

export default async function Ajustes({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [sp, user] = await Promise.all([searchParams, requireTenantPage()]);
  const supabase = await createClient();
  const [tenantRes, servicesRes] = await Promise.all([
    supabase.from("tenants").select("*").eq("id", user.tenantId).maybeSingle(),
    supabase.from("services").select("*").order("name"),
  ]);
  if (tenantRes.error || !tenantRes.data) return <Empty title="No se pueden leer tus ajustes">{dbMessage(tenantRes.error)}</Empty>;
  const tenant = tenantRes.data as TenantRow;
  const services = (servicesRes.data ?? []) as ServiceRow[];
  const left = daysUntil(tenant.trial_ends_at);

  return (
    <>
      <PageTitle title="Ajustes" />
      <Flash sp={sp} />

      <form action={updateBusiness} className="card grid gap-3 p-4 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">Tu negocio</h2>
        <Field label="Nombre *"><input name="name" required maxLength={160} defaultValue={tenant.name} className={inputCls} /></Field>
        <Field label="Teléfono / WhatsApp"><input name="phone" type="tel" defaultValue={tenant.phone_e164 ?? ""} className={inputCls} /></Field>
        <div className="sm:col-span-2">
          <Field label="Enlace para dejar reseñas en Google" hint="En Google Maps: tu negocio → «Pedir reseñas» → copiar enlace. Debe empezar por https://">
            <input name="google_review_url" type="url" placeholder="https://g.page/r/…/review" defaultValue={tenant.google_review_url ?? ""} className={inputCls} />
          </Field>
        </div>
        <div className="sm:col-span-2"><SubmitButton className="w-full">Guardar</SubmitButton></div>
      </form>

      <section className="card space-y-3 p-4">
        <h2 className="font-bold">Servicios</h2>
        {services.length === 0 ? (
          <p className="text-sm text-ink-soft">Añade lo que ofreces (por ejemplo «Corte», 30 min) para usarlo al crear citas.</p>
        ) : (
          <ul className="divide-y divide-surface-line">
            {services.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{s.name}</p>
                  <p className="text-sm text-ink-muted">{s.duration_minutes} min{s.price_eur !== null ? ` · ${eur(Number(s.price_eur))}` : ""}</p>
                </div>
                <form action={deleteService.bind(null, s.id)}>
                  <ConfirmButton message={`¿Borrar el servicio «${s.name}»?`}>Borrar</ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={createService} className="grid gap-3 border-t border-surface-line pt-4 sm:grid-cols-3">
          <Field label="Servicio *"><input name="name" required maxLength={120} className={inputCls} /></Field>
          <Field label="Duración (min) *"><input name="minutes" type="number" min={5} max={600} step={5} required defaultValue={30} className={inputCls} /></Field>
          <Field label="Precio (€)"><input name="price" inputMode="decimal" placeholder="25" className={inputCls} /></Field>
          <div className="sm:col-span-3"><SubmitButton className="w-full">Añadir servicio</SubmitButton></div>
        </form>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="font-bold">Tu plan</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={tenant.plan === "prueba" ? "amber" : "green"}>{PLAN[tenant.plan]}</Badge>
          {tenant.plan !== "prueba" && <span className="text-sm text-ink-soft">{eur(Number(tenant.monthly_price_eur))} al mes</span>}
        </div>
        {tenant.plan === "prueba" && (
          <p className="text-sm text-ink-soft">
            {left < 0 ? `Tu prueba terminó el ${fmtDate(tenant.trial_ends_at)}.` : `Tu prueba termina el ${fmtDate(tenant.trial_ends_at)} (${left} ${left === 1 ? "día" : "días"}).`}
          </p>
        )}
        {hasStripe() && tenant.stripe_customer_id ? <BillingButton /> : <p className="text-sm text-ink-muted">Para cambiar de plan o ver facturas, escríbenos.</p>}
      </section>
    </>
  );
}
