import { PanelShell } from "@/components/panel/shell";
import type { NavItem } from "@/components/panel/nav";
import { requireTenantPage } from "@/lib/db/guards";
import { createClient } from "@/lib/supabase/server";
import { Empty } from "@/components/panel/ui";

export const metadata = { title: "Mi negocio", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const ITEMS: NavItem[] = [
  { href: "/app", label: "Inicio", icon: "home", exact: true },
  { href: "/app/contactos", label: "Contactos", icon: "users" },
  { href: "/app/citas", label: "Citas", icon: "calendar" },
  { href: "/app/resenas", label: "Reseñas", icon: "star" },
  { href: "/app/ajustes", label: "Ajustes", icon: "settings" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireTenantPage();
  const { data: tenant } = await (await createClient()).from("tenants").select("name, status").eq("id", user.tenantId).maybeSingle();
  const suspended = tenant?.status !== "active";

  return (
    <PanelShell badge={tenant?.name ?? "Mi negocio"} email={user.email} items={ITEMS}>
      {suspended ? (
        <Empty title="Tu cuenta está suspendida">Escríbenos y la reactivamos. Tus datos siguen guardados.</Empty>
      ) : (
        children
      )}
    </PanelShell>
  );
}
