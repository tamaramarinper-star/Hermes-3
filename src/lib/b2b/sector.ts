const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Orden importa: la primera regla que encaje gana (dental antes que clínica). */
const RULES: [RegExp, string][] = [
  [/peluquer|barber/, "peluqueria"],
  [/estetic|manicur|unas\b|depila|\bspa\b/, "estetica"],
  [/dentis|dental|odontol|ortodon/, "dental"],
  [/fisio|osteopat|quiropr/, "fisioterapia"],
  [/clinic|medic|psicolog|podolog|veterin/, "clinica"],
  [/abogad|gestor|asesor|gestori|notari|despacho|contab/, "despacho"],
  [/taller|mecanic|neumatic|chapa/, "taller"],
  [/inmobiliar|alquiler/, "inmobiliaria"],
  [/restaurant|cafeter|pizzer|tapas|\bbar\b/, "restaurante"],
];

/** Deduce el sector a partir de lo que se buscó ("peluquerías en Ruzafa" -> "peluqueria"). */
export function detectSector(query: string): string {
  const q = norm(query);
  for (const [re, sector] of RULES) if (re.test(q)) return sector;
  return "otro";
}
