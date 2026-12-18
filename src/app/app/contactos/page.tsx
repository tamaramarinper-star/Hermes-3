import { MessageCircle, Phone, Plus } from "lucide-react";
import { createContact, deleteContact, updateContact } from "@/app/app/actions";
import { ConfirmButton, SubmitButton } from "@/components/panel/buttons";
import { Empty, Field, Flash, PageTitle, areaCls, inputCls } from "@/components/panel/ui";
import { dbMessage } from "@/lib/db/guards";
import type { CustomerRow } from "@/lib/db/types";
import { formatPhone } from "@/lib/outreach/phone";
import { whatsappUrl } from "@/lib/outreach/deeplinks";
import { createClient } from "@/lib/supabase/server";

export default async function Contactos({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase();
  const { data, error } = await (await createClient()).from("customers").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) return <Empty title="No se pueden leer los contactos">{dbMessage(error)}</Empty>;

  const all = (data ?? []) as CustomerRow[];
  const list = q ? all.filter((c) => `${c.full_name ?? ""} ${c.phone_e164 ?? ""} ${c.email ?? ""}`.toLowerCase().includes(q)) : all;

  return (
    <>
      <PageTitle title={`Contactos (${all.length})`} />
      <Flash sp={sp} />

      <details className="card p-4" open={all.length === 0}>
        <summary className="flex cursor-pointer items-center gap-2 font-semibold text-brand-indigo"><Plus className="h-4 w-4" /> Añadir contacto</summary>
        <form action={createContact} className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Nombre *"><input name="full_name" required maxLength={160} className={inputCls} /></Field>
          <Field label="Teléfono / WhatsApp"><input name="phone" type="tel" placeholder="600 11 22 33" className={inputCls} /></Field>
          <Field label="Correo"><input name="email" type="email" className={inputCls} /></Field>
          <Field label="Notas"><input name="notes" maxLength={1000} className={inputCls} /></Field>
          <div className="sm:col-span-2"><SubmitButton className="w-full">Guardar contacto</SubmitButton></div>
        </form>
      </details>

      {all.length > 5 && (
        <form className="flex gap-2">
          <input name="q" defaultValue={sp.q} placeholder="Buscar por nombre, teléfono o correo" className={inputCls} />
          <button className="h-12 rounded-xl border border-surface-line bg-white px-4 font-semibold text-ink-soft">Buscar</button>
        </form>
      )}

      {all.length === 0 ? (
        <Empty title="Aún no tienes contactos">Añade a tus clientes para poder darles citas y pedirles reseñas.</Empty>
      ) : list.length === 0 ? (
        <Empty title="Sin resultados" />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((c) => (
            <li key={c.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-bold">{c.full_name ?? "Sin nombre"}</h2>
                  {c.phone_e164 && <p className="flex items-center gap-1 text-sm text-ink-soft"><Phone className="h-3.5 w-3.5" /> {formatPhone(c.phone_e164)}</p>}
                  {c.email && <p className="truncate text-sm text-ink-muted">{c.email}</p>}
                  {c.notes && <p className="mt-1 text-sm text-ink-muted">{c.notes}</p>}
                </div>
                {c.phone_e164 && (
                  <a href={whatsappUrl(c.phone_e164)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp a ${c.full_name ?? "contacto"}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#25D366] text-white">
                    <MessageCircle className="h-5 w-5" />
                  </a>
                )}
              </div>
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer font-medium text-ink-soft">Editar</summary>
                <form action={updateContact.bind(null, c.id)} className="mt-3 space-y-3">
                  <Field label="Nombre"><input name="full_name" required defaultValue={c.full_name ?? ""} className={inputCls} /></Field>
                  <Field label="Teléfono"><input name="phone" type="tel" defaultValue={c.phone_e164 ?? ""} className={inputCls} /></Field>
                  <Field label="Correo"><input name="email" type="email" defaultValue={c.email ?? ""} className={inputCls} /></Field>
                  <Field label="Notas"><textarea name="notes" rows={2} defaultValue={c.notes ?? ""} className={areaCls} /></Field>
                  <SubmitButton className="w-full">Guardar cambios</SubmitButton>
                </form>
                <form action={deleteContact.bind(null, c.id)} className="mt-3">
                  <ConfirmButton message={`¿Borrar a ${c.full_name ?? "este contacto"}? También se quitará de sus citas.`}>Borrar contacto</ConfirmButton>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
