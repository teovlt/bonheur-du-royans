import { paths } from "@shared/routes";
import { Link } from "react-router";
import roomForTwo from "@/assets/chambre-2.jpg";
import roomForThree from "@/assets/chambre-3.jpg";
import roomForSix from "@/assets/chambre-6.jpg";
import commonRoom from "@/assets/piece-commune.jpg";
import guesthouse from "@/assets/piscine.jpg";
import { AlsoHere } from "@/components/site/also-here";
import { BookingStrip, container, heading, PageHero, Planks, Section, textLink, whiteCard } from "@/components/site/blocks";
import { Gallery, Photo } from "@/components/site/gallery";
import { usePageMeta } from "@/lib/page-meta";
import { fromPrice } from "@/lib/prices";
import { useSite } from "@/lib/site";
import { cn } from "@/lib/utils";

const photos = {
  roomForTwo: { src: roomForTwo, alt: "Lit double au couvre-lit fleuri" },
  roomForThree: { src: roomForThree, alt: "Lit double bleu et blanc, banquette rose" },
  roomForSix: { src: roomForSix, alt: "Coin douche de la chambre familiale, palmier dessiné au mur" },
  guesthouse: { src: guesthouse, alt: "La maison d’hôtes au toit bordeaux, derrière la piscine et sa terrasse en bois" },
  commonRoom: { src: commonRoom, alt: "Pièce commune : billard bleu, canapés en cuir et bar en bois" },
};

const bookingUrl = `${paths.booking}?hebergement=chambre`;

const rooms = [
  {
    name: "Pour 2",
    guests: 2,
    text: "Une chambre, un grand lit.",
    offer: "chambre-2" as const,
    photo: photos.roomForTwo,
    position: "object-[70%_50%]",
  },
  {
    name: "Pour 3",
    guests: 3,
    text: "Deux chambres, pour un couple et un enfant ou trois amis.",
    offer: "chambre-3" as const,
    photo: photos.roomForThree,
    position: "object-center",
  },
  {
    name: "Pour 6",
    guests: 6,
    text: "La chambre familiale, avec son palmier au mur.",
    offer: "chambre-6" as const,
    photo: photos.roomForSix,
    position: "object-[50%_25%]",
  },
];

export const Rooms = () => {
  const { pricing, info } = useSite();
  usePageMeta(
    "Les chambres d’hôte",
    "Quatre chambres d’hôte à La Motte-Fanjas, pour 2, 3 ou 6 personnes, petit-déjeuner compris. Ou toute la maison d’hôtes, pour 15.",
  );
  return (
    <Gallery photos={photos}>
      <PageHero
        title="Les chambres d’hôte"
        text="Quatre chambres à La Motte-Fanjas, dans un village où ce sont les oiseaux qui vous réveillent. Le petit-déjeuner est compris."
        price={fromPrice(pricing, "chambre-2", "chambre-3", "chambre-6")}
        bookingUrl={bookingUrl}
        photo={<Photo photo={photos.guesthouse} className="h-[500px]" position="object-[50%_40%]" eager />}
      />

      <Section>
        <h2 className={heading}>Quatre chambres</h2>
        <div className="grid gap-7 desk:grid-cols-3">
          {rooms.map(({ name, guests, text, offer, photo, position }) => (
            <article key={name} className={cn(whiteCard, "reveal flex flex-col")}>
              <Photo photo={photo} className="h-[290px]" position={position} />
              <div className="flex flex-col gap-2 px-[26px] pt-[22px] pb-[26px]">
                <h3 className="font-bold text-[26px] text-burgundy leading-tight">{name}</h3>
                <p>{text}</p>
                <p className="font-bold">{fromPrice(pricing, offer)}, petit-déjeuner compris</p>
                <Link to={`${bookingUrl}&voyageurs=${guests}`} className={textLink}>
                  Voir les dates pour {guests}
                </Link>
              </div>
            </article>
          ))}
        </div>
        <p className="text-xl">
          <strong className="text-burgundy">Dans chaque chambre :</strong> salle de bain privée, climatisation et télévision.
        </p>
      </Section>

      <section className="bg-white">
        <div className={cn(container, "grid items-center gap-10 py-14 desk:grid-cols-[5fr_6fr] desk:gap-16 desk:py-24")}>
          <Photo photo={photos.commonRoom} className="h-[620px] max-h-[110vw]" position="object-[50%_40%]" />
          <div className="flex flex-col gap-7">
            <h2 className={heading}>Ou toute la maison</h2>
            <p className="text-xl leading-[1.55]">
              Pour une fête de famille ou un week-end entre amis, la maison d’hôtes se loue en entier.
            </p>
            <Planks
              dark
              items={[
                ["4 chambres, 15 personnes", 76],
                ["Une grande pièce commune avec billard et bar", 100],
                ["La piscine, face à la forêt", 88],
                ["Chèques vacances acceptés", 82],
              ]}
            />
            <p className="font-bold text-xl">Maison entière : {fromPrice(pricing, "entiere").toLowerCase()}</p>
          </div>
        </div>
      </section>

      <BookingStrip
        title="Une chambre pour ce soir ?"
        text={`Appelez-nous, c’est souvent le plus rapide : ${info.phone}`}
        bookingUrl={bookingUrl}
      />
      <AlsoHere except={paths.rooms} />
    </Gallery>
  );
};
