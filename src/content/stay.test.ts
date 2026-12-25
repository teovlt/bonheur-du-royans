import { describe, expect, it } from "vitest";
import { questions } from "@/pages/Home/faq";
import { euros, fromPrice } from "./stay";

describe("prices", () => {
  it("shows a known price, and says so when it is not known", () => {
    expect(euros(85, " la nuit")).toBe("85 € la nuit");
    expect(euros(null, " la nuit")).toBe("Sur demande");
  });

  it("starts from the lowest known price", () => {
    expect(fromPrice(120, null, 85)).toBe("dès 85 € la nuit");
    expect(fromPrice(null, null)).toBe("Tarif sur demande");
  });
});

describe("questions", () => {
  it("leaves out the ones without an answer", () => {
    expect(questions({ arrivalFrom: null, departureBefore: null, pets: null })).toHaveLength(2);
    const all = questions({ arrivalFrom: "16 h", departureBefore: "11 h", pets: "Oui." });
    expect(all.map(({ answer }) => answer)).toEqual(expect.arrayContaining(["À partir de 16 h, départ avant 11 h.", "Oui."]));
  });
});
