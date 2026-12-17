/** Resultado de una búsqueda en Google Places, ya normalizado. */
export type FoundPlace = {
  placeId: string;
  name: string;
  address: string | null;
  city: string | null;
  phone: string | null; // formato internacional para mostrar
  phoneE164: string | null; // +34600112233 (para enlaces nativos)
  website: string | null;
  rating: number | null;
  reviewsCount: number | null;
  lat: number | null;
  lng: number | null;
};

export const LEAD_STATUSES = [
  "nuevo",
  "contactado",
  "demo_vista",
  "en_seguimiento",
  "prueba_activada",
  "cliente",
  "descartado",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  nuevo: "Nuevo",
  contactado: "Contactado",
  demo_vista: "Demo vista",
  en_seguimiento: "En seguimiento",
  prueba_activada: "Prueba activada",
  cliente: "Cliente",
  descartado: "Descartado",
};

export type LeadEvent = { text: string; at: string };

/** Lead guardado en el dispositivo (localStorage). */
export type Lead = {
  id: string;
  placeId: string;
  businessName: string;
  address: string | null;
  city: string | null;
  sector: string;
  rating: number | null;
  reviewsCount: number | null;
  phoneE164: string | null;
  email: string | null;
  website: string | null;
  status: LeadStatus;
  query: string;
  createdAt: string;
  history: LeadEvent[];
};
