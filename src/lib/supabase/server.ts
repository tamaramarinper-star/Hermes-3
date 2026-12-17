import "server-only";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

type CookieToSet = { name: string; value: string; options: CookieOptions };
import { requireEnv } from "@/lib/env";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list: CookieToSet[]) => {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          /* llamado desde un Server Component: el middleware refresca la sesión */
        }
      },
    },
  });
}

export type UserRole = "super_admin" | "sales_agent" | "tenant_admin" | "staff";

/** Usuario autenticado + su perfil (rol y tenant). null si no hay sesión. */
export async function getSessionUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase
    .from("users")
    .select("role, tenant_id")
    .eq("id", data.user.id)
    .maybeSingle();
  return {
    id: data.user.id,
    email: data.user.email ?? null,
    role: (profile?.role ?? null) as UserRole | null,
    tenantId: (profile?.tenant_id ?? null) as string | null,
  };
}

/** Devuelve el usuario si tiene uno de los roles; si no, null. */
export async function requireRole(roles: UserRole[]) {
  const user = await getSessionUser();
  if (!user || !user.role || !roles.includes(user.role)) return null;
  return user;
}
