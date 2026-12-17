import { describe, expect, it } from "vitest";
import { estimate, formatEur, formatRoi } from "./estimates";

describe("estimate", () => {
  it("reproduce las cifras de la landing de ejemplo (peluquería, 212 reseñas)", () => {
    const e = estimate({ reviewsCount: 212, sector: "peluqueria" });
    expect(e.missedPerMonth).toBe(55);
    expect(e.lostEur).toBe(880);
    expect(e.recoveredEur).toBe(530);
    expect(e.roi).toBe(10.8);
  });

  it("aplica un mínimo de consultas para negocios con pocas reseñas", () => {
    expect(estimate({ reviewsCount: 3, sector: "peluqueria" }).missedPerMonth).toBe(10);
  });

  it("usa un ticket por defecto para sectores desconocidos", () => {
    expect(estimate({ reviewsCount: 100, sector: "otro" }).lostEur).toBeGreaterThan(0);
  });

  it("formatea con coma decimal", () => {
    expect(formatRoi(10.8)).toBe("x10,8");
    expect(formatEur(880)).toBe("880 €");
  });
});
