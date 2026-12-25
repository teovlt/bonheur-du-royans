import { formulas, type OfferId, offers, type Pricing, sayEuros, seasonPrices } from "@shared/pricing";
import { paths } from "@shared/routes";
import { BookingStrip, CompareTable, container, heading, Planks, Section, whiteCard } from "@/components/site/blocks";
import { usePageMeta } from "@/lib/page-meta";
import { sayRange } from "@/lib/prices";
import { useSite } from "@/lib/site";
import { cn } from "@/lib/utils";

const groups: { title: string; ids: OfferId[] }[] = [
  { title: "Les chalets", ids: ["grand", "petit"] },
  { title: "La maison", ids: ["maison"] },
  { title: "Les chambres d’hôte", ids: ["chambre-2", "chambre-3", "chambre-6", "entiere"] },
];

/** One row per formula that has a price; a single "Sur demande" row for an accommodation without any. */
const priceRows = (pricing: Pricing, ids: OfferId[]) =>
  offers
    .filter(({ id }) => ids.includes(id))
    .flatMap(({ id, name }) => {
      const rows = formulas
        .map((formula) => ({ formula, amounts: pricing.seasons.map((season) => seasonPrices(pricing, id, season.id)[formula.id]) }))
        .filter(({ amounts }) => amounts.some((amount) => amount !== null))
        .map(({ formula, amounts }) => [
          `${name}, ${formula.name.toLowerCase()}`,
          ...amounts.map((amount) => (amount === null ? "—" : sayEuros(amount))),
        ]);
      return rows.length ? rows : [[name, ...pricing.seasons.map(() => "Sur demande")]];
    });

export const Prices = () => {
  usePageMeta("Tarifs", "Les tarifs des chalets en A, de la maison et des chambres d’hôte du Bonheur du Royans, saison par saison.");
  const { pricing, info } = useSite();
  const dated = pricing.seasons.filter(({ ranges }) => ranges.length > 0);
  const practical = [
    info.arrivalFrom && `Arrivée à partir de ${info.arrivalFrom}`,
    info.departureBefore && `Départ avant ${info.departureBefore}`,
    "Petit-déjeuner compris dans les chambres d’hôte",
    "Chèques vacances acceptés à La Motte-Fanjas",
  ].filter((line) => line !== "");

  return (
    <>
      <section className="bg-sky">
        <div className={cn(container, "hero-text flex flex-col gap-4 pt-10 pb-[52px]")}>
          <h1 className="font-display text-[52px] text-burgundy uppercase leading-[1.12] desk:text-7xl">Tarifs</h1>
          <p className="max-w-[640px] text-[21px] leading-normal">
            Choisissez vos dates sur la page Réserver : le prix de votre séjour s’affiche tout de suite.
          </p>
        </div>
      </section>

      <Section>
        {groups.map(({ title, ids }) => (
          <div key={title} className="flex flex-col gap-5">
            <h2 className={heading}>{title}</h2>
            <CompareTable label={title} columns={pricing.seasons.map(({ name }) => name)} rows={priceRows(pricing, ids)} />
          </div>
        ))}
      </Section>

      {dated.length > 0 && (
        <section className="bg-white">
          <div className={cn(container, "flex flex-col gap-10 py-14 desk:py-24")}>
            <h2 className={heading}>Les saisons</h2>
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-7">
              {dated.map(({ id, name, ranges, note }) => (
                <li key={id} className="border-sky-edge border-b-4 bg-mist px-6 py-5">
                  <h3 className="font-bold text-2xl text-burgundy leading-tight">{name}</h3>
                  {ranges.map((range) => (
                    <p key={range.from} className="mt-1 first-letter:uppercase">
                      {sayRange(range)}
                    </p>
                  ))}
                  {note && <p className="mt-2 font-bold">{note}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="bg-sky">
        <div className={cn(container, "grid gap-12 py-14 desk:grid-cols-2 desk:py-24")}>
          <div className="flex flex-col gap-7">
            <h2 className={heading}>À savoir</h2>
            <Planks items={practical.map((line, i) => [line, [92, 78, 100, 86][i]] as const)} />
          </div>
          {pricing.extras.length > 0 && (
            <div className="flex flex-col gap-7">
              <h2 className={heading}>En plus</h2>
              <ul className={cn(whiteCard, "px-6 py-2")}>
                {pricing.extras.map(({ id, name, unit, price }) => (
                  <li key={id} className="flex justify-between gap-4 border-[#c9ddea] border-b-2 py-3 last:border-b-0">
                    <span>{name}</span>
                    <strong className="text-right">
                      {sayEuros(price)} {unit}
                    </strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <BookingStrip title="Combien pour vos dates ?" text="Le calendrier calcule le prix de votre séjour." bookingUrl={paths.booking} />
    </>
  );
};
