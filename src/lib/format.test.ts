import { describe, expect, it } from "vitest";
import { daysUntil, isoToLocalInput, localToIso, todayRange } from "./format";

describe("localToIso", () => {
  it("invierno (UTC+1)", () => expect(localToIso("2027-01-10T10:00")).toBe("2027-01-10T09:00:00.000Z"));
  it("verano (UTC+2)", () => expect(localToIso("2027-07-10T10:00")).toBe("2027-07-10T08:00:00.000Z"));
  it("día del cambio de hora de marzo", () => expect(localToIso("2027-03-28T12:00")).toBe("2027-03-28T10:00:00.000Z"));
  it("rechaza texto inválido", () => {
    expect(localToIso("10/01/2027")).toBeNull();
    expect(localToIso("")).toBeNull();
  });
});

describe("isoToLocalInput", () => {
  it("es la inversa de localToIso", () => {
    for (const v of ["2027-01-10T10:00", "2027-07-10T23:30", "2027-12-31T00:00"]) {
      expect(isoToLocalInput(localToIso(v)!)).toBe(v);
    }
  });
});

describe("todayRange", () => {
  it("cubre el día de Madrid, no el de UTC", () => {
    // 23:30 UTC del 9 de enero ya es el 10 en Madrid
    const { from, to } = todayRange("Europe/Madrid", new Date("2027-01-09T23:30:00Z"));
    expect(from).toBe("2027-01-09T23:00:00.000Z");
    expect(to).toBe("2027-01-10T23:00:00.000Z");
  });
});

describe("daysUntil", () => {
  it("cuenta días enteros", () => {
    const now = Date.parse("2027-01-01T00:00:00Z");
    expect(daysUntil("2027-01-11T00:00:00Z", now)).toBe(10);
    expect(daysUntil("2026-12-30T00:00:00Z", now)).toBe(-2);
  });
});
