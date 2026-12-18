"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { inputCls } from "@/components/panel/ui";

export function LoginForm({ enabled }: { enabled: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: err } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setLoading(false);
      setError("Correo o contraseña incorrectos.");
      return;
    }
    window.location.assign("/entrar"); // navegación completa: el servidor lee la sesión y elige el panel
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-3">
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo electrónico" autoComplete="email" required className={inputCls} />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Contraseña" autoComplete="current-password" required className={inputCls} />
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button disabled={!enabled || loading} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient font-bold text-white disabled:opacity-60">
        {loading && <Loader2 className="h-5 w-5 animate-spin" />} Entrar
      </button>
    </form>
  );
}
