/** Estimaciones orientativas para la landing personalizada. Basadas en medias del sector y en las reseñas
 *  públicas del negocio (proxy de su volumen de clientes). Nunca se presentan como resultados garantizados. */

export const MONTHLY_FEE_EUR = 49;

/** Ticket medio por cita según sector (€). */
const SECTOR_TICKET: Record<string, number> = {
  peluqueria: 25,
  estetica: 45,
  clinica: 60,
  dental: 70,
  fisioterapia: 40,
  despacho: 80,
  taller: 90,
  inmobiliaria: 120,
  restaurante: 30,
};

/** Consultas sin atender por cada reseña pública (aprox. 26 %). */
const MISSED_PER_REVIEW = 0.26;
/** Proporción de consultas perdidas que realmente se convertiría en cita. */
const LOST_CONVERSION = 0.64;
/** Parte de lo perdido que se recupera con respuesta inmediata. */
const RECOVERY_RATE = 0.6;

export type Estimate = {
  missedPerMonth: number;
  lostEur: number;
  recoveredEur: number;
  roi: number;
  feeEur: number;
};

export function estimate(input: { reviewsCount: number; sector: string }): Estimate {
  const ticket = SECTOR_TICKET[input.sector] ?? 30;
  const missedPerMonth = Math.max(10, Math.round(input.reviewsCount * MISSED_PER_REVIEW));
  const lostEur = Math.round(missedPerMonth * ticket * LOST_CONVERSION);
  const recoveredEur = Math.round((lostEur * RECOVERY_RATE) / 10) * 10;
  const roi = Math.round((recoveredEur / MONTHLY_FEE_EUR) * 10) / 10;
  return { missedPerMonth, lostEur, recoveredEur, roi, feeEur: MONTHLY_FEE_EUR };
}

export const formatEur = (n: number) => `${n.toLocaleString("es-ES")} €`;
export const formatRoi = (n: number) => `x${n.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
export const formatRating = (n: number) => n.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
