const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** "Peluquería Lola" -> "peluqueria-lola" */
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** Slug único y difícil de adivinar: nombre + sufijo aleatorio ("peluqueria-lola-k3x9q"). */
export function generateSlug(name: string, random: () => number = Math.random): string {
  let suffix = "";
  for (let i = 0; i < 5; i++) suffix += ALPHABET[Math.floor(random() * ALPHABET.length)];
  const base = slugify(name) || "demo";
  return `${base}-${suffix}`;
}

export const isValidSlug = (slug: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 60;
