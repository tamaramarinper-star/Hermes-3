import { describe, expect, it } from "vitest";
import { detectSector } from "./sector";

describe("detectSector", () => {
  it("reconoce sectores con acentos y plurales", () => {
    expect(detectSector("peluquerías en Ruzafa")).toBe("peluqueria");
    expect(detectSector("Clínica dental Sueca")).toBe("dental");
    expect(detectSector("taller mecánico Valencia")).toBe("taller");
    expect(detectSector("Fisioterapia Benimaclet")).toBe("fisioterapia");
  });

  it("devuelve 'otro' si solo hay una calle", () => {
    expect(detectSector("Calle de Sueca 12 Valencia")).toBe("otro");
  });
});
