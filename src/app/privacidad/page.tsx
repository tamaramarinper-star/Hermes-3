import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export const metadata = { title: "Política de privacidad" };

export default function Privacidad() {
  return (
    <main className="safe-top mx-auto max-w-lg px-5 py-10">
      <Link href="/"><Logo size={32} /></Link>
      <h1 className="mt-8 text-2xl font-extrabold">Política de privacidad</h1>
      <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-ink-soft">
        <p>
          Hermes 3 trata los datos que nos facilitas (nombre, teléfono, correo y los datos de tu negocio) únicamente para activar tu
          prueba, prestarte el servicio y contactarte sobre él.
        </p>
        <p>
          Para los negocios que contactamos por iniciativa propia usamos datos públicos de la ficha del negocio (nombre, dirección,
          valoración y teléfono o correo de contacto). Puedes pedir que dejemos de escribirte en cualquier momento desde{" "}
          <Link href="/baja" className="underline">esta página</Link>.
        </p>
        <p>
          Puedes ejercer tus derechos de acceso, rectificación, supresión y oposición escribiéndonos al correo de contacto que figura
          en nuestras comunicaciones.
        </p>
        <p className="text-xs text-ink-muted">Texto base pendiente de revisión jurídica antes de la salida a producción.</p>
      </div>
    </main>
  );
}
