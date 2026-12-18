"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Globe, Loader2, Lock, MapPin, Mic, Phone, Plus, Search, Star } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { addLeadsFromPlaces, useLeads } from "@/lib/b2b/local-leads";
import type { FoundPlace } from "@/lib/b2b/types";
import { cn } from "@/lib/utils";

type Access = "checking" | "locked" | "open" | "unconfigured";

type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

function getRecognition(): (new () => Recognition) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const EXAMPLES = ["peluquerías en Ruzafa, Valencia", "clínica dental Calle Colón Valencia", "Calle de Sueca 12 Valencia"];

export function SearchView() {
  const [access, setAccess] = useState<Access>("checking");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [lastQuery, setLastQuery] = useState("");
  const [results, setResults] = useState<FoundPlace[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [canSpeak, setCanSpeak] = useState(false);
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);

  const { leads } = useLeads();
  // db: entró como administradora -> los leads van a la base de datos y se ven en /admin/leads
  const [db, setDb] = useState(false);
  const [dbSaved, setDbSaved] = useState<Set<string>>(new Set());
  const saved = db ? dbSaved : new Set(leads.map((l) => l.placeId));

  useEffect(() => {
    setCanSpeak(getRecognition() !== null);
    fetch("/api/b2b/access")
      .then((r) => r.json() as Promise<{ configured: boolean; ok: boolean; db?: boolean }>)
      .then(({ configured, ok, db: isDb }) => {
        setAccess(!configured && !ok ? "unconfigured" : ok ? "open" : "locked");
        if (isDb) {
          setDb(true);
          fetch("/api/admin/leads")
            .then((r) => (r.ok ? (r.json() as Promise<{ placeIds: string[] }>) : null))
            .then((d) => d && setDbSaved(new Set(d.placeIds)))
            .catch(() => undefined);
        }
      })
      .catch(() => setAccess("locked"));
  }, []);

  async function enter(e: React.FormEvent) {
    e.preventDefault();
    setCodeError(null);
    const res = await fetch("/api/b2b/access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    if (res.ok) {
      setAccess("open");
      setCode("");
    } else setCodeError(res.status === 503 ? "El acceso aún no está configurado." : "Código incorrecto.");
  }

  async function search(raw: string) {
    const q = raw.trim();
    if (q.length < 2) return;
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/b2b/places?q=${encodeURIComponent(q)}`);
      if (res.status === 401) {
        setAccess("locked");
        return;
      }
      if (!res.ok) {
        setError(
          res.status === 503
            ? "Falta conectar la clave de Google Places."
            : "Google no ha respondido. Inténtalo de nuevo en unos segundos.",
        );
        return;
      }
      const data = (await res.json()) as { places: FoundPlace[] };
      setResults(data.places);
      setLastQuery(q);
    } catch {
      setError("No hay conexión. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  async function save(places: FoundPlace[]) {
    let added: number;
    if (db) {
      const res = await fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: lastQuery, places }),
      }).catch(() => null);
      if (!res || !res.ok) {
        setNotice(null);
        setError("No se pudo guardar en la base de datos. Comprueba que las tablas estén creadas.");
        return;
      }
      const data = (await res.json()) as { added: number; placeIds: string[] };
      setDbSaved((prev) => new Set([...prev, ...data.placeIds]));
      added = data.added;
    } else {
      added = addLeadsFromPlaces(places, lastQuery);
    }
    setError(null);
    setNotice(
      added === 0
        ? "Ya estaban guardados como leads."
        : `${added} ${added === 1 ? "lead guardado" : "leads guardados"}.`,
    );
  }

  function toggleVoice() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const Ctor = getRecognition();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "es-ES";
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript ?? "";
      if (text) {
        setQuery(text);
        void search(text);
      }
    };
    r.onend = () => setListening(false);
    r.onerror = () => {
      setListening(false);
      setError("No he podido escucharte. Comprueba el permiso del micrófono.");
    };
    recognition.current = r;
    setListening(true);
    r.start();
  }

  const unsaved = (results ?? []).filter((p) => !saved.has(p.placeId));

  return (
    <div className="min-h-dvh bg-surface-soft">
      <header className="safe-top sticky top-0 z-20 border-b border-surface-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 text-ink-soft" aria-label="Inicio">
            <ArrowLeft className="h-5 w-5" />
            <Logo size={26} />
          </Link>
          <Link href={db ? "/admin/leads" : "/b2b/leads"} className="rounded-xl bg-brand-soft px-3 py-2 text-sm font-semibold text-brand-indigo">
            Mis leads{!db && leads.length > 0 && ` (${leads.length})`}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 p-4">
        <h1 className="text-xl font-bold">Buscador de negocios</h1>

        {access === "checking" && (
          <p className="flex items-center gap-2 text-sm text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" /> Comprobando acceso…
          </p>
        )}

        {access === "unconfigured" && (
          <section className="card p-5 text-sm text-ink-soft">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <Lock className="h-4 w-4" /> Falta configurar el acceso
            </p>
            <p className="mt-2">
              Para proteger tu cuota de Google, el buscador pide un código. Añade la variable <code>B2B_ACCESS_CODE</code> en Vercel y
              vuelve a desplegar.
            </p>
          </section>
        )}

        {access === "locked" && (
          <form onSubmit={enter} className="card space-y-3 p-5">
            <p className="flex items-center gap-2 font-semibold">
              <Lock className="h-4 w-4" /> Código de acceso
            </p>
            <input
              type="password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoComplete="current-password"
              placeholder="Introduce tu código"
              className="h-12 w-full rounded-xl border border-surface-line px-4 text-[16px]"
            />
            {codeError && <p role="alert" className="text-sm text-red-600">{codeError}</p>}
            <button className="h-[52px] w-full rounded-xl bg-brand-gradient font-bold text-white">Entrar</button>
          </form>
        )}

        {access === "open" && (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void search(query);
              }}
              className="card p-4"
            >
              <label htmlFor="q" className="text-sm font-medium text-ink-soft">
                Escribe o di un negocio o una calle
              </label>
              <div className="mt-2 flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="q"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Ej. peluquerías en Ruzafa, Valencia"
                    className="h-12 w-full rounded-xl border border-surface-line pl-10 pr-3 text-[16px]"
                  />
                </div>
                {canSpeak && (
                  <button
                    type="button"
                    onClick={toggleVoice}
                    aria-label={listening ? "Dejar de escuchar" : "Buscar por voz"}
                    aria-pressed={listening}
                    className={cn(
                      "grid h-12 w-12 shrink-0 place-items-center rounded-xl border",
                      listening ? "animate-pulse border-red-300 bg-red-50 text-red-600" : "border-surface-line bg-white text-ink-soft",
                    )}
                  >
                    <Mic className="h-5 w-5" />
                  </button>
                )}
              </div>
              <button
                disabled={loading || query.trim().length < 2}
                className="mt-3 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient font-bold text-white disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />} Buscar
              </button>
              {results === null && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => {
                        setQuery(ex);
                        void search(ex);
                      }}
                      className="rounded-full bg-surface-soft px-3 py-1.5 text-xs font-medium text-ink-soft ring-1 ring-surface-line"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              )}
            </form>

            {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{error}</p>}
            {notice && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-100">{notice}</p>}

            {results && results.length === 0 && (
              <p className="card p-5 text-sm text-ink-soft">No he encontrado negocios para «{lastQuery}». Prueba con otra zona o calle.</p>
            )}

            {results && results.length > 0 && (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-ink-muted">{results.length} resultados</p>
                  <button
                    onClick={() => void save(unsaved)}
                    disabled={unsaved.length === 0}
                    className="rounded-xl bg-brand-gradient px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Guardar todos{unsaved.length > 0 && ` (${unsaved.length})`}
                  </button>
                </div>
                <ul className="space-y-3">
                  {results.map((p) => {
                    const isSaved = saved.has(p.placeId);
                    return (
                      <li key={p.placeId} className="card p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h2 className="font-bold">{p.name}</h2>
                            {p.address && (
                              <p className="mt-1 flex items-start gap-1 text-sm text-ink-muted">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {p.address}
                              </p>
                            )}
                            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
                              {p.rating !== null && (
                                <span className="flex items-center gap-1">
                                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                                  {p.rating.toLocaleString("es-ES", { minimumFractionDigits: 1 })} ({p.reviewsCount ?? 0})
                                </span>
                              )}
                              {p.phone && (
                                <span className="flex items-center gap-1">
                                  <Phone className="h-4 w-4" /> {p.phone}
                                </span>
                              )}
                              {p.website && (
                                <span className="flex items-center gap-1">
                                  <Globe className="h-4 w-4" /> web
                                </span>
                              )}
                            </p>
                            {!p.phoneE164 && <p className="mt-1 text-xs text-amber-700">Sin teléfono en Google: no se podrá contactar por WhatsApp.</p>}
                          </div>
                          <button
                            onClick={() => void save([p])}
                            disabled={isSaved}
                            className={cn(
                              "flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold",
                              isSaved ? "bg-emerald-50 text-emerald-700" : "bg-brand-soft text-brand-indigo",
                            )}
                          >
                            {isSaved ? <><Check className="h-4 w-4" /> Guardado</> : <><Plus className="h-4 w-4" /> Guardar</>}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
