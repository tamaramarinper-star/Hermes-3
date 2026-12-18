import { MessageCircle, Plus } from "lucide-react";
import { createAppointment, deleteAppointment, setAppointmentStatus } from "@/app/app/actions";
import { ConfirmButton, SubmitButton } from "@/components/panel/buttons";
import { Badge, Empty, Field, Flash, PageTitle, areaCls, inputCls } from "@/components/panel/ui";
import { dbMessage } from "@/lib/db/guards";
import type { AppointmentStatus, CustomerRow, ServiceRow } from "@/lib/db/types";
import { fmtDateTime, isoToLocalInput } from "@/lib/format";
import { whatsappUrl } from "@/lib/outreach/deeplinks";
import { createClient } from "@/lib/supabase/server";

type Appt = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  notes: string | null;
  customers: { full_name: string | null; phone_e164: string | null } | null;
  services: { name: string } | null;
};

const LABEL: Record<AppointmentStatus, { text: string; tone: "gray" | "blue" | "green" | "amber" | "red" }> = {
  pending: { text: "Pendiente", tone: "amber" },
  confirmed: { text: "Confirmada", tone: "blue" },
  completed: { text: "Hecha", tone: "green" },
  canceled: { text: "Cancelada", tone: "gray" },
  no_show: { text: "No vino", tone: "red" },
};

const select = "id, starts_at, ends_at, status, notes, customers(full_name, phone_e164), services(name)";

export default async function Citas({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const now = new Date().toISOString();

  const [upcomingRes, pastRes, customersRes, servicesRes, tenantRes] = await Promise.all([
    supabase.from("appointments").select(select).gte("ends_at", now).order("starts_at").limit(100),
    supabase.from("appointments").select(select).lt("ends_at", now).order("starts_at", { ascending: false }).limit(10),
    supabase.from("customers").select("id, full_name").order("full_name"),
    supabase.from("services").select("id, name, duration_minutes").eq("active", true).order("name"),
    supabase.from("tenants").select("name").maybeSingle(),
  ]);
  const err = upcomingRes.error ?? pastRes.error ?? customersRes.error ?? servicesRes.error;
  if (err) return <Empty title="No se pueden leer las citas">{dbMessage(err)}</Empty>;

  const upcoming = (upcomingRes.data ?? []) as unknown as Appt[];
  const past = (pastRes.data ?? []) as unknown as Appt[];
  const customers = (customersRes.data ?? []) as Pick<CustomerRow, "id" | "full_name">[];
  const services = (servicesRes.data ?? []) as Pick<ServiceRow, "id" | "name" | "duration_minutes">[];
  const business = (tenantRes.data as { name: string } | null)?.name ?? "nuestro negocio";
  const defaultStart = isoToLocalInput(new Date(Date.now() + 3_600_000).toISOString()).slice(0, 13) + ":00";

  const row = (a: Appt) => (
    <li key={a.id} className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold">{fmtDateTime(a.starts_at)}</p>
          <p className="text-sm text-ink-soft">{a.customers?.full_name ?? "Sin contacto"}{a.services ? ` · ${a.services.name}` : ""}</p>
          {a.notes && <p className="mt-1 text-sm text-ink-muted">{a.notes}</p>}
        </div>
        <Badge tone={LABEL[a.status].tone}>{LABEL[a.status].text}</Badge>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {a.customers?.phone_e164 && a.status !== "canceled" && (
          <a
            href={whatsappUrl(a.customers.phone_e164, `Hola ${a.customers.full_name ?? ""}, te recordamos tu cita el ${fmtDateTime(a.starts_at)} en ${business}. ¡Te esperamos!`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#25D366] px-3 text-sm font-semibold text-white"
          >
            <MessageCircle className="h-4 w-4" /> Recordar
          </a>
        )}
        {(["completed", "no_show", "canceled"] as const)
          .filter((s) => s !== a.status)
          .map((s) => (
            <form key={s} action={setAppointmentStatus.bind(null, a.id, s)}>
              <button className="h-9 rounded-xl border border-surface-line bg-white px-3 text-sm font-semibold text-ink-soft">
                {s === "completed" ? "Hecha" : s === "no_show" ? "No vino" : "Cancelar"}
              </button>
            </form>
          ))}
        {a.status === "canceled" && (
          <form action={setAppointmentStatus.bind(null, a.id, "confirmed")}>
            <button className="h-9 rounded-xl border border-surface-line bg-white px-3 text-sm font-semibold text-ink-soft">Reactivar</button>
          </form>
        )}
        <form action={deleteAppointment.bind(null, a.id)} className="ml-auto">
          <ConfirmButton message="¿Borrar esta cita?">Borrar</ConfirmButton>
        </form>
      </div>
    </li>
  );

  return (
    <>
      <PageTitle title="Citas" />
      <Flash sp={sp} />

      <details className="card p-4" open={upcoming.length === 0}>
        <summary className="flex cursor-pointer items-center gap-2 font-semibold text-brand-indigo"><Plus className="h-4 w-4" /> Nueva cita</summary>
        <form action={createAppointment} className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Contacto">
            <select name="customer_id" defaultValue="" className={inputCls}>
              <option value="">Sin contacto</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.full_name ?? "Sin nombre"}</option>
              ))}
            </select>
          </Field>
          <Field label="Servicio">
            <select name="service_id" defaultValue="" className={inputCls}>
              <option value="">Sin servicio</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.duration_minutes} min)</option>
              ))}
            </select>
          </Field>
          <Field label="Fecha y hora *" hint="Hora de España"><input name="starts" type="datetime-local" required step={300} defaultValue={defaultStart} className={inputCls} /></Field>
          <Field label="Duración (minutos) *"><input name="minutes" type="number" min={5} max={600} step={5} required defaultValue={30} className={inputCls} /></Field>
          <div className="sm:col-span-2"><Field label="Notas"><textarea name="notes" rows={2} maxLength={500} className={areaCls} /></Field></div>
          <div className="sm:col-span-2"><SubmitButton className="w-full">Guardar cita</SubmitButton></div>
        </form>
      </details>

      <h2 className="pt-2 font-bold">Próximas</h2>
      {upcoming.length === 0 ? <Empty title="No hay citas próximas" /> : <ul className="grid gap-3 md:grid-cols-2">{upcoming.map(row)}</ul>}

      {past.length > 0 && (
        <>
          <h2 className="pt-2 font-bold">Últimas pasadas</h2>
          <ul className="grid gap-3 md:grid-cols-2">{past.map(row)}</ul>
        </>
      )}
    </>
  );
}
