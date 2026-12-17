import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

/** Normaliza un teléfono a E.164 (+34600112233). Devuelve null si no es un número válido. */
export function toE164(input: string, defaultCountry: CountryCode = "ES"): string | null {
  const parsed = parsePhoneNumberFromString(input.trim(), defaultCountry);
  return parsed && parsed.isValid() ? parsed.number : null;
}

/** "+34600112233" -> "+34 600 11 22 33" (para mostrar). */
export function formatPhone(e164: string): string {
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164;
}
