import { findPlace, isDay, type Place, places, today } from "@shared/booking";

export interface Stay {
  place: Place;
  from: string | null;
  to: string | null;
  guests: number;
}

/** The stay asked for in the URL (the home page's search bar and the "Voir les dates" buttons), ignoring what makes no sense. */
export const initialStay = (search: URLSearchParams): Stay => {
  const asked = Math.floor(Number(search.get("voyageurs")));
  const wanted = asked >= 1 ? asked : 2;
  const place = findPlace(search.get("hebergement")) ?? places.find(({ max }) => max >= wanted) ?? places[4];

  const day = (name: string) => {
    const value = search.get(name) ?? "";
    return isDay(value) && value >= today() ? value : null;
  };
  const from = day("arrivee");
  const to = day("depart");
  return { place, guests: Math.min(wanted, place.max), from, to: from && to && to > from ? to : null };
};
