import { paths } from "@shared/routes";
import roomForTwo from "@/assets/chambre-2.jpg";
import roomForThree from "@/assets/chambre-3.jpg";
import roomForSix from "@/assets/chambre-6.jpg";
import commonRoom from "@/assets/piece-commune.jpg";
import guesthouse from "@/assets/piscine.jpg";
import { AlsoHere } from "@/components/site/also-here";
import { BookingStrip, container, heading, PageHero, Planks, Section, whiteCard } from "@/components/site/blocks";
import { euros, fromPrice, phone, prices } from "@/content/stay";
import { usePageMeta } from "@/lib/page-meta";
import { cn } from "@/lib/utils";

const bookingUrl = `${paths.booking}?hebergement=chambre`;
const { two, three, six, wholeGuesthouse } = prices.rooms;

const rooms = [
  {
    name: "Pour 2",
    text: "Une chambre, un grand lit.",
    price: two,
    photo: roomForTwo,
    alt: "Lit double au couvre-lit fleuri",
    position: "object-[70%_50%]",
  },
  {
    name: "Pour 3",
    text: "Deux chambres, pour un couple et un enfant ou trois amis.",
    price: three,
    photo: roomForThree,
    alt: "Lit double bleu et blanc, banquette rose",
    position: "object-center",
  },
  {
    name: "Pour 6",
    text: "La chambre familiale, avec son palmier au mur.",
    price: six,
    photo: roomForSix,
    alt: "Coin douche de la chambre familiale, palmier dessiné au mur",
    position: "object-[50%_25%]",
  },
];

export const Rooms = () => {
  usePageMeta(
    "Les chambres d’hôte",
    "Quatre chambres d’hôte à La Motte-Fanjas, pour 2, 3 ou 6 personnes, petit-déjeuner compris. Ou toute la maison d’hôtes, pour 15.",
  );
  return (
    <>
      <PageHero
        title="Les chambres d’hôte"
        text="Quatre chambres à La Motte-Fanjas, dans un village où ce sont les oiseaux qui vous réveillent. Le petit-déjeuner est compris."
        price={fromPrice(two, three, six)}
        bookingUrl={bookingUrl}
        photo={
          <img
            src={guesthouse}
            alt="La maison d’hôtes au toit bordeaux, derrière la piscine et sa terrasse en bois"
            className="h-[500px] w-full object-cover object-[50%_40%]"
          />
        }
      />

      <Section>
        <h2 className={heading}>Quatre chambres</h2>
        <div className="grid gap-7 desk:grid-cols-3">
          {rooms.map(({ name, text, price, photo, alt, position }) => (
            <article key={name} className={whiteCard}>
              <img src={photo} alt={alt} loading="lazy" className={cn("h-[290px] w-full object-cover", position)} />
              <div className="flex flex-col gap-2 px-[26px] pt-[22px] pb-[26px]">
                <h3 className="font-bold text-[26px] text-burgundy leading-tight">{name}</h3>
                <p>{text}</p>
                <p className="font-bold">{euros(price, " la nuit")}, petit-déjeuner compris</p>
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
          <img
            src={commonRoom}
            alt="Pièce commune : billard bleu, canapés en cuir et bar en bois"
            loading="lazy"
            className="h-[620px] max-h-[110vw] w-full object-cover object-[50%_40%]"
          />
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
            <p className="font-bold text-xl">Maison entière : {euros(wholeGuesthouse, " la nuit").toLowerCase()}</p>
          </div>
        </div>
      </section>

      <BookingStrip
        title="Une chambre pour ce soir ?"
        text={`Appelez-nous, c’est souvent le plus rapide : ${phone.label}`}
        bookingUrl={bookingUrl}
      />
      <AlsoHere except={paths.rooms} />
    </>
  );
};
