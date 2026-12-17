"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { track } from "@/lib/demo/track-client";

type Props = { slug: string; defaultName?: string; defaultContact?: string };

export function ActivationForm({ slug, defaultName = "", defaultContact = "" }: Props) {
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const contact = String(form.get("contact") ?? "").trim();
    const consent = form.get("consent") === "on";

    if (!name || !contact) {
      setStatus("error");
      setMessage("Indica tu nombre y un teléfono o correo.");
      return;
    }
    if (!consent) {
      setStatus("error");
      setMessage("Necesitamos tu consentimiento para contactarte.");
      return;
    }

    setStatus("loading");
    setMessage(null);
    track(slug, "cta", { cta: "activation_submit" });
    try {
      const res = await fetch("/api/demo/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, name, contact, consent }),
      });
      const data = (await res.json()) as { ok?: boolean; next?: string; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error ?? "error");
      window.location.href = data.next ?? "/registro";
    } catch {
      setStatus("error");
      setMessage("No hemos podido activar la prueba. Inténtalo de nuevo en unos minutos.");
    }
  }

  const field =
    "h-12 w-full rounded-xl border-0 bg-white px-4 text-[16px] text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-white/70";

  return (
    <form className="mt-5 space-y-3" noValidate onSubmit={onSubmit}>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-white/90">Tu nombre</span>
        <input name="name" required autoComplete="name" placeholder="Ej. Lola García" defaultValue={defaultName} className={field} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-white/90">Teléfono o correo</span>
        <input
          name="contact"
          required
          autoComplete="tel"
          inputMode="email"
          placeholder="600 11 22 33 o tu@email.com"
          defaultValue={defaultContact}
          className={field}
        />
      </label>
      <label className="flex items-start gap-2 text-[13px] leading-snug text-white/85">
        <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 accent-white" />
        <span>
          Acepto que Hermes 3 me contacte para activar la prueba, según la{" "}
          <a href="/privacidad" className="underline">política de privacidad</a>.
        </span>
      </label>
      {message && (
        <p role="alert" className="rounded-lg bg-white/15 px-3 py-2 text-sm text-white">
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={status === "loading"}
        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-white text-base font-bold text-brand-indigo shadow-lg transition hover:bg-indigo-50 disabled:opacity-70"
      >
        {status === "loading" ? "Activando…" : "Quiero la prueba gratuita"} <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </form>
  );
}
