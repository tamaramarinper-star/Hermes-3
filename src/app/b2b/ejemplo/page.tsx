import Link from "next/link";
import { ArrowLeft, Globe, MapPin, Star } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { OutreachPanel } from "@/components/crm/outreach-panel";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { DEFAULT_TEMPLATES } from "@/lib/outreach/templates";

export const metadata = { title: "Ficha de lead (ejemplo)" };

const STATUSES = ["Nuevo", "Contactado", "Demo vista", "En seguimiento", "Prueba activada", "Cliente", "Descartado"];

const LEAD = {
  id: "00000000-0000-0000-0000-000000000000",
  business_name: "Peluquería Lola",
  city: "Valencia",
  sector: "peluqueria",
  rating: 4.6,
  reviews_count: 212,
  phone_e164: "+34600112233",
  email: "hola@peluquerialola.es",
  demo_url: "https://hermes3-rouge.vercel.app/demo/ejemplo",
};

export default function LeadEjemplo() {
  return (
    <div className="min-h-dvh bg-surface-soft">
      <header className="safe-top sticky top-0 z-20 border-b border-surface-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 text-ink-soft">
            <ArrowLeft className="h-5 w-5" />
            <Logo size={26} />
          </Link>
          <InstallPrompt />
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 p-4">
        <section className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold">{LEAD.business_name}</h1>
              <p className="mt-1 flex items-center gap-1 text-sm text-ink-muted">
                <MapPin className="h-4 w-4" /> Calle de Sueca 12, {LEAD.city}
              </p>
              <p className="mt-1 flex items-center gap-3 text-sm text-ink-soft">
                <span className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> 4,6 ({LEAD.reviews_count})
                </span>
                <span className="flex items-center gap-1">
                  <Globe className="h-4 w-4" /> peluquerialola.es
                </span>
              </p>
            </div>
            <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-indigo">Nuevo</span>
          </div>

          <div className="mt-5">
            <OutreachPanel lead={LEAD} templates={DEFAULT_TEMPLATES} senderName="Tamara · Hermes 3" />
          </div>

          <div className="mt-4 rounded-xl bg-surface-soft p-3 text-sm">
            <p className="font-medium text-ink-soft">Enlace único</p>
            <a href="/demo/ejemplo" className="break-all font-mono text-[13px] text-brand-blue underline">
              {LEAD.demo_url}
            </a>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-bold">Estado del lead</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {STATUSES.map((s, i) => (
              <span
                key={s}
                className={
                  i === 0
                    ? "rounded-full px-3 py-1.5 text-xs font-semibold bg-brand-gradient text-white"
                    : "rounded-full px-3 py-1.5 text-xs font-semibold bg-surface-soft text-ink-soft ring-1 ring-surface-line"
                }
              >
                {s}
              </span>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-bold">Historial</h2>
          <ol className="mt-3 space-y-3 border-l-2 border-surface-line pl-4 text-sm">
            <li>
              <p className="font-medium">Enlace único generado</p>
              <p className="text-ink-muted">Hoy, 12:58</p>
            </li>
            <li>
              <p className="font-medium">Lead guardado en «Peluquerías · Ruzafa»</p>
              <p className="text-ink-muted">Hoy, 12:58</p>
            </li>
          </ol>
        </section>
      </main>
    </div>
  );
}
