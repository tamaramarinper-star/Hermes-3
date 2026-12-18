import { cn } from "@/lib/utils";

export const inputCls = "h-12 w-full rounded-xl border border-surface-line bg-white px-4 text-[16px]";
export const areaCls = "w-full rounded-xl border border-surface-line bg-white px-4 py-3 text-[16px]";
export const btnPrimary = "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 font-bold text-white disabled:opacity-60";
export const btnGhost = "inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-surface-line bg-white px-3 text-sm font-semibold text-ink-soft";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink-soft">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-xl font-bold">{title}</h1>
      {children}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = "default" }: { label: string; value: React.ReactNode; hint?: string; tone?: "default" | "good" | "warn" }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium text-ink-muted">{label}</p>
      <p className={cn("mt-1 text-2xl font-extrabold", tone === "good" && "text-emerald-600", tone === "warn" && "text-amber-600")}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section className="card p-6 text-center">
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-2 text-sm text-ink-soft">{children}</div>}
    </section>
  );
}

const TONES = {
  gray: "bg-slate-100 text-slate-700",
  blue: "bg-brand-soft text-brand-indigo",
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  red: "bg-red-50 text-red-700",
} as const;

export function Badge({ tone = "gray", children }: { tone?: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", TONES[tone])}>{children}</span>;
}

/** Mensajes ?ok= / ?e= que dejan las acciones del servidor tras redirigir. */
export function Flash({ sp }: { sp: Record<string, string | undefined> }) {
  if (sp.e) return <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{sp.e}</p>;
  if (sp.ok) return <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-100">{sp.ok}</p>;
  return null;
}

export function Stars({ value }: { value: number }) {
  return (
    <span aria-label={`${value} de 5`} className="text-amber-400">
      {"★".repeat(value)}
      <span className="text-slate-300">{"★".repeat(5 - value)}</span>
    </span>
  );
}
