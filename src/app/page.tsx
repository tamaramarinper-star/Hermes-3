import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="safe-top mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-8 px-6 text-center">
      <Logo withTagline size={56} />
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Tu recepcionista con IA en WhatsApp</h1>
        <p className="mt-3 text-ink-soft">Citas automáticas, recordatorios y reseñas de 5 estrellas. Prueba 30 días gratis.</p>
      </div>
      <div className="flex w-full flex-col gap-3">
        <Link href="/registro" className={buttonVariants({ size: "lg" })}>Empezar prueba gratuita</Link>
        <Link href="/demo/ejemplo" className={buttonVariants({ variant: "secondary", size: "lg" })}>Ver landing de ejemplo</Link>
        <Link href="/b2b/ejemplo" className={buttonVariants({ variant: "ghost", size: "lg" })}>Ver ficha de lead B2B de ejemplo</Link>
      </div>
      <InstallPrompt />
      <div className="flex gap-4"><Link href="/login" className="text-sm font-semibold text-brand-indigo underline">Acceder</Link><Link href="/b2b/buscar" className="text-sm font-medium text-ink-muted underline">Buscador de negocios (B2B)</Link></div>
    </main>
  );
}
