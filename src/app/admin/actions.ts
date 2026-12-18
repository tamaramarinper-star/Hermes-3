"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdminPage, dbMessage } from "@/lib/db/guards";
import { hasSupabaseAdmin } from "@/lib/env";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/b2b/types";
import { localToIso } from "@/lib/format";
import { toE164 } from "@/lib/outreach/phone";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const go = (path: string, key: "ok" | "e", msg: string): never => redirect(`${path}?${key}=${encodeURIComponent(msg)}`);

/** Texto opcional: vacío -> null. */
const opt = (max = 200) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const fields = (fd: FormData) => Object.fromEntries(fd) as Record<string, string>;

/** Teléfono opcional: vacío -> null; inválido -> lanza para mostrar el aviso. */
function phoneOrNull(raw: string | null): string | null {
  if (!raw) return null;
  const e164 = toE164(raw);
  if (!e164) throw new Error("telefono");
  return e164;
}

// ───────────────────────── LEADS ─────────────────────────

const leadSchema = z.object({
  business_name: z.string().trim().min(1).max(160),
  contact_name: opt(),
  phone: opt(40),
  email: z.string().trim().email().max(200).optional().or(z.literal("")).transform((v) => v || null),
  city: opt(80),
  sector: opt(30),
});

export async function createLead(formData: FormData) {
  const user = await requireAdminPage();
  const parsed = leadSchema.safeParse(fields(formData));
  if (!parsed.success) return go("/admin/leads", "e", "Revisa el nombre del negocio y el correo.");
  let phone: string | null;
  try {
    phone = phoneOrNull(parsed.data.phone);
  } catch {
    return go("/admin/leads", "e", "El teléfono no es válido.");
  }
  const { phone: _p, ...rest } = parsed.data;
  const { error } = await (await createClient())
    .from("leads")
    .insert({ ...rest, phone_e164: phone, owner_id: user.id, status: "nuevo" });
  if (error) return go("/admin/leads", "e", dbMessage(error));
  revalidatePath("/admin/leads");
  return go("/admin/leads", "ok", "Lead añadido.");
}

export async function setLeadStatus(id: string, status: LeadStatus) {
  await requireAdminPage();
  if (!LEAD_STATUSES.includes(status)) return;
  const supabase = await createClient();
  await supabase.from("leads").update({ status }).eq("id", id);
  await supabase.from("lead_events").insert({ lead_id: id, type: "status", meta: { status } });
  revalidatePath("/admin/leads");
  revalidatePath("/admin");
}

export async function logLeadContact(id: string, channel: string) {
  await requireAdminPage();
  const supabase = await createClient();
  await supabase.from("lead_events").insert({ lead_id: id, type: "contact", meta: { channel } });
  await supabase.from("leads").update({ status: "contactado" }).eq("id", id).eq("status", "nuevo");
  revalidatePath("/admin/leads");
  revalidatePath("/admin");
}

export async function deleteLead(id: string) {
  await requireAdminPage();
  await (await createClient()).from("leads").delete().eq("id", id);
  revalidatePath("/admin/leads");
  return go("/admin/leads", "ok", "Lead borrado.");
}

/** Convierte un lead en cliente (negocio) y lo marca como «cliente». */
export async function convertLead(id: string) {
  await requireAdminPage();
  const supabase = await createClient();
  const { data: lead } = await supabase.from("leads").select("*").eq("id", id).maybeSingle();
  if (!lead) return go("/admin/leads", "e", "No encuentro ese lead.");
  if (lead.tenant_id) return go(`/admin/clientes/${lead.tenant_id}`, "ok", "Este lead ya era cliente.");

  const { data: tenant, error } = await supabase
    .from("tenants")
    .insert({
      name: lead.business_name,
      contact_name: lead.contact_name,
      email: lead.email,
      phone_e164: lead.phone_e164,
      sector: lead.sector,
      city: lead.city,
      plan: "prueba",
    })
    .select("id")
    .single();
  if (error || !tenant) return go("/admin/leads", "e", dbMessage(error));
  await supabase.from("leads").update({ status: "cliente", tenant_id: tenant.id }).eq("id", id);
  revalidatePath("/admin/leads");
  return go(`/admin/clientes/${tenant.id}`, "ok", "Cliente creado desde el lead. Ya puedes darle acceso.");
}

// ───────────────────────── CLIENTES ─────────────────────────

const PLANS = ["prueba", "basico", "pro"] as const;

const clientSchema = z.object({
  business: z.string().trim().min(1).max(160),
  contact_name: opt(),
  email: z.string().trim().email().max(200).optional().or(z.literal("")).transform((v) => v || null),
  phone: opt(40),
  sector: opt(30),
  city: opt(80),
  plan: z.enum(PLANS).default("prueba"),
  price: z.coerce.number().min(0).max(100000).default(49),
  password: z.string().max(100).optional().transform((v) => v || null),
});

export async function createClientAccount(formData: FormData) {
  await requireAdminPage();
  const back = "/admin/clientes/nuevo";
  const parsed = clientSchema.safeParse(fields(formData));
  if (!parsed.success) return go(back, "e", "Revisa los datos: nombre del negocio y correo.");
  const d = parsed.data;
  if (d.password && (d.password.length < 8 || !d.email)) {
    return go(back, "e", "Para dar acceso hace falta un correo y una contraseña de al menos 8 caracteres.");
  }
  let phone: string | null;
  try {
    phone = phoneOrNull(d.phone);
  } catch {
    return go(back, "e", "El teléfono no es válido.");
  }
  if (d.password && !hasSupabaseAdmin()) return go(back, "e", "Falta la clave SUPABASE_SERVICE_ROLE_KEY para crear accesos.");

  const supabase = await createClient();
  const { data: tenant, error } = await supabase
    .from("tenants")
    .insert({
      name: d.business,
      contact_name: d.contact_name,
      email: d.email,
      phone_e164: phone,
      sector: d.sector,
      city: d.city,
      plan: d.plan,
      monthly_price_eur: d.price,
    })
    .select("id")
    .single();
  if (error || !tenant) return go(back, "e", dbMessage(error));

  if (d.password && d.email) {
    const admin = createAdminClient();
    const { data: created, error: userError } = await admin.auth.admin.createUser({
      email: d.email,
      password: d.password,
      email_confirm: true,
      user_metadata: { full_name: d.contact_name ?? d.business },
    });
    if (userError || !created.user) {
      await supabase.from("tenants").delete().eq("id", tenant.id);
      return go(back, "e", "No se pudo crear el acceso (¿ya existe ese correo?). El cliente no se ha guardado.");
    }
    const { error: profileError } = await admin
      .from("users")
      .insert({ id: created.user.id, tenant_id: tenant.id, role: "tenant_admin", full_name: d.contact_name ?? d.business });
    if (profileError) {
      await admin.auth.admin.deleteUser(created.user.id);
      await supabase.from("tenants").delete().eq("id", tenant.id);
      return go(back, "e", dbMessage(profileError));
    }
  }
  revalidatePath("/admin/clientes");
  return go(`/admin/clientes/${tenant.id}`, "ok", d.password ? "Cliente creado con acceso. Pásale el correo y la contraseña." : "Cliente creado.");
}

const updateSchema = clientSchema.omit({ password: true }).extend({
  status: z.enum(["active", "suspended"]),
  trial_end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: opt(2000),
});

export async function updateClientAccount(id: string, formData: FormData) {
  await requireAdminPage();
  const back = `/admin/clientes/${id}`;
  const parsed = updateSchema.safeParse(fields(formData));
  if (!parsed.success) return go(back, "e", "Revisa los datos del formulario.");
  const d = parsed.data;
  let phone: string | null;
  try {
    phone = phoneOrNull(d.phone);
  } catch {
    return go(back, "e", "El teléfono no es válido.");
  }
  const { error } = await (await createClient())
    .from("tenants")
    .update({
      name: d.business,
      contact_name: d.contact_name,
      email: d.email,
      phone_e164: phone,
      sector: d.sector,
      city: d.city,
      plan: d.plan,
      monthly_price_eur: d.price,
      status: d.status,
      trial_ends_at: localToIso(`${d.trial_end}T23:59`),
      notes: d.notes,
    })
    .eq("id", id);
  if (error) return go(back, "e", dbMessage(error));
  revalidatePath("/admin/clientes");
  revalidatePath("/admin");
  return go(back, "ok", "Cambios guardados.");
}

const passwordSchema = z.object({ password: z.string().min(8).max(100) });

/** Cambia la contraseña del acceso del cliente (o lo crea si aún no tenía). */
export async function setClientPassword(id: string, formData: FormData) {
  await requireAdminPage();
  const back = `/admin/clientes/${id}`;
  const parsed = passwordSchema.safeParse(fields(formData));
  if (!parsed.success) return go(back, "e", "La contraseña debe tener al menos 8 caracteres.");
  if (!hasSupabaseAdmin()) return go(back, "e", "Falta la clave SUPABASE_SERVICE_ROLE_KEY.");

  const admin = createAdminClient();
  const { data: existing } = await admin.from("users").select("id").eq("tenant_id", id).eq("role", "tenant_admin").limit(1);
  if (existing && existing.length > 0) {
    const { error } = await admin.auth.admin.updateUserById(existing[0].id, { password: parsed.data.password });
    if (error) return go(back, "e", "No se pudo cambiar la contraseña.");
    return go(back, "ok", "Contraseña actualizada.");
  }

  const { data: tenant } = await admin.from("tenants").select("name, email, contact_name").eq("id", id).maybeSingle();
  if (!tenant?.email) return go(back, "e", "Primero guarda un correo para este cliente.");
  const { data: created, error } = await admin.auth.admin.createUser({
    email: tenant.email,
    password: parsed.data.password,
    email_confirm: true,
  });
  if (error || !created.user) return go(back, "e", "No se pudo crear el acceso (¿ya existe ese correo?).");
  const { error: profileError } = await admin
    .from("users")
    .insert({ id: created.user.id, tenant_id: id, role: "tenant_admin", full_name: tenant.contact_name ?? tenant.name });
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return go(back, "e", dbMessage(profileError));
  }
  return go(back, "ok", "Acceso creado.");
}

export async function deleteClientAccount(id: string) {
  await requireAdminPage();
  if (hasSupabaseAdmin()) {
    const admin = createAdminClient();
    const { data: users } = await admin.from("users").select("id").eq("tenant_id", id);
    for (const u of users ?? []) await admin.auth.admin.deleteUser(u.id);
  }
  const { error } = await (await createClient()).from("tenants").delete().eq("id", id);
  if (error) return go(`/admin/clientes/${id}`, "e", dbMessage(error));
  revalidatePath("/admin/clientes");
  revalidatePath("/admin");
  return go("/admin/clientes", "ok", "Cliente borrado con todos sus datos.");
}
