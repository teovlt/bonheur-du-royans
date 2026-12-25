import { paths } from "@shared/routes";
import bedroom from "@/assets/maison-chambre.jpg";
import bathroom from "@/assets/maison-salle-de-bain.jpg";
import livingRoom from "@/assets/maison-sejour.jpg";
import aerial from "@/assets/maison-vue-du-ciel.jpg";
import { AlsoHere } from "@/components/site/also-here";
import { BookingStrip, CompareTable, container, DatesButton, heading, Planks, Section } from "@/components/site/blocks";
import { euros, fromPrice, prices } from "@/content/stay";
import { usePageMeta } from "@/lib/page-meta";
import { cn } from "@/lib/utils";

const bookingUrl = `${paths.booking}?hebergement=maison`;
const { low, high } = prices.house;

export const House = () => {
  usePageMeta(
    "La maison",
    "Une maison entière pour 10 personnes à Sainte-Eulalie-en-Royans, avec piscine, billard et terrain de pétanque, entre les montagnes du Vercors.",
  );
  return (
    <>
      <section className="bg-sky">
        <img
          src={aerial}
          alt="La maison vue du ciel, entourée de noyers, le Vercors au fond"
          className="h-[740px] max-h-[62vw] min-h-[260px] w-full object-cover object-top"
        />
        <div className={cn(container, "grid items-end gap-8 pt-14 pb-16 desk:grid-cols-[7fr_5fr] desk:gap-14")}>
          <div className="flex flex-col gap-5">
            <h1 className="font-display text-[52px] text-burgundy uppercase leading-[1.12] desk:text-7xl">La maison</h1>
            <p className="max-w-[600px] text-[21px] leading-normal">
              À Sainte-Eulalie-en-Royans, dans un petit village très calme entre les montagnes. Toute la maison est à vous, jusqu’à 10
              personnes.
            </p>
          </div>
          <div className="flex flex-col items-start gap-[18px]">
            <p className="font-bold text-xl">{fromPrice(low.night, high.night)}</p>
            <DatesButton to={bookingUrl} />
          </div>
        </div>
      </section>

      <Section>
        <h2 className={heading}>Tout est là</h2>
        <div className="grid gap-7 desk:grid-cols-[8fr_5fr]">
          <img
            src={livingRoom}
            alt="Séjour et cuisine ouverte : îlot rouge, mur bleu, canapé et table à manger"
            loading="lazy"
            className="h-[560px] max-h-[70vw] w-full object-cover"
          />
          <div className="flex flex-col gap-7">
            <img
              src={bedroom}
              alt="Chambre de la maison, coussins orange et fleurs rouges au mur"
              loading="lazy"
              className="h-[266px] w-full object-cover"
            />
            <img
              src={bathroom}
              alt="Salle de bain avec deux vasques et baignoire"
              loading="lazy"
              className="h-[266px] w-full object-cover"
            />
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
          columns={["Basse saison", "Haute saison"]}
          rows={[
            ["La nuit", euros(low.night), euros(high.night)],
            ["Le week-end", euros(low.weekend), euros(high.weekend)],
            ["La semaine", euros(low.week), euros(high.week)],
          ]}
        />
      </Section>

      <BookingStrip
        title="En famille ou entre amis"
        text="La maison se loue en entier, pour 10 personnes au plus."
        bookingUrl={bookingUrl}
      />
      <AlsoHere except={paths.house} />
    </>
  );
};
