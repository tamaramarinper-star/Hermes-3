import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { LoginForm } from "@/components/panel/login-form";
import { hasSupabase } from "@/lib/env";

export const metadata = { title: "Acceder" };

const ERRORS: Record<string, string> = {
  config: "La base de datos aún no está conectada. Cuando lo esté, podrás entrar aquí.",
  sinperfil: "Tu usuario existe pero no tiene un negocio asignado. Escribe a soporte.",
  suspendido: "Tu cuenta está suspendida. Escribe a soporte.",
};

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const error = sp.e ? (ERRORS[sp.e] ?? null) : null;
  return (
    <main className="safe-top mx-auto max-w-md px-5 py-10">
      <Logo withTagline size={44} />
      <h1 className="mt-8 text-2xl font-extrabold">Acceder</h1>
      <p className="mt-2 text-ink-soft">Entra con tu correo y tu contraseña.</p>
      {error && <p role="alert" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-100">{error}</p>}
      <LoginForm enabled={hasSupabase()} />
      <p className="mt-6 text-sm text-ink-soft">
        ¿Aún no tienes cuenta? <Link href="/registro" className="font-semibold text-brand-indigo underline">Empieza tu prueba gratuita</Link>
      </p>
    </main>
  );
}
