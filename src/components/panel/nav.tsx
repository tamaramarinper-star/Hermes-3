"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, CalendarDays, Home, Settings, Star, Users, Wallet, Activity } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = { home: Home, users: Users, briefcase: Briefcase, activity: Activity, wallet: Wallet, calendar: CalendarDays, star: Star, settings: Settings };

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; exact?: boolean };

export function PanelNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const active = (i: NavItem) => (i.exact ? path === i.href : path === i.href || path.startsWith(`${i.href}/`));

  return (
    <>
      {/* móvil: barra inferior */}
      <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-30 border-t border-surface-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className="mx-auto flex max-w-2xl">
          {items.map((i) => {
            const Icon = ICONS[i.icon];
            return (
              <li key={i.href} className="flex-1">
                <Link
                  href={i.href}
                  aria-current={active(i) ? "page" : undefined}
                  className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold", active(i) ? "text-brand-indigo" : "text-ink-muted")}
                >
                  <Icon className="h-5 w-5" /> {i.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {/* escritorio: pestañas arriba */}
      <nav aria-label="Secciones" className="hidden border-b border-surface-line bg-white md:block">
        <ul className="mx-auto flex max-w-5xl gap-1 px-4">
          {items.map((i) => {
            const Icon = ICONS[i.icon];
            return (
              <li key={i.href}>
                <Link
                  href={i.href}
                  aria-current={active(i) ? "page" : undefined}
                  className={cn(
                    "flex h-12 items-center gap-2 border-b-2 px-3 text-sm font-semibold",
                    active(i) ? "border-brand-indigo text-brand-indigo" : "border-transparent text-ink-soft hover:text-ink",
                  )}
                >
                  <Icon className="h-4 w-4" /> {i.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
