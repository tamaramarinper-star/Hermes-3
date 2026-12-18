import { LogOut } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { PanelNav, type NavItem } from "@/components/panel/nav";

export function PanelShell({ badge, email, items, children }: { badge: string; email: string | null; items: NavItem[]; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface-soft pb-24 md:pb-8">
      <header className="safe-top sticky top-0 z-20 border-b border-surface-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Logo size={26} />
            <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-indigo">{badge}</span>
          </div>
          <form action="/logout" method="post" className="flex items-center gap-3">
            {email && <span className="hidden max-w-[220px] truncate text-sm text-ink-muted sm:inline">{email}</span>}
            <button className="flex h-10 items-center gap-1 rounded-xl border border-surface-line px-3 text-sm font-semibold text-ink-soft" aria-label="Cerrar sesión">
              <LogOut className="h-4 w-4" /> Salir
            </button>
          </form>
        </div>
      </header>
      <PanelNav items={items} />
      <main className="mx-auto max-w-5xl space-y-4 p-4">{children}</main>
    </div>
  );
}
