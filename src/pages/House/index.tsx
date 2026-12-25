import { formulas, sayEuros, seasonPrices } from "@shared/pricing";
import { paths } from "@shared/routes";
import bedroom from "@/assets/maison-chambre.jpg";
import bathroom from "@/assets/maison-salle-de-bain.jpg";
import livingRoom from "@/assets/maison-sejour.jpg";
import aerial from "@/assets/maison-vue-du-ciel.jpg";
import { AlsoHere } from "@/components/site/also-here";
import { BookingStrip, CompareTable, container, DatesButton, heading, Planks, Section } from "@/components/site/blocks";
import { Gallery, Photo } from "@/components/site/gallery";
import { usePageMeta } from "@/lib/page-meta";
import { fromPrice } from "@/lib/prices";
import { useSite } from "@/lib/site";
import { cn } from "@/lib/utils";

const photos = {
  aerial: { src: aerial, alt: "La maison vue du ciel, entourée de noyers, le Vercors au fond" },
  livingRoom: { src: livingRoom, alt: "Séjour et cuisine ouverte : îlot rouge, mur bleu, canapé et table à manger" },
  bedroom: { src: bedroom, alt: "Chambre de la maison, coussins orange et fleurs rouges au mur" },
  bathroom: { src: bathroom, alt: "Salle de bain avec deux vasques et baignoire" },
};

const bookingUrl = `${paths.booking}?hebergement=maison`;

export const House = () => {
  const { pricing } = useSite();
  usePageMeta(
    "La maison",
    "Une maison entière pour 10 personnes à Sainte-Eulalie-en-Royans, avec piscine, billard et terrain de pétanque, entre les montagnes du Vercors.",
  );
  return (
    <Gallery photos={photos}>
      <section className="bg-sky">
        <Photo photo={photos.aerial} className="h-[740px] max-h-[62vw] min-h-[260px]" position="object-top" eager />
        <div className={cn(container, "grid items-end gap-8 pt-14 pb-16 desk:grid-cols-[7fr_5fr] desk:gap-14")}>
          <div className="flex flex-col gap-5">
            <h1 className="font-display text-[52px] text-burgundy uppercase leading-[1.12] desk:text-7xl">La maison</h1>
            <p className="max-w-[600px] text-[21px] leading-normal">
              À Sainte-Eulalie-en-Royans, dans un petit village très calme entre les montagnes. Toute la maison est à vous, jusqu’à 10
              personnes.
            </p>
          </div>
          <div className="flex flex-col items-start gap-[18px]">
            <p className="font-bold text-xl">{fromPrice(pricing, "maison")}</p>
            <DatesButton to={bookingUrl} />
          </div>
        </div>
      </section>

      <Section>
        <h2 className={heading}>Tout est là</h2>
        <div className="grid gap-7 desk:grid-cols-[8fr_5fr]">
          <Photo photo={photos.livingRoom} className="h-[560px] max-h-[70vw]" />
          <div className="flex flex-col gap-7">
            <Photo photo={photos.bedroom} className="h-[266px]" />
            <Photo photo={photos.bathroom} className="h-[266px]" />
          </div>
        </div>
      </Section>

      <section className="bg-sky">
        <div className={cn(container, "grid gap-12 py-14 desk:grid-cols-2 desk:py-24")}>
          <div className="flex flex-col gap-7">
            <h2 className={heading}>Dedans</h2>
            <Planks
              items={[
                ["4 chambres climatisées", 86],
                ["2 salles de bains, 2 WC", 70],
                ["Une grande pièce de vie, cuisine ouverte équipée", 100],
                ["Télévision", 62],
                ["Un billard", 78],
              ]}
            />
          </div>
          <div className="flex flex-col gap-7">
            <h2 className={heading}>Dehors</h2>
            <Planks
              items={[
                ["Une piscine", 68],
                ["Une terrasse couverte pour les repas", 92],
                ["Un terrain de pétanque", 80],
                ["La vue sur les montagnes et les noyers", 100],
              ]}
            />
          </div>
        </div>
      </section>

      <Section>
        <h2 className={heading}>Les tarifs</h2>
        <CompareTable
          label="Tarifs de la maison"
          columns={pricing.seasons.map(({ name }) => name)}
          rows={formulas.map(({ id, name }) => [
            name,
            ...pricing.seasons.map((season) => {
              const price = seasonPrices(pricing, "maison", season.id)[id];
              return price === null ? "Sur demande" : sayEuros(price);
            }),
          ])}
        />
      </Section>

      <BookingStrip
        title="En famille ou entre amis"
        text="La maison se loue en entier, pour 10 personnes au plus."
        bookingUrl={bookingUrl}
      />
      <AlsoHere except={paths.house} />
    </Gallery>
  );
};
