/** Enlaces nativos para contactar a un lead desde el móvil: se abre la app del usuario (WhatsApp, SMS, correo, teléfono). */

const digits = (phone: string) => phone.replace(/\D/g, "");

export function whatsappUrl(phoneE164: string, text?: string): string {
  const base = `https://wa.me/${digits(phoneE164)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function smsUrl(phoneE164: string, body?: string): string {
  const base = `sms:${phoneE164}`;
  return body ? `${base}?body=${encodeURIComponent(body)}` : base;
}

export function mailtoUrl(email: string, subject?: string, body?: string): string {
  const params: string[] = [];
  if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
  if (body) params.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${email}${params.length ? `?${params.join("&")}` : ""}`;
}

export function telUrl(phoneE164: string): string {
  return `tel:${phoneE164}`;
}
