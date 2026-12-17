import "server-only";
import { requireEnv } from "@/lib/env";
import { toE164 } from "@/lib/outreach/phone";
import type { FoundPlace } from "@/lib/b2b/types";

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

/** "Calle de Sueca, 12, 46006 València, España" -> "València" */
const cityFrom = (address?: string) => address?.match(/\b\d{5}\s+([^,]+)/)?.[1]?.trim() ?? null;

/** Busca negocios con Google Places API (New). Vale un negocio ("peluquerías Ruzafa Valencia")
 *  o una calle ("Calle Sueca 12 Valencia"). */
export async function searchPlaces(query: string, maxResults = 20): Promise<FoundPlace[]> {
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
    city: cityFrom(p.formattedAddress),
    phone: p.internationalPhoneNumber ?? null,
    phoneE164: p.internationalPhoneNumber ? toE164(p.internationalPhoneNumber) : null,
    website: p.websiteUri ?? null,
    rating: p.rating ?? null,
    reviewsCount: p.userRatingCount ?? null,
    lat: p.location?.latitude ?? null,
    lng: p.location?.longitude ?? null,
  }));
}
