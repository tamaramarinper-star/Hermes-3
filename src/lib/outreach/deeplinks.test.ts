import { describe, expect, it } from "vitest";
import { mailtoUrl, smsUrl, telUrl, whatsappUrl } from "./deeplinks";
import { toE164 } from "./phone";
import { renderTemplate } from "./templates";

describe("deeplinks", () => {
  it("whatsapp usa solo dígitos y codifica el texto", () => {
    expect(whatsappUrl("+34600112233", "Hola, ¿qué tal?")).toBe(
      "https://wa.me/34600112233?text=Hola%2C%20%C2%BFqu%C3%A9%20tal%3F",
    );
  });

  it("whatsapp sin texto no añade query", () => {
    expect(whatsappUrl("+34600112233")).toBe("https://wa.me/34600112233");
  });

  it("sms, tel y mailto", () => {
    expect(smsUrl("+34600112233", "hola")).toBe("sms:+34600112233?body=hola");
    expect(telUrl("+34600112233")).toBe("tel:+34600112233");
    expect(mailtoUrl("a@b.es", "Asunto uno", "Cuerpo")).toBe("mailto:a@b.es?subject=Asunto%20uno&body=Cuerpo");
  });
});

describe("phone", () => {
  it("normaliza móviles españoles a E.164", () => {
    expect(toE164("600 11 22 33")).toBe("+34600112233");
    expect(toE164("+34 600112233")).toBe("+34600112233");
  });
  it("rechaza números inválidos", () => {
    expect(toE164("123")).toBeNull();
  });
});

describe("renderTemplate", () => {
  it("sustituye variables y deja vacías las desconocidas", () => {
    expect(renderTemplate("Hola {{nombre_negocio}} en {{ciudad}} {{otra}}", { nombre_negocio: "Lola", ciudad: "Valencia" })).toBe(
      "Hola Lola en Valencia ",
    );
  });
});
