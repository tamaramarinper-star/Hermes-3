import { describe, expect, it } from "vitest";
import { decodePortable, encodePortable } from "./portable";

describe("enlace de demo portátil", () => {
  it("ida y vuelta con acentos y eñes", () => {
    const d = encodePortable({ b: "Peluquería Doña Nuño", c: "València", s: "peluqueria", r: 4.6, n: 212 });
    expect(d).toMatch(/^[A-Za-z0-9_-]+$/);
    const demo = decodePortable(d);
    expect(demo?.lead.businessName).toBe("Peluquería Doña Nuño");
    expect(demo?.lead.city).toBe("València");
    expect(demo?.lead.reviewsCount).toBe(212);
  });

  it("rechaza datos vacíos, basura o demasiado largos", () => {
    expect(decodePortable(undefined)).toBeNull();
    expect(decodePortable("%%%")).toBeNull();
    expect(decodePortable(encodePortable({ b: "" }))).toBeNull();
    expect(decodePortable("a".repeat(900))).toBeNull();
  });
});
