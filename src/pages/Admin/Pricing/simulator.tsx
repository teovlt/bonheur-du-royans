import { nightsBetween, plural } from "@shared/booking";
import { type OfferId, offers, type Pricing, quoteStay, sayEuros } from "@shared/pricing";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const answer = (pricing: Pricing, offer: OfferId, from: string, to: string) => {
  if (!from || !to) return "Choisissez une arrivée et un départ.";
  if (to <= from) return "Le départ doit être après l’arrivée.";
  const quote = quoteStay(pricing, offer, from, to);
  if (!quote) return "Pas de prix pour ces dates : le site affichera « Tarif à confirmer ensemble ».";
  const lines = quote.lines.map(({ label, amount }) => `${label} : ${sayEuros(amount)}`).join(" + ");
  return `${plural(nightsBetween(from, to), "nuit")} : ${sayEuros(quote.total)} (${lines})`;
};

/** What a visitor would be told for a stay, with the prices on screen, saved or not. */
export const Simulator = ({ pricing }: { pricing: Pricing }) => {
  const [stay, setStay] = useState({ offer: offers[0].id as OfferId, from: "", to: "" });
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="simulator-offer">Hébergement</Label>
          <select
            id="simulator-offer"
            value={stay.offer}
            onChange={(event) => setStay({ ...stay, offer: event.target.value as OfferId })}
            className="h-9 rounded-md border border-input bg-white px-3 text-sm"
          >
            {offers.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="simulator-from">Arrivée</Label>
          <Input id="simulator-from" type="date" value={stay.from} onChange={(event) => setStay({ ...stay, from: event.target.value })} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="simulator-to">Départ</Label>
          <Input id="simulator-to" type="date" value={stay.to} onChange={(event) => setStay({ ...stay, to: event.target.value })} />
        </div>
      </div>
      <output className="font-semibold">{answer(pricing, stay.offer, stay.from, stay.to)}</output>
    </div>
  );
};
