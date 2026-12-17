import { LogoMark } from "@/components/brand/logo";

export default function DemoNotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <LogoMark size={56} className="mx-auto" />
        <h1 className="mt-4 text-xl font-bold">Esta demo ya no está disponible</h1>
        <p className="mt-2 text-ink-soft">Puede que el enlace haya caducado. Escríbenos y te preparamos una nueva.</p>
      </div>
    </main>
  );
}
