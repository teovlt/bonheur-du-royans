import { paths } from "@shared/routes";
import kitchen from "@/assets/chalet-cuisine.jpg";
import inside from "@/assets/chalet-interieur.jpg";
import chalet from "@/assets/grand-chalet.jpg";
import pool from "@/assets/piscine.jpg";
import woods from "@/assets/sous-bois.jpg";
import { AlsoHere } from "@/components/site/also-here";
import { BookingStrip, CompareTable, container, heading, PageHero, Planks, Section } from "@/components/site/blocks";
import { euros, fromPrice, prices } from "@/content/stay";
import { usePageMeta } from "@/lib/page-meta";
import { cn } from "@/lib/utils";

const bookingUrl = `${paths.booking}?hebergement=grand`;
const { grand, petit } = prices.chalets;

export const Chalets = () => {
  usePageMeta(
    "Les chalets en A",
    "Trois chalets tout en bois face à la forêt, à La Motte-Fanjas : deux grands pour 5 personnes, un petit pour 2.",
  );
  return (
    <>
      <PageHero
        title="Les chalets en A"
        text="Trois chalets tout en bois dans un village très calme, face à la forêt. Deux grands pour 5 personnes, un petit pour 2."
        price={fromPrice(grand.night, petit.night)}
        bookingUrl={bookingUrl}
        photo={
          <img
            src={chalet}
            alt="Grand chalet en A, sa terrasse en bois et sa table rouge"
            className="h-[520px] w-full object-cover object-[50%_30%]"
          />
        }
      />

      <Section>
        <h2 className={heading}>À l’intérieur</h2>
        <div className="grid gap-7 desk:grid-cols-[5fr_6fr]">
          <img
            src={inside}
            alt="Intérieur du chalet : table ronde, coin cuisine, chambre au fond et paillasson Bienvenue"
            loading="lazy"
            className="h-full max-h-[760px] min-h-[380px] w-full object-cover object-[50%_45%]"
          />
          <div className="flex flex-col gap-7">
            <img
              src={kitchen}
              alt="Coin cuisine du chalet en bois de récupération, télévision, cafetière et réfrigérateur"
              loading="lazy"
              className="h-[360px] w-full object-cover"
            />
            <Planks
              items={[
                ["Une mezzanine et une chambre en bas", 92],
                ["Une salle de bain privée", 74],
                ["Un coin cuisine avec réfrigérateur et micro-ondes", 100],
                ["Cafetière, bouilloire et grille-pain", 84],
                ["Télévision", 60],
                ["Chauffage et climatisation", 78],
              ]}
            />
          </div>
        </div>
      </Section>

      <section className="bg-white">
        <div className={cn(container, "grid items-center gap-12 py-14 desk:grid-cols-2 desk:py-24")}>
          <div className="flex flex-col gap-8">
            <h2 className={heading}>Dehors</h2>
            <Planks
              dark
              items={[
                ["Une terrasse en bois, avec table et chaises", 88],
                ["Une piscine partagée avec les chambres d’hôte", 100],
                ["La forêt juste en face", 66],
                ["De quoi boire et manger sur place", 80],
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <img
              src={woods}
              alt="Sous-bois au bord des chalets"
              loading="lazy"
              className="h-[440px] w-full object-cover object-[70%_50%]"
            />
            <img
              src={pool}
              alt="La piscine et sa terrasse en bois"
              loading="lazy"
              className="h-[440px] w-full object-cover object-[45%_50%]"
            />
          </div>
        </div>
      </section>

      <Section>
        <h2 className={heading}>Grand ou petit ?</h2>
        <CompareTable
          label="Comparer les chalets"
          columns={["Grand chalet", "Petit chalet"]}
          rows={[
            ["Personnes", "5", "2"],
            ["Combien", "2 chalets", "1 chalet"],
            ["Salle de bain", "Privée", "Privée"],
            ["Ouverture", "Toute l’année", "Toute l’année"],
            ["La nuit", euros(grand.night), euros(petit.night)],
            ["La semaine", euros(grand.week), euros(petit.week)],
          ]}
        />
      </Section>

      <BookingStrip title="Quel chalet, quelles dates ?" text="On vous répond par téléphone ou par e-mail." bookingUrl={bookingUrl} />
      <AlsoHere except={paths.chalets} />
    </>
  );
};
