import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyWhatsAppSignature } from "./signature";

const secret = "s3cret";
const body = JSON.stringify({ hello: "world" });
const sign = (b: string) => `sha256=${createHmac("sha256", secret).update(b).digest("hex")}`;

describe("verifyWhatsAppSignature", () => {
  it("acepta una firma válida", () => {
    expect(verifyWhatsAppSignature(body, sign(body), secret)).toBe(true);
  });
  it("rechaza un cuerpo alterado", () => {
    expect(verifyWhatsAppSignature(body + " ", sign(body), secret)).toBe(false);
  });
  it("rechaza cabeceras ausentes o mal formadas", () => {
    expect(verifyWhatsAppSignature(body, null, secret)).toBe(false);
    expect(verifyWhatsAppSignature(body, "md5=abc", secret)).toBe(false);
  });
});
