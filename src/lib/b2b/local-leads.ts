"use client";

import { useCallback, useEffect, useState } from "react";
import { detectSector } from "@/lib/b2b/sector";
import type { FoundPlace, Lead } from "@/lib/b2b/types";

/** Los leads se guardan en este dispositivo (localStorage). Sin cuenta ni base de datos; exportables a CSV. */
const KEY = "hermes3.leads.v1";
const EVENT = "hermes3:leads";

export function readLeads(): Lead[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as Lead[]) : [];
  } catch {
    return [];
  }
}

export function writeLeads(leads: Lead[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(leads));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false; // navegación privada o almacenamiento lleno
  }
}

const now = () => new Date().toISOString();

export function leadFromPlace(place: FoundPlace, query: string): Lead {
  return {
    id: crypto.randomUUID(),
    placeId: place.placeId,
    businessName: place.name,
    address: place.address,
    city: place.city,
    sector: detectSector(query),
    rating: place.rating,
    reviewsCount: place.reviewsCount,
    phoneE164: place.phoneE164,
    email: null,
    website: place.website,
    status: "nuevo",
    query,
    createdAt: now(),
    history: [{ text: `Lead guardado desde la búsqueda «${query}»`, at: now() }],
  };
}

/** Guarda los negocios que aún no son lead (se identifican por placeId). Devuelve cuántos se añadieron. */
export function addLeadsFromPlaces(places: FoundPlace[], query: string): number {
  const current = readLeads();
  const known = new Set(current.map((l) => l.placeId));
  const fresh = places.filter((p) => !known.has(p.placeId)).map((p) => leadFromPlace(p, query));
  if (fresh.length === 0) return 0;
  return writeLeads([...fresh, ...current]) ? fresh.length : 0;
}

/** Lista de leads sincronizada entre pestañas y componentes. `loaded` evita parpadeos en el primer render. */
export function useLeads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const sync = () => setLeads(readLeads());
    sync();
    setLoaded(true);
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const update = useCallback((fn: (current: Lead[]) => Lead[]) => {
    writeLeads(fn(readLeads()));
  }, []);

  return { leads, loaded, update };
}
