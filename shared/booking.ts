/**
 * What can be booked, and the date arithmetic of a stay. Shared by the booking page, the back office and the server.
 * Days are "YYYY-MM-DD" strings: they sort as text and carry no time zone.
 */
export const places = [
  { id: "grand", name: "Grand chalet", detail: "5 personnes", max: 5, village: "La Motte-Fanjas" },
  { id: "petit", name: "Petit chalet", detail: "2 personnes", max: 2, village: "La Motte-Fanjas" },
  { id: "maison", name: "La maison", detail: "10 personnes", max: 10, village: "Sainte-Eulalie-en-Royans" },
  { id: "chambre", name: "Une chambre d’hôte", detail: "2, 3 ou 6 personnes", max: 6, village: "La Motte-Fanjas" },
  { id: "entiere", name: "La maison d’hôtes entière", detail: "15 personnes", max: 15, village: "La Motte-Fanjas" },
] as const;

export type Place = (typeof places)[number];
export type PlaceId = Place["id"];
export const placeIds = places.map(({ id }) => id) as [PlaceId, ...PlaceId[]];
export const findPlace = (id: string | null) => places.find((place) => place.id === id);

/** The form's limits, for its inputs and the server's validation. */
export const bookingLimits = { name: 100, phone: 30, phoneMin: 6, email: 254, message: 2000 } as const;

/** A field hidden from people with CSS: only bots fill it in. A filled honeypot gets a fake success. */
export const BOOKING_HONEYPOT = "website";

export interface BookingRequest {
  place: PlaceId;
  from: string;
  to: string;
  guests: number;
  name: string;
  phone: string;
  email: string;
  message: string;
}

/** What the owners make of a request. Confirming it takes its dates in the calendar. */
export const requestStatuses = ["new", "answered", "confirmed", "refused"] as const;
export type RequestStatus = (typeof requestStatuses)[number];

/** A request as the back office shows it. */
export interface StoredRequest extends BookingRequest {
  id: string;
  /** ISO date and time. */
  createdAt: string;
  status: RequestStatus;
  /** For the owners only. */
  note: string;
  /** The price shown to the visitor when they sent it, null if the dates had none. */
  estimate: number | null;
  /** The price agreed with the visitor, when it is another one. */
  agreedPrice: number | null;
}

/** Nights already taken: from the arrival day to the departure day, which is free again for the next arrival. */
export interface TakenPeriod {
  place: PlaceId;
  from: string;
  to: string;
}

const DAY_MS = 86_400_000;
const time = (day: string) => Date.parse(`${day}T00:00:00Z`);

/** A real calendar day written YYYY-MM-DD ("2027-02-30" is not). */
export const isDay = (value: string) => {
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value) ? time(value) : Number.NaN;
  return !Number.isNaN(parsed) && new Date(parsed).toISOString().startsWith(value);
};

/** Today at the gîte, whatever the time zone of the visitor or the server. */
export const today = (now = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(now);

export const nightsBetween = (from: string, to: string) => Math.round((time(to) - time(from)) / DAY_MS);

/** Whether a stay from one day to another (departure) meets a night already taken. */
export const isStayTaken = (taken: readonly TakenPeriod[], place: PlaceId, from: string, to: string) =>
  taken.some((period) => period.place === place && period.from < to && period.to > from);

export const isNightTaken = (taken: readonly TakenPeriod[], place: PlaceId, day: string) =>
  taken.some((period) => period.place === place && period.from <= day && day < period.to);

/** How many of each can be rented at once. */
const units: Record<PlaceId, number> = { grand: 2, petit: 1, maison: 1, chambre: 4, entiere: 1 };

/**
 * The nights with nothing left to rent, from the dates the owners blocked and the stays they confirmed. A blocked
 * place is full; confirmed stays fill it once every unit is taken. The guesthouse and its rooms are the same walls:
 * a stay in the whole house takes the rooms, a taken room takes the whole house.
 */
export const fullPeriods = (blocked: readonly TakenPeriod[], stays: readonly TakenPeriod[]): TakenPeriod[] => {
  const days = [...new Set([...blocked, ...stays].flatMap(({ from, to }) => [from, to]))].sort();
  const full: TakenPeriod[] = [];
  for (const place of placeIds) {
    let last: TakenPeriod | undefined;
    // Nothing changes between two of these days: looking at the first night of each stretch is enough
    for (const [i, from] of days.slice(0, -1).entries()) {
      const staysIn = (id: PlaceId) => stays.filter((stay) => stay.place === id && stay.from <= from && from < stay.to).length;
      const isFull =
        isNightTaken(blocked, place, from) ||
        staysIn(place) >= units[place] ||
        (place === "chambre" && staysIn("entiere") > 0) ||
        (place === "entiere" && (staysIn("chambre") > 0 || isNightTaken(blocked, "chambre", from)));
      if (!isFull) last = undefined;
      else if (last) last.to = days[i + 1];
      else {
        last = { place, from, to: days[i + 1] };
        full.push(last);
      }
    }
  }
  return full;
};

const dayFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
/** "15 juillet", "1er août". */
export const sayDay = (day: string) => dayFormat.format(time(day)).replace(/^1 /, "1er ");
/** "du 15 juillet au 22 juillet 2027". */
export const sayStay = (from: string, to: string) => `du ${sayDay(from)} au ${sayDay(to)} ${to.slice(0, 4)}`;
export const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;
