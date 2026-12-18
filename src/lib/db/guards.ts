import "server-only";
import { redirect } from "next/navigation";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/supabase/server";

/** Páginas del panel de administración: solo super_admin. */
export async function requireAdminPage() {
  if (!hasSupabase()) redirect("/login?e=config");
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "super_admin") redirect("/entrar");
  return user;
}

/** Páginas del portal del cliente: cualquier usuario que pertenezca a un negocio. */
export async function requireTenantPage() {
  if (!hasSupabase()) redirect("/login?e=config");
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!user.tenantId) redirect("/entrar");
  return user as typeof user & { tenantId: string };
}

/** Mensaje legible para un error de PostgREST / Postgres. */
export function dbMessage(error: { code?: string; message?: string } | null | undefined): string {
  if (!error) return "Error desconocido";
  if (error.code === "23505") return "Ya existe un registro igual (mismo teléfono o mismo negocio).";
  if (error.code === "23P01") return "Ya hay otra cita en ese horario.";
  if (error.code === "42501") return "No tienes permiso para hacer esto.";
  if (error.code === "P0001") return error.message ?? "No se pudo guardar.";
  if (error.code === "42P01" || error.code === "PGRST205") return "Falta crear las tablas: ejecuta supabase/instalar.sql en Supabase.";
  return error.message ?? "No se pudo guardar.";
}
