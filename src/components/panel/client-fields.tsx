import { Field, inputCls } from "@/components/panel/ui";
import type { TenantRow } from "@/lib/db/types";

export const SECTORS = ["peluqueria", "estetica", "dental", "fisioterapia", "clinica", "despacho", "taller", "inmobiliaria", "restaurante", "otro"];

/** Campos comunes del formulario de cliente (alta y edición). */
export function ClientFields({ tenant }: { tenant?: Partial<TenantRow> }) {
  return (
    <>
      <Field label="Negocio *"><input name="business" required maxLength={160} defaultValue={tenant?.name} className={inputCls} /></Field>
      <Field label="Persona de contacto"><input name="contact_name" maxLength={200} defaultValue={tenant?.contact_name ?? ""} className={inputCls} /></Field>
      <Field label="Correo"><input name="email" type="email" defaultValue={tenant?.email ?? ""} className={inputCls} /></Field>
      <Field label="Teléfono / WhatsApp"><input name="phone" type="tel" defaultValue={tenant?.phone_e164 ?? ""} className={inputCls} /></Field>
      <Field label="Ciudad"><input name="city" maxLength={80} defaultValue={tenant?.city ?? ""} className={inputCls} /></Field>
      <Field label="Sector">
        <select name="sector" defaultValue={tenant?.sector ?? ""} className={inputCls}>
          <option value="">Sin indicar</option>
          {SECTORS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </Field>
      <Field label="Plan">
        <select name="plan" defaultValue={tenant?.plan ?? "prueba"} className={inputCls}>
          <option value="prueba">Prueba gratuita</option>
          <option value="basico">Básico</option>
          <option value="pro">Pro</option>
        </select>
      </Field>
      <Field label="Precio al mes (€)"><input name="price" type="number" min={0} step="0.01" defaultValue={tenant?.monthly_price_eur ?? 49} className={inputCls} /></Field>
    </>
  );
}
