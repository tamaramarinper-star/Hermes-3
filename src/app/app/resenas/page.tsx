import Link from "next/link";
import { Plus } from "lucide-react";
import { createReview, deleteReview } from "@/app/app/actions";
import { ConfirmButton, SubmitButton } from "@/components/panel/buttons";
import { ReviewRequestLink } from "@/components/panel/review-request-link";
import { Empty, Field, Flash, PageTitle, StatCard, Stars, areaCls, inputCls } from "@/components/panel/ui";
import { dbMessage } from "@/lib/db/guards";
import type { CustomerRow, ReviewRow, TenantRow } from "@/lib/db/types";
import { daysUntil, fmtDate } from "@/lib/format";
import { whatsappUrl } from "@/lib/outreach/deeplinks";
import { createClient } from "@/lib/supabase/server";

const SOURCE = { internal: "Interna", google: "Google", other: "Otra" } as const;

export default async function Resenas({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [reviewsRes, customersRes, tenantRes] = await Promise.all([
    supabase.from("reviews").select("*").order("created_at", { ascending: false }).limit(200),
    supabase.from("customers").select("id, full_name, phone_e164, last_review_request_at").order("full_name").limit(500),
    supabase.from("tenants").select("name, google_review_url").maybeSingle(),
  ]);
  const err = reviewsRes.error ?? customersRes.error;
  if (err) return <Empty title="No se pueden leer las reseñas">{dbMessage(err)}</Empty>;

  const reviews = (reviewsRes.data ?? []) as ReviewRow[];
  const customers = (customersRes.data ?? []) as Pick<CustomerRow, "id" | "full_name" | "phone_e164" | "last_review_request_at">[];
  const tenant = tenantRes.data as Pick<TenantRow, "name" | "google_review_url"> | null;
  const names = new Map(customers.map((c) => [c.id, c.full_name ?? "Sin nombre"]));

  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const five = reviews.filter((r) => r.rating === 5).length;
  const askable = customers.filter((c) => c.phone_e164);

  return (
    <>
      <PageTitle title="Reseñas" />
      <Flash sp={sp} />

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Media" value={avg ? `${avg.toFixed(1).replace(".", ",")} ★` : "–"} tone={avg && avg >= 4.5 ? "good" : "default"} />
        <StatCard label="Reseñas" value={reviews.length} />
        <StatCard label="De 5 estrellas" value={five} />
      </div>

      <section className="card p-4">
        <h2 className="font-bold">Pedir una reseña por WhatsApp</h2>
        {!tenant?.google_review_url ? (
          <p className="mt-2 text-sm text-ink-soft">
            Primero pega el enlace de reseñas de tu negocio en Google en <Link href="/app/ajustes" className="font-semibold text-brand-indigo underline">Ajustes</Link>.
          </p>
        ) : askable.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">Añade contactos con teléfono en <Link href="/app/contactos" className="font-semibold text-brand-indigo underline">Contactos</Link> para pedirles una reseña.</p>
        ) : (
          <ul className="mt-2 divide-y divide-surface-line">
            {askable.map((c) => {
              const asked = c.last_review_request_at ? daysUntil(c.last_review_request_at) * -1 : null;
              const text = `Hola ${c.full_name ?? ""}, gracias por confiar en ${tenant.name}. ¿Nos dejas una reseña? Solo te llevará un minuto y nos ayuda muchísimo: ${tenant.google_review_url}`;
              return (
                <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c.full_name ?? "Sin nombre"}</p>
                    {asked !== null && <p className="text-xs text-ink-muted">{asked <= 0 ? "Pedida hoy" : `Pedida hace ${asked} ${asked === 1 ? "día" : "días"}`}</p>}
                  </div>
                  <ReviewRequestLink href={whatsappUrl(c.phone_e164!, text)} customerId={c.id} label={asked === null ? "Pedir reseña" : "Recordar"} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <details className="card p-4">
        <summary className="flex cursor-pointer items-center gap-2 font-semibold text-brand-indigo"><Plus className="h-4 w-4" /> Anotar una reseña recibida</summary>
        <form action={createReview} className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Valoración *">
            <select name="rating" required defaultValue="5" className={inputCls}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{"★".repeat(n)} ({n})</option>
              ))}
            </select>
          </Field>
          <Field label="Contacto">
            <select name="customer_id" defaultValue="" className={inputCls}>
              <option value="">Sin indicar</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.full_name ?? "Sin nombre"}</option>
              ))}
            </select>
          </Field>
          <Field label="Dónde la dejó">
            <select name="source" defaultValue="google" className={inputCls}>
              <option value="google">Google</option>
              <option value="internal">Interna</option>
              <option value="other">Otra</option>
            </select>
          </Field>
          <div className="sm:col-span-2"><Field label="Comentario"><textarea name="comment" rows={2} maxLength={1000} className={areaCls} /></Field></div>
          <div className="sm:col-span-2"><SubmitButton className="w-full">Guardar reseña</SubmitButton></div>
        </form>
      </details>

      {reviews.length === 0 ? (
        <Empty title="Aún no hay reseñas">Pide la primera a un cliente satisfecho.</Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {reviews.map((r) => (
            <li key={r.id} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <Stars value={r.rating} />
                <span className="text-xs text-ink-muted">{SOURCE[r.source]} · {fmtDate(r.created_at)}</span>
              </div>
              {r.comment && <p className="mt-2 text-sm text-ink-soft">«{r.comment}»</p>}
              <div className="mt-2 flex items-center justify-between">
                <span className="text-sm text-ink-muted">{r.customer_id ? names.get(r.customer_id) : ""}</span>
                <form action={deleteReview.bind(null, r.id)}>
                  <ConfirmButton message="¿Borrar esta reseña?">Borrar</ConfirmButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
