import { nightsBetween, type PlaceId, plural } from "./booking.ts";

/**
 * The price list, edited in /admin/tarifs: seasons (dates that come back every year) and, for each accommodation, a
 * price per night, per week-end and per week in each season. The same code works out the price of a stay on the
 * booking page, in the back office's simulator and on the server. Prices are in euros; `null` means "not set".
 */
export const offers = [
  { id: "grand", name: "Grand chalet" },
  { id: "petit", name: "Petit chalet" },
  { id: "maison", name: "La maison" },
  { id: "chambre-2", name: "Chambre d’hôte pour 2" },
  { id: "chambre-3", name: "Chambre d’hôte pour 3" },
  { id: "chambre-6", name: "Chambre d’hôte pour 6" },
  { id: "entiere", name: "La maison d’hôtes entière" },
] as const;
export type OfferId = (typeof offers)[number]["id"];
export const offerIds = offers.map(({ id }) => id) as [OfferId, ...OfferId[]];

export const formulas = [
  { id: "night", name: "La nuit" },
  { id: "weekend", name: "Le week-end (2 nuits)" },
  { id: "week", name: "La semaine" },
] as const;
export type FormulaId = (typeof formulas)[number]["id"];

export type Price = number | null;
export type SeasonPrices = Record<FormulaId, Price>;

/** Days are "MM-DD", both included. A period may run over New Year ("12-18" to "01-01"). */
export interface SeasonRange {
  from: string;
  to: string;
}

export interface Season {
  id: string;
  name: string;
  ranges: SeasonRange[];
  /** Shown under the season's dates, e.g. "7 nuits minimum". */
  note: string;
}

/** Cleaning, bed linen, tourist tax… Listed on the site, not added to the price of a stay. */
export interface Extra {
  id: string;
  name: string;
  /** "par personne", "par nuit et par adulte"… */
  unit: string;
  price: number;
}

export interface Pricing {
  seasons: Season[];
  prices: Record<OfferId, Record<string, SeasonPrices>>;
  extras: Extra[];
}

export const pricingLimits = { seasons: 12, ranges: 8, extras: 30, name: 60, note: 200, price: 100_000 } as const;

/** What the site starts with: two seasons to date and price. */
export const emptyPricing = (): Pricing => ({
  seasons: [
    { id: "basse", name: "Basse saison", ranges: [], note: "" },
    { id: "haute", name: "Haute saison", ranges: [], note: "" },
  ],
  prices: Object.fromEntries(offerIds.map((id) => [id, {}])) as Pricing["prices"],
  extras: [],
});

const noPrices: SeasonPrices = { night: null, weekend: null, week: null };
export const seasonPrices = (pricing: Pricing, offer: OfferId, season: string) => pricing.prices[offer][season] ?? noPrices;

/** The lowest price of some offers over the year, and whether it changes from one season or offer to another. */
export const lowestPrice = (pricing: Pricing, wanted: readonly OfferId[], formula: FormulaId) => {
  const known = wanted
    .flatMap((offer) => pricing.seasons.map(({ id }) => seasonPrices(pricing, offer, id)[formula]))
    .filter((price) => price !== null);
  return known.length ? { price: Math.min(...known), varies: new Set(known).size > 1 } : null;
};

/** Every day of a year as "MM-DD" (29 February is priced as the 28th). */
export const yearDays: readonly string[] = Array.from({ length: 365 }, (_, i) =>
  new Date(Date.UTC(2001, 0, 1 + i)).toISOString().slice(5, 10),
);

const isInRange = (day: string, { from, to }: SeasonRange) => (from <= to ? from <= day && day <= to : day >= from || day <= to);

const seasonsOn = (seasons: readonly Season[], day: string) =>
  seasons.filter(({ ranges }) => ranges.some((range) => isInRange(day, range)));

/** The first day two periods share: a day has one price. Null when there is none. */
export const findOverlap = (seasons: readonly Season[]) =>
  yearDays.find((day) => seasons.flatMap(({ ranges }) => ranges).filter((range) => isInRange(day, range)).length > 1) ?? null;

/** The days no season covers, as periods. */
export const uncoveredRanges = (seasons: readonly Season[]) => {
  const gaps: SeasonRange[] = [];
  let previous = "";
  for (const day of yearDays) {
    const isFree = seasonsOn(seasons, day).length === 0;
    const last = gaps.at(-1);
    if (isFree && last && last.to === previous) last.to = day;
    else if (isFree) gaps.push({ from: day, to: day });
    previous = day;
  }
  return gaps;
};

/** "12-18" as "18/12". */
export const sayMonthDay = (day: string) => `${day.slice(3)}/${day.slice(0, 2)}`;

const addDays = (day: string, count: number) => new Date(Date.parse(`${day}T00:00:00Z`) + count * 86_400_000).toISOString().slice(0, 10);
const FRIDAY = 5;

/** The room that suits the number of guests, for the only accommodation that has several prices. */
export const offerFor = (place: PlaceId, guests: number): OfferId => {
  if (place !== "chambre") return place;
  if (guests <= 2) return "chambre-2";
  return guests === 3 ? "chambre-3" : "chambre-6";
};

export interface Quote {
  total: number;
  /** "1 semaine", "2 nuits": what the total is made of. */
  lines: { label: string; amount: number }[];
}

/**
 * The price of a stay, or null when a night has none. Whole weeks are counted from the arrival; what is left is a
 * week-end (two nights from a Friday) when it has a price, else nights, else a share of the week. A week or a
 * week-end over two seasons takes the price of the one most of its nights are in, the first on a tie.
 */
export const quoteStay = (pricing: Pricing, offer: OfferId, from: string, to: string): Quote | null => {
  const nights = nightsBetween(from, to);
  if (nights < 1) return null;

  const pricesOn = (day: string) => {
    const monthDay = day.slice(5) === "02-29" ? "02-28" : day.slice(5);
    const [season] = seasonsOn(pricing.seasons, monthDay);
    return season ? seasonPrices(pricing, offer, season.id) : noPrices;
  };
  const stretch = (start: number, count: number) => Array.from({ length: count }, (_, i) => pricesOn(addDays(from, start + i)));
  const mostOf = (all: SeasonPrices[]) =>
    all.reduce((best, one) => (all.filter((p) => p === one).length > all.filter((p) => p === best).length ? one : best));
  const byNight = (all: SeasonPrices[]) => all.reduce<Price>((sum, { night }) => (sum === null || night === null ? null : sum + night), 0);

  const weeks = Math.floor(nights / 7);
  const rest = nights % 7;
  const lines: Quote["lines"] = [];

  let weeksAmount = 0;
  for (let i = 0; i < weeks; i++) {
    const week = stretch(i * 7, 7);
    const amount = mostOf(week).week ?? byNight(week);
    if (amount === null) return null;
    weeksAmount += amount;
  }
  if (weeks) lines.push({ label: plural(weeks, "semaine"), amount: weeksAmount });

  if (rest) {
    const start = addDays(from, weeks * 7);
    const left = stretch(weeks * 7, rest);
    const main = mostOf(left);
    const isWeekend = rest === 2 && new Date(start).getUTCDay() === FRIDAY && main.weekend !== null;
    const amount = isWeekend ? main.weekend : (byNight(left) ?? (main.week === null ? null : Math.round((main.week * rest) / 7)));
    if (amount === null) return null;
    lines.push({ label: isWeekend ? "Week-end" : plural(rest, "nuit"), amount });
  }
  return { total: lines.reduce((sum, { amount }) => sum + amount, 0), lines };
};

const amountFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
/** "1 380 €". */
export const sayEuros = (amount: number) => `${amountFormat.format(amount)} €`;
