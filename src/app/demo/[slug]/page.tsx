import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, Clock, Euro, MessageCircleOff, TrendingUp } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { ChatDemo } from "@/components/demo/chat-demo";
import { ActivationForm } from "@/components/demo/activation-form";
import { DemoViewTracker } from "@/components/demo/tracker";
import { TrackedCta } from "@/components/demo/tracked-cta";
import { getDemo } from "@/lib/demo/get-demo";
import { estimate, formatEur, formatRating, formatRoi } from "@/lib/demo/estimates";
import { sectorChat } from "@/lib/demo/sector-copy";

export const dynamic = "force-dynamic"; // siempre datos frescos (textos y parámetros editables)

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ d?: string }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const demo = await getDemo(slug, (await searchParams).d);
  if (!demo) return { title: "Demo no disponible", robots: { index: false, follow: false } };
  return {
    title: `${demo.lead.businessName}: tu recepcionista con IA`,
    description: "Página preparada para tu negocio: atención 24/7 por WhatsApp, reservas automáticas y más reseñas. 30 días gratis.",
    robots: { index: false, follow: false },
    openGraph: {
      title: `Preparado para ${demo.lead.businessName}`,
      description: "Prueba Hermes 3 gratis durante 30 días.",
      images: ["/icons/icon-512.png"],
    },
    twitter: {
      card: "summary_large_image",
      title: `Preparado para ${demo.lead.businessName}`,
      description: "Prueba Hermes 3 gratis durante 30 días.",
      images: ["/icons/icon-512.png"],
    },
  };
}

const INCLUDES = [
  { title: "Atención 24/7 por WhatsApp", text: "Responde dudas, horarios y precios al instante, también de noche y en festivos." },
  { title: "Agenda sincronizada y recordatorios", text: "Reserva, cambia o cancela citas en tu Google Calendar y envía avisos anti-olvidos." },
  { title: "Reseñas en piloto automático", text: "Pide valoración tras cada cita, lleva las de 5★ a Google y te avisa en privado de las bajas." },
  { title: "Configurado a tu medida", text: "Tu tono, tus servicios, duraciones y tarifas. Lo dejamos listo contigo." },
];

export default async function DemoPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const demo = await getDemo(slug, (await searchParams).d);
  if (!demo) notFound();

  const { lead } = demo;
  const est = estimate({ reviewsCount: lead.reviewsCount, sector: lead.sector });
  const chat = sectorChat(lead.sector);

  const impact = [
    {
      icon: MessageCircleOff,
      tone: "bg-violet-50 text-brand-violet ring-violet-100",
      value: `~${est.missedPerMonth}`,
      label: "consultas o llamadas sin atender al mes",
      note: "Fuera de horario, con las manos ocupadas o en otra llamada.",
    },
    {
      icon: Euro,
      tone: "bg-blue-50 text-brand-blue ring-blue-100",
      value: `~${formatEur(est.lostEur)}`,
      label: "en citas que se pierden cada mes",
      note: "Clientes que no esperan y reservan en otro sitio.",
    },
    {
      icon: TrendingUp,
      tone: "bg-emerald-50 text-emerald-700 ring-emerald-100",
      value: formatRoi(est.roi),
      label: "retorno estimado sobre la cuota",
      note: `Recuperando ~${formatEur(est.recoveredEur)}/mes con respuesta inmediata.`,
    },
  ];

  return (
    <div className="min-h-dvh bg-white">
      <DemoViewTracker slug={slug} />

      <header className="safe-top sticky top-0 z-30 border-b border-surface-line/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
          <span className="flex items-center gap-2">
            <LogoMark size={30} />
            <span className="text-[15px] font-extrabold tracking-wide">
              HERMES <span className="text-gradient">3</span>
            </span>
          </span>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
            30 días gratis
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pb-10">
        <section className="pt-8 pb-10">
          <p className="mb-4 inline-flex flex-wrap items-center gap-x-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-indigo">
            Preparado para {lead.businessName}
            {lead.city && <span className="text-ink-muted">· {lead.city}</span>}
            {lead.rating > 0 && <span className="text-ink-muted">· {formatRating(lead.rating)}★</span>}
          </p>
          <h1 className="text-[30px] font-extrabold leading-[1.12] tracking-tight text-ink sm:text-4xl">
            Que ninguna llamada o consulta de <span className="text-gradient">{lead.businessName}</span> se quede sin respuesta
          </h1>
          <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
            Hermes 3 es tu recepcionista con IA en WhatsApp: responde 24 h, reserva citas en tu agenda y consigue más reseñas de 5 estrellas.
          </p>
          <div className="mt-7 flex flex-col gap-3">
            <TrackedCta slug={slug} cta="hero_primary" href="#activar" size="lg">Empezar prueba gratuita</TrackedCta>
            <TrackedCta slug={slug} cta="hero_secondary" href="#como-funciona" size="lg" variant="secondary">Ver cómo funciona</TrackedCta>
          </div>
          <p className="mt-4 text-center text-[13px] font-medium text-ink-muted">Sin tarjeta hoy · Sin permanencia · Cancelas en 1 clic</p>
        </section>

        <section aria-labelledby="impacto" className="pb-12">
          <h2 id="impacto" className="text-[22px] font-bold tracking-tight">Lo que se está escapando ahora mismo</h2>
          <div className="mt-4 space-y-3">
            {impact.map(({ icon: Icon, tone, value, label, note }) => (
              <div key={label} className="card flex gap-4 p-4">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ring-1 ${tone}`} aria-hidden="true">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[26px] font-extrabold leading-none tracking-tight text-ink">{value}</p>
                  <p className="mt-1 text-[15px] font-medium text-ink-soft">{label}</p>
                  <p className="mt-1 text-[13px] text-ink-muted">{note}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 flex gap-2 text-xs leading-relaxed text-ink-muted">
            <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Estimaciones orientativas basadas en medias del sector y {lead.reviewsCount} reseñas públicas. Los resultados reales dependen de cada negocio.
          </p>
        </section>

        <section id="como-funciona" aria-labelledby="demo" className="scroll-mt-20 pb-12">
          <h2 id="demo" className="text-[22px] font-bold tracking-tight">Así atiende Hermes 3 a tus clientes</h2>
          <p className="mt-1 mb-4 text-[15px] text-ink-soft">Un cliente escribe a las 22:47. Tu negocio está cerrado. Hermes 3, no.</p>
          <ChatDemo slug={slug} businessName={lead.businessName} chat={chat} />
        </section>

        <section aria-labelledby="incluye" className="pb-12">
          <h2 id="incluye" className="text-[22px] font-bold tracking-tight">Qué incluye tu prueba de 30 días</h2>
          <ul className="mt-4 space-y-3">
            {INCLUDES.map((item) => (
              <li key={item.title} className="flex gap-3 rounded-2xl border border-surface-line p-4">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-gradient text-white" aria-hidden="true">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </span>
                <span>
                  <span className="block font-semibold text-ink">{item.title}</span>
                  <span className="block text-[14.5px] leading-snug text-ink-soft">{item.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section id="activar" aria-labelledby="activar-t" className="scroll-mt-20 rounded-3xl bg-brand-gradient p-6 text-white shadow-xl shadow-indigo-500/25">
          <h2 id="activar-t" className="text-[26px] font-extrabold tracking-tight">Pruébalo 30 días gratis</h2>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold">0,00 €</span>
            <span className="text-sm font-medium text-white/85">a pagar hoy</span>
          </div>
          <p className="mt-2 text-[14.5px] leading-snug text-white/90">
            Te avisaremos antes de que termine la prueba. Si no te convence, cancelas en 1 clic y no pagas nada.
          </p>
          <ActivationForm slug={slug} defaultName={demo.defaultName} defaultContact={demo.defaultContact} />
        </section>
      </main>

      <footer className="safe-bottom border-t border-surface-line bg-surface-soft">
        <div className="mx-auto max-w-lg space-y-1 px-4 py-6 text-center text-xs leading-relaxed text-ink-muted">
          <p>Página preparada especialmente para {lead.businessName}.</p>
          <p>Las cifras mostradas son estimaciones orientativas basadas en medias del sector y datos públicos del negocio.</p>
          <p>
            © {new Date().getFullYear()} Hermes 3 · <a href="/privacidad" className="underline">Privacidad</a> ·{" "}
            <a href="/baja" className="underline">No quiero recibir más mensajes</a>
          </p>
        </div>
      </footer>
    </div>
  );
}
