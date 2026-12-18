"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { inputCls } from "@/components/panel/ui";

const MESSAGES: Record<string, string> = {
  config: "Falta conectar Supabase o el código de acceso en Vercel.",
  datos: "Revisa el correo y usa una contraseña de al menos 8 caracteres.",
  codigo: "Código de acceso incorrecto.",
  tablas: "Faltan las tablas: pega supabase/instalar.sql en el SQL Editor de Supabase y vuelve a intentarlo.",
  ya_existe: "Ya hay una administradora creada. Entra desde «Acceder».",
  usuario: "No se pudo crear el usuario (¿ya existe ese correo?).",
  perfil: "No se pudo guardar el perfil. Revisa que las tablas estén creadas.",
};

export function SetupForm() {
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, email, password }),
      });
      if (res.ok) setDone(true);
      else {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(MESSAGES[body.error ?? ""] ?? "No se pudo completar. Inténtalo de nuevo.");
      }
    } catch {
      setError("No hay conexión.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="mt-6 space-y-3">
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-100">Administradora creada.</p>
        <Link href="/login" className="flex h-[52px] w-full items-center justify-center rounded-xl bg-brand-gradient font-bold text-white">Ir a Acceder</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-3">
      <input type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Código de acceso" required className={inputCls} />
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Tu correo" autoComplete="email" required className={inputCls} />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Contraseña (mínimo 8)" autoComplete="new-password" minLength={8} required className={inputCls} />
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button disabled={loading} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient font-bold text-white disabled:opacity-60">
        {loading && <Loader2 className="h-5 w-5 animate-spin" />} Crear administradora
      </button>
    </form>
  );
}
