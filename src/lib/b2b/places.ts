import "server-only";
import { requireEnv } from "@/lib/env";

export type Place = {
  placeId: string;
  name: string;
  address: string | null;
  phone: string | null;
  website: string | null;
  rating: number | null;
  reviewsCount: number | null;
  lat: number | null;
  lng: number | null;
};

type RawPlace = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  location?: { latitude: number; longitude: number };
};

const FIELDS = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.rating",
  "places.userRatingCount",
  "places.location",
].join(",");

/** Busca negocios por texto y zona con Google Places API (New). Ej.: "peluquerías Ruzafa Valencia". */
export async function searchPlaces(query: string, maxResults = 20): Promise<Place[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": requireEnv("GOOGLE_PLACES_API_KEY"),
      "X-Goog-FieldMask": FIELDS,
    },
    body: JSON.stringify({ textQuery: query, languageCode: "es", regionCode: "ES", pageSize: Math.min(maxResults, 20) }),
  });
  if (!res.ok) throw new Error(`Places API ${res.status}`);

  const data = (await res.json()) as { places?: RawPlace[] };
  return (data.places ?? []).map((p) => ({
    placeId: p.id,
    name: p.displayName?.text ?? "",
    address: p.formattedAddress ?? null,
    phone: p.internationalPhoneNumber ?? null,
    website: p.websiteUri ?? null,
    rating: p.rating ?? null,
    reviewsCount: p.userRatingCount ?? null,
    lat: p.location?.latitude ?? null,
    lng: p.location?.longitude ?? null,
  }));
}
