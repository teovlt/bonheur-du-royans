import { paths } from "@shared/routes";
import kitchen from "@/assets/chalet-cuisine.jpg";
import inside from "@/assets/chalet-interieur.jpg";
import chalet from "@/assets/grand-chalet.jpg";
import pool from "@/assets/piscine.jpg";
import woods from "@/assets/sous-bois.jpg";
import { AlsoHere } from "@/components/site/also-here";
import { BookingStrip, CompareTable, container, heading, PageHero, Planks, Section } from "@/components/site/blocks";
import { Gallery, Photo } from "@/components/site/gallery";
import { usePageMeta } from "@/lib/page-meta";
import { fromPrice, sayLowest } from "@/lib/prices";
import { useSite } from "@/lib/site";
import { cn } from "@/lib/utils";

const photos = {
  chalet: { src: chalet, alt: "Grand chalet en A, sa terrasse en bois et sa table rouge" },
  inside: { src: inside, alt: "Intérieur du chalet : table ronde, coin cuisine, chambre au fond et paillasson Bienvenue" },
  kitchen: { src: kitchen, alt: "Coin cuisine du chalet en bois de récupération, télévision, cafetière et réfrigérateur" },
  woods: { src: woods, alt: "Sous-bois au bord des chalets" },
  pool: { src: pool, alt: "La piscine et sa terrasse en bois" },
};

const bookingUrl = `${paths.booking}?hebergement=grand`;

export const Chalets = () => {
  const { pricing } = useSite();
  usePageMeta(
    "Les chalets en A",
    "Trois chalets tout en bois face à la forêt, à La Motte-Fanjas : deux grands pour 5 personnes, un petit pour 2.",
  );
  return (
    <Gallery photos={photos}>
      <PageHero
        title="Les chalets en A"
        text="Trois chalets tout en bois dans un village très calme, face à la forêt. Deux grands pour 5 personnes, un petit pour 2."
        price={fromPrice(pricing, "grand", "petit")}
        bookingUrl={bookingUrl}
        photo={<Photo photo={photos.chalet} className="h-[520px]" position="object-[50%_30%]" eager />}
      />

      <Section>
        <h2 className={heading}>À l’intérieur</h2>
        <div className="grid gap-7 desk:grid-cols-[5fr_6fr]">
          <Photo photo={photos.inside} className="h-full max-h-[760px] min-h-[380px]" position="object-[50%_45%]" />
          <div className="flex flex-col gap-7">
            <Photo photo={photos.kitchen} className="h-[360px]" />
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
            <Photo photo={photos.woods} className="h-[440px]" position="object-[70%_50%]" />
            <Photo photo={photos.pool} className="h-[440px]" position="object-[45%_50%]" />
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
            ["La nuit", sayLowest(pricing, ["grand"], "night"), sayLowest(pricing, ["petit"], "night")],
            ["La semaine", sayLowest(pricing, ["grand"], "week"), sayLowest(pricing, ["petit"], "week")],
          ]}
        />
      </Section>

      <BookingStrip title="Quel chalet, quelles dates ?" text="On vous répond par téléphone ou par e-mail." bookingUrl={bookingUrl} />
      <AlsoHere except={paths.chalets} />
    </Gallery>
  );
};
