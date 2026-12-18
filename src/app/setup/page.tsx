import { Logo } from "@/components/brand/logo";
import { SetupForm } from "@/components/panel/setup-form";

export const metadata = { title: "Primer arranque", robots: { index: false, follow: false } };

export default function Setup() {
  return (
    <main className="safe-top mx-auto max-w-md px-5 py-10">
      <Logo withTagline size={44} />
      <h1 className="mt-8 text-2xl font-extrabold">Crear la administradora</h1>
      <p className="mt-2 text-ink-soft">
        Solo se puede hacer una vez, con tu código de acceso del buscador. Después, entra desde «Acceder».
      </p>
      <SetupForm />
    </main>
  );
}
