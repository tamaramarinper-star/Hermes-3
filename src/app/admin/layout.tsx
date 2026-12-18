import { PanelShell } from "@/components/panel/shell";
import type { NavItem } from "@/components/panel/nav";
import { requireAdminPage } from "@/lib/db/guards";

export const metadata = { title: "Administración", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const ITEMS: NavItem[] = [
  { href: "/admin", label: "Inicio", icon: "home", exact: true },
  { href: "/admin/leads", label: "Leads", icon: "users" },
  { href: "/admin/clientes", label: "Clientes", icon: "briefcase" },
  { href: "/admin/actividad", label: "Actividad", icon: "activity" },
  { href: "/admin/facturacion", label: "Cobros", icon: "wallet" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdminPage();
  return (
    <PanelShell badge="Admin" email={user.email} items={ITEMS}>
      {children}
    </PanelShell>
  );
}
