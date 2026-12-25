import {
  type Extra,
  type FormulaId,
  findOverlap,
  formulas,
  type OfferId,
  offers,
  type Pricing,
  pricingLimits,
  type Season,
  type SeasonRange,
  sayMonthDay,
  seasonPrices,
  uncoveredRanges,
  yearDays,
} from "@shared/pricing";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useSavedSite } from "../use-saved-site";
import { Simulator } from "./simulator";

const Block = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <Card>
    <CardHeader>
      <CardTitle>
        <h2>{title}</h2>
      </CardTitle>
      <CardDescription>{text}</CardDescription>
    </CardHeader>
    <CardContent className="flex flex-col gap-4">{children}</CardContent>
  </Card>
);

const isRealDay = (day: string) => yearDays.includes(day);

/** A day typed as JJ/MM and kept as "MM-DD". What is not a day yet is kept as typed, and refused on save. */
const DayInput = ({ label, day, onChange }: { label: string; day: string; onChange: (day: string) => void }) => (
  <Input
    aria-label={label}
    aria-invalid={!isRealDay(day)}
    placeholder="JJ/MM"
    maxLength={5}
    value={isRealDay(day) ? sayMonthDay(day) : day}
    onChange={({ target }) => {
      const [, date, month] = /^(\d\d)\/(\d\d)$/.exec(target.value) ?? [];
      const typed = `${month}-${date}`;
      onChange(isRealDay(typed) ? typed : target.value);
    }}
    className="w-20"
  />
);

const SeasonCard = ({ season, onChange, onRemove }: { season: Season; onChange: (season: Season) => void; onRemove?: () => void }) => {
  const { name, ranges, note } = season;
  const setRange = (index: number, change: Partial<SeasonRange>) =>
    onChange({ ...season, ranges: ranges.map((range, i) => (i === index ? { ...range, ...change } : range)) });
  return (
    <li className="flex flex-col gap-3 rounded-md border p-4">
      <Input
        aria-label="Nom de la saison"
        aria-invalid={!name.trim()}
        placeholder="Nom, ex. Pâques"
        maxLength={pricingLimits.name}
        value={name}
        onChange={({ target }) => onChange({ ...season, name: target.value })}
        className="font-semibold"
      />
      {ranges.map((range, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: two periods may be equal while they are typed
        <div key={i} className="flex items-center gap-2 text-sm">
          du
          <DayInput label={`${name}, période ${i + 1}, début`} day={range.from} onChange={(from) => setRange(i, { from })} />
          au
          <DayInput label={`${name}, période ${i + 1}, fin`} day={range.to} onChange={(to) => setRange(i, { to })} />
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label={`Retirer la période ${i + 1} de ${name}`}
            onClick={() => onChange({ ...season, ranges: ranges.filter((_, other) => other !== i) })}
          >
            Retirer
          </Button>
        </div>
      ))}
      <Input
        aria-label={`Précision pour ${name}`}
        placeholder="Précision, ex. 7 nuits minimum"
        maxLength={pricingLimits.note}
        value={note}
        onChange={({ target }) => onChange({ ...season, note: target.value })}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={ranges.length >= pricingLimits.ranges}
          onClick={() => onChange({ ...season, ranges: [...ranges, { from: "", to: "" }] })}
        >
          Ajouter une période
        </Button>
        {onRemove && (
          <Button type="button" size="sm" variant="ghost" aria-label={`Supprimer la saison ${name}`} onClick={onRemove}>
            Supprimer
          </Button>
        )}
      </div>
    </li>
  );
};

/** Why the prices cannot be saved as they are, or null. */
const problemOf = ({ seasons, extras }: Pricing) => {
  if (seasons.some(({ name }) => !name.trim())) return "Donnez un nom à chaque saison.";
  if (seasons.some(({ ranges }) => ranges.some(({ from, to }) => !isRealDay(from) || !isRealDay(to)))) {
    return "Une date de saison n’est pas valable : écrivez-la JJ/MM, par exemple 01/07.";
  }
  const shared = findOverlap(seasons);
  if (shared) return `Le ${sayMonthDay(shared)} est dans deux périodes : raccourcissez l’une des deux.`;
  if (extras.some(({ name }) => !name.trim())) return "Donnez un nom à chaque supplément.";
  return null;
};

const toPrice = (value: string) => (value === "" ? null : Math.min(Math.max(Number(value), 0), pricingLimits.price));

const PricingForm = ({ saved }: { saved: Pricing }) => {
  const [pricing, setPricing] = useState(saved);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const { seasons, prices, extras } = pricing;

  const change = (next: Partial<Pricing>) => {
    setPricing({ ...pricing, ...next });
    setIsDirty(true);
  };
  const setPrice = (offer: OfferId, season: string, formula: FormulaId, value: string) =>
    change({
      prices: {
        ...prices,
        [offer]: { ...prices[offer], [season]: { ...seasonPrices(pricing, offer, season), [formula]: toPrice(value) } },
      },
    });
  const removeSeason = ({ id, name }: Season) => {
    if (!window.confirm(`Supprimer « ${name} » ? Ses dates et ses prix seront perdus à l’enregistrement.`)) return;
    const kept = offers.map((offer) => {
      const { [id]: _, ...others } = prices[offer.id];
      return [offer.id, others];
    });
    change({ seasons: seasons.filter((season) => season.id !== id), prices: Object.fromEntries(kept) });
  };
  const setExtra = (id: string, next: Partial<Extra>) =>
    change({ extras: extras.map((extra) => (extra.id === id ? { ...extra, ...next } : extra)) });

  const problem = problemOf(pricing);
  const gaps = uncoveredRanges(seasons);

  const save = async () => {
    setSaving(true);
    try {
      setPricing(await api<Pricing>("/admin/pricing", { method: "PUT", body: pricing }));
      setIsDirty(false);
      toast.success("Tarifs enregistrés : le site est à jour.");
    } catch {
      toast.error("L’enregistrement a échoué. Vos changements sont toujours à l’écran.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Block title="Dates des saisons" text="Jour et mois, valables chaque année. Une période peut passer le Nouvel An (18/12 au 01/01).">
        {problem === null && gaps.length > 0 && (
          <p role="status" className="rounded-md bg-secondary px-4 py-3 text-secondary-foreground">
            Ces jours n’ont pas de saison, donc pas de prix :{" "}
            {gaps.map(({ from, to }) => `du ${sayMonthDay(from)} au ${sayMonthDay(to)}`).join(", ")}.
          </p>
        )}
        <ul className="grid gap-4 md:grid-cols-2">
          {seasons.map((season) => (
            <SeasonCard
              key={season.id}
              season={season}
              onChange={(next) => change({ seasons: seasons.map((other) => (other.id === season.id ? next : other)) })}
              onRemove={seasons.length > 1 ? () => removeSeason(season) : undefined}
            />
          ))}
        </ul>
        <Button
          type="button"
          variant="outline"
          className="self-start"
          disabled={seasons.length >= pricingLimits.seasons}
          onClick={() => change({ seasons: [...seasons, { id: `saison-${Date.now()}`, name: "", ranges: [], note: "" }] })}
        >
          Ajouter une saison
        </Button>
      </Block>

      <Block
        title="Prix par saison"
        text="En euros. Laissez vide ce que vous ne proposez pas : le site affiche « — », ou « Sur demande » si tout est vide."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <td />
                {seasons.map(({ id, name }) => (
                  <th key={id} scope="col" className="px-2 py-2">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            {offers.map((offer) => (
              <tbody key={offer.id} className="border-b">
                <tr>
                  <th colSpan={seasons.length + 1} scope="rowgroup" className="pt-4 pb-1 text-base">
                    {offer.name}
                  </th>
                </tr>
                {formulas.map((formula) => (
                  <tr key={formula.id}>
                    <th scope="row" className="py-1 pr-4 font-normal">
                      {formula.name}
                    </th>
                    {seasons.map((season) => (
                      <td key={season.id} className="px-2 py-1">
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          aria-label={`${offer.name}, ${formula.name}, ${season.name}`}
                          value={seasonPrices(pricing, offer.id, season.id)[formula.id] ?? ""}
                          onChange={({ target }) => setPrice(offer.id, season.id, formula.id, target.value)}
                          className="w-28"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </Block>

      <Block title="Simulateur" text="Le prix qu’un voyageur verrait, avec les tarifs à l’écran, même avant de les enregistrer.">
        <Simulator pricing={pricing} />
        <p className="text-muted-foreground text-sm">
          Le séjour est compté en semaines depuis l’arrivée, puis en nuits. Deux nuits à partir d’un vendredi prennent le prix du week-end.
          Sans prix à la nuit, les nuits restantes sont une part de la semaine.
        </p>
      </Block>

      <Block title="Suppléments" text="Ménage, draps, taxe de séjour… Affichés sur la page Tarifs, sans être ajoutés au prix calculé.">
        {extras.map(({ id, name, unit, price }) => (
          <div key={id} className="grid gap-2 sm:grid-cols-[2fr_2fr_1fr_auto]">
            <Input
              aria-label="Nom du supplément"
              placeholder="Ménage"
              maxLength={pricingLimits.name}
              value={name}
              onChange={({ target }) => setExtra(id, { name: target.value })}
            />
            <Input
              aria-label={`Unité de ${name}`}
              placeholder="par personne"
              maxLength={pricingLimits.name}
              value={unit}
              onChange={({ target }) => setExtra(id, { unit: target.value })}
            />
            <Input
              type="number"
              min={0}
              step="0.01"
              aria-label={`Prix de ${name}`}
              value={price}
              onChange={({ target }) => setExtra(id, { price: toPrice(target.value) ?? 0 })}
            />
            <Button
              type="button"
              variant="ghost"
              aria-label={`Supprimer ${name}`}
              onClick={() => change({ extras: extras.filter((extra) => extra.id !== id) })}
            >
              Supprimer
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="self-start"
          disabled={extras.length >= pricingLimits.extras}
          onClick={() => change({ extras: [...extras, { id: `option-${Date.now()}`, name: "", unit: "", price: 0 }] })}
        >
          Ajouter un supplément
        </Button>
      </Block>

      <div className="sticky bottom-0 flex flex-wrap items-center gap-4 border-t bg-background py-4">
        <Button type="button" disabled={!isDirty || problem !== null || saving} onClick={save}>
          Enregistrer les tarifs
        </Button>
        {problem ? (
          <p role="alert" className="font-medium text-destructive">
            {problem}
          </p>
        ) : (
          isDirty && <p className="text-muted-foreground">Changements pas encore enregistrés.</p>
        )}
      </div>
    </>
  );
};

/** The price list, kept by the owners. */
export const AdminPricing = () => {
  const site = useSavedSite();
  if (site === null) return <p role="alert">Impossible de charger les tarifs. Rechargez la page.</p>;
  if (!site) return null;
  return (
    <>
      <h1 className="text-2xl font-semibold">Tarifs</h1>
      <PricingForm saved={site.pricing} />
    </>
  );
};
