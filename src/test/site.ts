import { emptyPricing, type Pricing } from "@shared/pricing";
import { defaultSiteInfo } from "@shared/site-info";
import type { Site } from "@/lib/site";

const pricing: Pricing = {
  seasons: [
    { id: "basse", name: "Basse saison", ranges: [{ from: "09-01", to: "06-30" }], note: "" },
    { id: "haute", name: "Haute saison", ranges: [{ from: "07-01", to: "08-31" }], note: "7 nuits minimum" },
  ],
  prices: {
    ...emptyPricing().prices,
    grand: { basse: { night: 80, weekend: null, week: 500 }, haute: { night: 120, weekend: null, week: 700 } },
    petit: { haute: { night: null, weekend: null, week: 400 } },
    maison: { haute: { night: 300, weekend: null, week: null } },
  },
  extras: [{ id: "menage", name: "Ménage", unit: "par séjour", price: 40 }],
};

/** A site whose owners filled everything in. */
export const filledSite = (): Site => ({
  pricing: structuredClone(pricing),
  info: { ...defaultSiteInfo(), phone: "01 02 03 04 05", arrivalFrom: "16 h", departureBefore: "11 h", pets: "Oui." },
});
