import { describe, expect, it } from "vitest";
import { fullPeriods } from "../../shared/booking.ts";
import {
  emptyPricing,
  findOverlap,
  lowestPrice,
  offerFor,
  type Pricing,
  quoteStay,
  type SeasonPrices,
  sayEuros,
  sayMonthDay,
  uncoveredRanges,
} from "../../shared/pricing.ts";

const price = (night: number | null, weekend: number | null, week: number | null): SeasonPrices => ({ night, weekend, week });

/** High season in July and August, low season the rest of the year (over New Year). */
const pricing: Pricing = {
  seasons: [
    { id: "basse", name: "Basse saison", ranges: [{ from: "09-01", to: "06-30" }], note: "" },
    { id: "haute", name: "Haute saison", ranges: [{ from: "07-01", to: "08-31" }], note: "" },
  ],
  prices: {
    ...emptyPricing().prices,
    grand: { basse: price(80, 150, 500), haute: price(120, null, 700) },
    maison: { basse: price(null, 400, 1000), haute: price(null, null, 1400) },
    petit: { haute: price(60, null, null) },
  },
  extras: [],
};
const quote = (offer: Parameters<typeof quoteStay>[1], from: string, to: string) => quoteStay(pricing, offer, from, to);

describe("quoteStay", () => {
  it("counts nights, each at the price of its season", () => {
    expect(quote("grand", "2027-06-29", "2027-07-02")).toEqual({ total: 280, lines: [{ label: "3 nuits", amount: 280 }] });
  });

  it("counts whole weeks, then the nights left", () => {
    expect(quote("grand", "2027-07-03", "2027-07-18")).toEqual({
      total: 1520,
      lines: [
        { label: "2 semaines", amount: 1400 },
        { label: "1 nuit", amount: 120 },
      ],
    });
  });

  it("gives a week over two seasons the price of the one most of its nights are in", () => {
    expect(quote("grand", "2027-06-28", "2027-07-05")?.total).toBe(700);
    expect(quote("grand", "2027-06-25", "2027-07-02")?.total).toBe(500);
  });

  it("knows a week-end from two other nights", () => {
    expect(quote("grand", "2027-03-05", "2027-03-07")).toEqual({ total: 150, lines: [{ label: "Week-end", amount: 150 }] });
    expect(quote("grand", "2027-03-08", "2027-03-10")?.total).toBe(160);
    expect(quote("grand", "2027-07-09", "2027-07-11")?.total).toBe(240);
  });

  it("falls back on a share of the week, or on seven nights", () => {
    expect(quote("maison", "2027-07-05", "2027-07-08")?.total).toBe(600);
    expect(quote("petit", "2027-07-05", "2027-07-12")?.total).toBe(420);
  });

  it("has no price when a night has none, and for no night at all", () => {
    expect(quote("petit", "2027-06-29", "2027-07-02")).toBeNull();
    expect(quote("petit", "2027-06-21", "2027-06-28")).toBeNull();
    expect(quote("grand", "2027-07-02", "2027-07-02")).toBeNull();
    expect(quoteStay(emptyPricing(), "grand", "2027-07-02", "2027-07-05")).toBeNull();
  });

  it("prices 29 February as the 28th", () => {
    expect(quote("grand", "2028-02-29", "2028-03-01")?.total).toBe(80);
  });
});

describe("seasons", () => {
  it("must not share a day", () => {
    expect(findOverlap(pricing.seasons)).toBeNull();
    expect(findOverlap([...pricing.seasons, { id: "paques", name: "Pâques", ranges: [{ from: "04-01", to: "04-10" }], note: "" }])).toBe(
      "04-01",
    );
  });

  it("may leave days without a price", () => {
    expect(uncoveredRanges(pricing.seasons)).toEqual([]);
    expect(uncoveredRanges([{ id: "a", name: "A", ranges: [{ from: "02-01", to: "11-30" }], note: "" }])).toEqual([
      { from: "01-01", to: "01-31" },
      { from: "12-01", to: "12-31" },
    ]);
  });
});

describe("prices", () => {
  it("start from the lowest one", () => {
    expect(lowestPrice(pricing, ["grand"], "night")).toEqual({ price: 80, varies: true });
    expect(lowestPrice(pricing, ["petit"], "night")).toEqual({ price: 60, varies: false });
    expect(lowestPrice(pricing, ["entiere"], "night")).toBeNull();
  });

  it("depend on the room for a guest room", () => {
    expect(["maison", "chambre", "chambre", "chambre"].map((place, i) => offerFor(place as "maison", i + 1))).toEqual([
      "maison",
      "chambre-2",
      "chambre-3",
      "chambre-6",
    ]);
  });

  it("read as in French", () => {
    expect(sayEuros(1380.5).replace(/\s/g, " ")).toBe("1 380,5 €");
    expect(sayMonthDay("12-18")).toBe("18/12");
  });
});

describe("fullPeriods", () => {
  const stay = (place: "grand" | "chambre" | "entiere" | "petit", from: string, to: string) => ({ place, from, to });

  it("is full where the owners blocked the dates", () => {
    expect(fullPeriods([stay("grand", "2027-07-01", "2027-07-05")], [])).toEqual([stay("grand", "2027-07-01", "2027-07-05")]);
  });

  it("needs a stay in both large chalets to be full", () => {
    const one = stay("grand", "2027-07-01", "2027-07-10");
    expect(fullPeriods([], [one])).toEqual([]);
    expect(fullPeriods([], [one, stay("grand", "2027-07-05", "2027-07-12")])).toEqual([stay("grand", "2027-07-05", "2027-07-10")]);
  });

  it("joins stays that follow each other", () => {
    const stays = [
      stay("petit", "2027-07-01", "2027-07-05"),
      stay("petit", "2027-07-05", "2027-07-08"),
      stay("petit", "2027-07-20", "2027-07-22"),
    ];
    expect(fullPeriods([], stays)).toEqual([stay("petit", "2027-07-01", "2027-07-08"), stay("petit", "2027-07-20", "2027-07-22")]);
  });

  it("never rents the whole guesthouse and one of its rooms together", () => {
    const days = ["2027-07-01", "2027-07-05"] as const;
    expect(fullPeriods([], [stay("entiere", ...days)])).toEqual([stay("chambre", ...days), stay("entiere", ...days)]);
    expect(fullPeriods([], [stay("chambre", ...days)])).toEqual([stay("entiere", ...days)]);
    expect(fullPeriods([stay("chambre", ...days)], [])).toEqual([stay("chambre", ...days), stay("entiere", ...days)]);
  });
});
