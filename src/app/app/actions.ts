"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dbMessage, requireTenantPage } from "@/lib/db/guards";
import type { AppointmentStatus } from "@/lib/db/types";
import { localToIso } from "@/lib/format";
import { toE164 } from "@/lib/outreach/phone";
import { createClient } from "@/lib/supabase/server";

const go = (path: string, key: "ok" | "e", msg: string): never => redirect(`${path}?${key}=${encodeURIComponent(msg)}`);
const fields = (fd: FormData) => Object.fromEntries(fd) as Record<string, string>;
const opt = (max = 200) =>
  z.string().trim().max(max).optional().transform((v) => (v ? v : null));
const uuidOpt = z.string().uuid().optional().or(z.literal("")).transform((v) => v || null);

async function ctx() {
  const user = await requireTenantPage();
  return { supabase: await createClient(), tenantId: user.tenantId };
}

// ───────────────────────── CONTACTOS ─────────────────────────

const contactSchema = z.object({
  full_name: z.string().trim().min(1).max(160),
  phone: opt(40),
  email: z.string().trim().email().max(200).optional().or(z.literal("")).transform((v) => v || null),
  notes: opt(1000),
});

export async function createContact(formData: FormData) {
  const { supabase, tenantId } = await ctx();
  const parsed = contactSchema.safeParse(fields(formData));
  if (!parsed.success) return go("/app/contactos", "e", "Revisa el nombre y el correo.");
  const { phone, ...rest } = parsed.data;
  const e164 = phone ? toE164(phone) : null;
  if (phone && !e164) return go("/app/contactos", "e", "El teléfono no es válido.");
  const { error } = await supabase.from("customers").insert({ ...rest, phone_e164: e164, tenant_id: tenantId });
  if (error) return go("/app/contactos", "e", dbMessage(error));
  revalidatePath("/app/contactos");
  return go("/app/contactos", "ok", "Contacto guardado.");
}

export async function updateContact(id: string, formData: FormData) {
  const { supabase } = await ctx();
  const parsed = contactSchema.safeParse(fields(formData));
  if (!parsed.success) return go("/app/contactos", "e", "Revisa el nombre y el correo.");
  const { phone, ...rest } = parsed.data;
  const e164 = phone ? toE164(phone) : null;
  if (phone && !e164) return go("/app/contactos", "e", "El teléfono no es válido.");
  const { error } = await supabase.from("customers").update({ ...rest, phone_e164: e164 }).eq("id", id);
  if (error) return go("/app/contactos", "e", dbMessage(error));
  revalidatePath("/app/contactos");
  return go("/app/contactos", "ok", "Contacto actualizado.");
}

export async function deleteContact(id: string) {
  const { supabase } = await ctx();
  const { error } = await supabase.from("customers").delete().eq("id", id);
  if (error) return go("/app/contactos", "e", dbMessage(error));
  revalidatePath("/app/contactos");
  return go("/app/contactos", "ok", "Contacto borrado.");
}

/** Anota que se le ha pedido una reseña (se llama al pulsar el enlace de WhatsApp). */
export async function markReviewRequested(customerId: string) {
  const { supabase } = await ctx();
  await supabase.from("customers").update({ last_review_request_at: new Date().toISOString() }).eq("id", customerId);
  revalidatePath("/app/resenas");
}

// ───────────────────────── CITAS ─────────────────────────

const apptSchema = z.object({
  customer_id: uuidOpt,
  service_id: uuidOpt,
  starts: z.string().min(1),
  minutes: z.coerce.number().int().min(5).max(600),
  notes: opt(500),
});

export async function createAppointment(formData: FormData) {
  const { supabase, tenantId } = await ctx();
  const parsed = apptSchema.safeParse(fields(formData));
  if (!parsed.success) return go("/app/citas", "e", "Revisa la fecha, la hora y la duración.");
  const d = parsed.data;
  const startsAt = localToIso(d.starts);
  if (!startsAt) return go("/app/citas", "e", "La fecha no es válida.");
  const endsAt = new Date(new Date(startsAt).getTime() + d.minutes * 60_000).toISOString();
  const { error } = await supabase.from("appointments").insert({
    tenant_id: tenantId,
    customer_id: d.customer_id,
    service_id: d.service_id,
    starts_at: startsAt,
    ends_at: endsAt,
    notes: d.notes,
    status: "confirmed",
    source: "manual",
  });
  if (error) return go("/app/citas", "e", dbMessage(error));
  revalidatePath("/app/citas");
  revalidatePath("/app");
  return go("/app/citas", "ok", "Cita guardada.");
}

const STATUSES: AppointmentStatus[] = ["pending", "confirmed", "completed", "canceled", "no_show"];

export async function setAppointmentStatus(id: string, status: AppointmentStatus) {
  const { supabase } = await ctx();
  if (!STATUSES.includes(status)) return;
  const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
  if (error) return go("/app/citas", "e", dbMessage(error));
  revalidatePath("/app/citas");
  revalidatePath("/app");
}

export async function deleteAppointment(id: string) {
  const { supabase } = await ctx();
  await supabase.from("appointments").delete().eq("id", id);
  revalidatePath("/app/citas");
  revalidatePath("/app");
  return go("/app/citas", "ok", "Cita borrada.");
}

// ───────────────────────── RESEÑAS ─────────────────────────

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  customer_id: uuidOpt,
  comment: opt(1000),
  source: z.enum(["internal", "google", "other"]).default("internal"),
});

export async function createReview(formData: FormData) {
  const { supabase, tenantId } = await ctx();
  const parsed = reviewSchema.safeParse(fields(formData));
  if (!parsed.success) return go("/app/resenas", "e", "Elige una valoración de 1 a 5.");
  const { error } = await supabase.from("reviews").insert({ ...parsed.data, tenant_id: tenantId });
  if (error) return go("/app/resenas", "e", dbMessage(error));
  revalidatePath("/app/resenas");
  revalidatePath("/app");
  return go("/app/resenas", "ok", "Reseña guardada.");
}

export async function deleteReview(id: string) {
  const { supabase } = await ctx();
  await supabase.from("reviews").delete().eq("id", id);
  revalidatePath("/app/resenas");
  revalidatePath("/app");
  return go("/app/resenas", "ok", "Reseña borrada.");
}

// ───────────────────────── AJUSTES ─────────────────────────

const businessSchema = z.object({
  name: z.string().trim().min(1).max(160),
  phone: opt(40),
  google_review_url: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => v || null)
    .refine((v) => v === null || /^https:\/\//i.test(v), "url"),
});

export async function updateBusiness(formData: FormData) {
  const { supabase, tenantId } = await ctx();
  const parsed = businessSchema.safeParse(fields(formData));
  if (!parsed.success) return go("/app/ajustes", "e", "Revisa el nombre y que el enlace de Google empiece por https://");
  const { phone, ...rest } = parsed.data;
  const e164 = phone ? toE164(phone) : null;
  if (phone && !e164) return go("/app/ajustes", "e", "El teléfono no es válido.");
  const { error } = await supabase.from("tenants").update({ ...rest, phone_e164: e164 }).eq("id", tenantId);
  if (error) return go("/app/ajustes", "e", dbMessage(error));
  revalidatePath("/app", "layout");
  return go("/app/ajustes", "ok", "Datos guardados.");
}

const serviceSchema = z.object({
  name: z.string().trim().min(1).max(120),
  minutes: z.coerce.number().int().min(5).max(600),
  price: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v.replace(",", ".")) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v < 100000), "price"),
});

export async function createService(formData: FormData) {
  const { supabase, tenantId } = await ctx();
  const parsed = serviceSchema.safeParse(fields(formData));
  if (!parsed.success) return go("/app/ajustes", "e", "Revisa el nombre, la duración y el precio del servicio.");
  const { error } = await supabase
    .from("services")
    .insert({ tenant_id: tenantId, name: parsed.data.name, duration_minutes: parsed.data.minutes, price_eur: parsed.data.price });
  if (error) return go("/app/ajustes", "e", dbMessage(error));
  revalidatePath("/app/ajustes");
  return go("/app/ajustes", "ok", "Servicio añadido.");
}

export async function deleteService(id: string) {
  const { supabase } = await ctx();
  await supabase.from("services").delete().eq("id", id);
  revalidatePath("/app/ajustes");
  return go("/app/ajustes", "ok", "Servicio borrado.");
}
