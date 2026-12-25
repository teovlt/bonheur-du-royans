/**
 * What the owners still have to confirm. `null` means "not known yet": the site then says "Tarif sur demande", or
 * leaves the question out, instead of showing a made-up value. Prices are in euros.
 */
export type Price = number | null;

export const prices = {
  chalets: {
    grand: { night: null as Price, week: null as Price },
    petit: { night: null as Price, week: null as Price },
  },
  house: {
    low: { night: null as Price, weekend: null as Price, week: null as Price },
    high: { night: null as Price, weekend: null as Price, week: null as Price },
  },
  rooms: { two: null as Price, three: null as Price, six: null as Price, wholeGuesthouse: null as Price },
};

export const practical = {
  /** "16 h" */
  arrivalFrom: null as string | null,
  /** "11 h" */
  departureBefore: null as string | null,
  /** The whole answer to "Les animaux sont-ils acceptés ?" */
  pets: null as string | null,
};

export const phone = { label: "06 69 72 72 21", href: "tel:+33669727221" } as const;
export const email = "lebonheurduroyans@gmail.com";

export const euros = (price: Price, suffix = "") => (price === null ? "Sur demande" : `${price} €${suffix}`);

/** "dès 85 € la nuit", from the lowest known price. */
export const fromPrice = (...all: Price[]) => {
  const known = all.filter((price) => price !== null);
  return known.length ? `dès ${Math.min(...known)} € la nuit` : "Tarif sur demande";
};
