import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export const metadata = { title: "No quiero recibir más mensajes" };

export default function Baja() {
  return (
    <main className="safe-top mx-auto max-w-lg px-5 py-10">
      <Link href="/"><Logo size={32} /></Link>
      <h1 className="mt-8 text-2xl font-extrabold">No quiero recibir más mensajes</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
        Responde «BAJA» al último mensaje que recibiste o escríbenos indicando el nombre de tu negocio y tu teléfono o correo. Dejaremos
        de contactarte y borraremos tu ficha.
      </p>
    </main>
  );
}
