import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, MessageCircle, Star, Users } from "lucide-react";
import { deleteClientAccount, setClientPassword, updateClientAccount } from "@/app/admin/actions";
import { ClientFields } from "@/components/panel/client-fields";
import { ConfirmButton, SubmitButton } from "@/components/panel/buttons";
import { Badge, Field, Flash, PageTitle, StatCard, areaCls, inputCls } from "@/components/panel/ui";
import type { SubscriptionRow, TenantRow } from "@/lib/db/types";
import { isoToLocalInput } from "@/lib/format";
import { whatsappUrl } from "@/lib/outreach/deeplinks";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ClienteDetalle({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data } = await supabase.from("tenants").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const tenant = data as TenantRow;

  const [customers, appts, reviews, users, subs] = await Promise.all([
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("tenant_id", id),
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("tenant_id", id),
    supabase.from("reviews").select("rating").eq("tenant_id", id),
    supabase.from("users").select("id, role").eq("tenant_id", id),
    supabase.from("subscriptions").select("*").eq("tenant_id", id).order("updated_at", { ascending: false }).limit(1),
  ]);
  const ratings = (reviews.data ?? []) as { rating: number }[];
  const avg = ratings.length ? ratings.reduce((s, r) => s + r.rating, 0) / ratings.length : null;
  const sub = ((subs.data ?? []) as SubscriptionRow[])[0] ?? null;
  const hasAccess = (users.data ?? []).length > 0;

  return (
    <>
      <Link href="/admin/clientes" className="flex items-center gap-1 text-sm font-semibold text-ink-soft"><ArrowLeft className="h-4 w-4" /> Clientes</Link>
      <PageTitle title={tenant.name}>
        {tenant.phone_e164 && (
          <a href={whatsappUrl(tenant.phone_e164)} className="flex items-center gap-1 rounded-xl bg-[#25D366] px-3 py-2 text-sm font-semibold text-white">
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </a>
        )}
      </PageTitle>
      <Flash sp={sp} />

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Contactos" value={<span className="flex items-center gap-1"><Users className="h-5 w-5 text-ink-muted" />{customers.count ?? 0}</span>} />
        <StatCard label="Citas" value={<span className="flex items-center gap-1"><CalendarDays className="h-5 w-5 text-ink-muted" />{appts.count ?? 0}</span>} />
        <StatCard label="Reseñas" value={<span className="flex items-center gap-1"><Star className="h-5 w-5 text-amber-400" />{avg ? avg.toFixed(1).replace(".", ",") : "–"}</span>} hint={`${ratings.length} en total`} />
      </div>

      <section className="card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={hasAccess ? "green" : "gray"}>{hasAccess ? "Tiene acceso al portal" : "Sin acceso al portal"}</Badge>
          {sub && <Badge tone="blue">Stripe: {sub.status}</Badge>}
        </div>
      </section>

      <form action={updateClientAccount.bind(null, id)} className="card grid gap-3 p-4 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">Datos del cliente</h2>
        <ClientFields tenant={tenant} />
        <Field label="Estado">
          <select name="status" defaultValue={tenant.status === "active" ? "active" : "suspended"} className={inputCls}>
            <option value="active">Activo</option>
            <option value="suspended">Suspendido</option>
          </select>
        </Field>
        <Field label="Fin de la prueba"><input name="trial_end" type="date" required defaultValue={isoToLocalInput(tenant.trial_ends_at).slice(0, 10)} className={inputCls} /></Field>
        <div className="sm:col-span-2">
          <Field label="Notas internas (el cliente no las ve)"><textarea name="notes" rows={3} maxLength={2000} defaultValue={tenant.notes ?? ""} className={areaCls} /></Field>
        </div>
        <div className="sm:col-span-2"><SubmitButton className="w-full">Guardar cambios</SubmitButton></div>
      </form>

      <form action={setClientPassword.bind(null, id)} className="card space-y-3 p-4">
        <h2 className="font-bold">{hasAccess ? "Cambiar la contraseña de acceso" : "Dar acceso al portal"}</h2>
        {!hasAccess && !tenant.email && <p className="text-sm text-amber-700">Guarda primero un correo para este cliente.</p>}
        <Field label="Nueva contraseña" hint="Mínimo 8 caracteres. Se la pasas tú al cliente junto con su correo.">
          <input name="password" type="text" minLength={8} required autoComplete="off" className={inputCls} />
        </Field>
        <SubmitButton className="w-full">{hasAccess ? "Cambiar contraseña" : "Crear acceso"}</SubmitButton>
      </form>

      <form action={deleteClientAccount.bind(null, id)} className="text-center">
        <ConfirmButton message={`¿Borrar «${tenant.name}» y TODOS sus contactos, citas y reseñas? No se puede deshacer.`}>
          Borrar este cliente y todos sus datos
        </ConfirmButton>
      </form>
    </>
  );
}
