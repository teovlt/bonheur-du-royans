import { sayDay } from "@shared/booking";
import { type FormulaId, lowestPrice, type OfferId, type Pricing, type SeasonRange, sayEuros } from "@shared/pricing";

/** "120 €", "dès 85 €" when it depends on the season, "Sur demande" when there is no price. */
export const sayLowest = (pricing: Pricing, offers: readonly OfferId[], formula: FormulaId) => {
  const lowest = lowestPrice(pricing, offers, formula);
  if (!lowest) return "Sur demande";
  return `${lowest.varies ? "dès " : ""}${sayEuros(lowest.price)}`;
};

/** The price line of an accommodation: by the night, else by the week. */
export const fromPrice = (pricing: Pricing, ...offers: OfferId[]) => {
  if (lowestPrice(pricing, offers, "night")) return `${sayLowest(pricing, offers, "night")} la nuit`;
  if (lowestPrice(pricing, offers, "week")) return `${sayLowest(pricing, offers, "week")} la semaine`;
  return "Tarif sur demande";
};

/** "du 1er juillet au 31 août". */
export const sayRange = ({ from, to }: SeasonRange) => `du ${sayDay(`2001-${from}`)} au ${sayDay(`2001-${to}`)}`;
