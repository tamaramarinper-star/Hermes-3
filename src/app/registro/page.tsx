import { Logo } from "@/components/brand/logo";

export const metadata = { title: "Crear cuenta" };

const ERRORS: Record<string, string> = {
  config: "El alta automática aún no está activada. Escríbenos y te damos acceso.",
  datos: "Revisa los datos del formulario e inténtalo de nuevo.",
  error: "No hemos podido crear tu cuenta. Inténtalo de nuevo en unos minutos.",
};

/** Paso 1 del onboarding (pre-rellenado desde /demo/[slug]). En el MVP: Supabase Auth (magic link / OTP)
 *  -> /api/onboarding crea tenant + users(tenant_admin) + Stripe Checkout con trial de 30 días. */
export default async function Registro({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const input = "h-12 w-full rounded-xl border border-surface-line bg-white px-4 text-[16px]";
  return (
    <main className="safe-top mx-auto max-w-md px-5 py-10">
      <Logo withTagline size={44} />
      <h1 className="mt-8 text-2xl font-extrabold">Activa tus 30 días gratis</h1>
      <p className="mt-2 text-ink-soft">Sin tarjeta hoy. Te avisaremos antes de que termine la prueba.</p>
      {sp.error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
          {ERRORS[sp.error] ?? ERRORS.error}
        </p>
      )}
      <form action="/api/onboarding" method="post" className="mt-6 space-y-3">
        <input type="hidden" name="lead" defaultValue={sp.lead} />
        <input name="name" placeholder="Tu nombre" defaultValue={sp.name} className={input} required />
        <input name="business" placeholder="Nombre del negocio" className={input} required />
        <input name="email" type="email" placeholder="Correo electrónico" defaultValue={sp.email} className={input} required />
        <input name="phone" type="tel" placeholder="Teléfono (WhatsApp)" defaultValue={sp.phone} className={input} />
        <button className="h-[52px] w-full rounded-xl bg-brand-gradient font-bold text-white">Crear mi cuenta</button>
      </form>
    </main>
  );
}
