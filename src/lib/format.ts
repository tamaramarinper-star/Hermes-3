export const TZ = "Europe/Madrid";

export const eur = (n: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: n % 1 === 0 ? 0 : 2 }).format(n);

export const fmtDate = (iso: string, tz = TZ) =>
  new Date(iso).toLocaleDateString("es-ES", { timeZone: tz, day: "numeric", month: "short", year: "numeric" });

export const fmtDateTime = (iso: string, tz = TZ) =>
  new Date(iso).toLocaleString("es-ES", { timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export const fmtTime = (iso: string, tz = TZ) =>
  new Date(iso).toLocaleTimeString("es-ES", { timeZone: tz, hour: "2-digit", minute: "2-digit" });

/** Días enteros hasta una fecha (negativo si ya pasó). */
export const daysUntil = (iso: string, now = Date.now()) => Math.ceil((new Date(iso).getTime() - now) / 86_400_000);

/** Desfase (ms) de una zona horaria respecto a UTC en un instante dado. */
function offsetMs(utcMs: number, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/** "2027-01-10T10:00" (hora de pared en `tz`) -> instante ISO en UTC. null si el texto no es válido. */
export function localToIso(local: string, tz = TZ): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) return null;
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  let t = guess - offsetMs(guess, tz);
  t = guess - offsetMs(t, tz); // segunda pasada: acierta también en los cambios de hora
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Instante ISO -> "YYYY-MM-DDTHH:mm" en `tz` (para un <input type="datetime-local">). */
export function isoToLocalInput(iso: string, tz = TZ): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(iso));
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}`;
}

/** Inicio y fin (ISO UTC) del día de hoy en `tz`. */
export function todayRange(tz = TZ, now = new Date()): { from: string; to: string } {
  const day = isoToLocalInput(now.toISOString(), tz).slice(0, 10);
  const from = localToIso(`${day}T00:00`, tz)!;
  const next = new Date(new Date(`${day}T12:00:00Z`).getTime() + 86_400_000).toISOString().slice(0, 10);
  return { from, to: localToIso(`${next}T00:00`, tz)! };
}
