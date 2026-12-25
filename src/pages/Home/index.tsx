import { paths } from "@shared/routes";
import { Link } from "react-router";
import roomPhoto from "@/assets/chambre-2.jpg";
import facade from "@/assets/facade-chalet.jpg";
import chaletPhoto from "@/assets/grand-chalet.jpg";
import livingRoom from "@/assets/maison-sejour.jpg";
import housePhoto from "@/assets/maison-vue-du-ciel.jpg";
import billiards from "@/assets/picto-billard.svg";
import petanque from "@/assets/picto-petanque.svg";
import breakfast from "@/assets/picto-petit-dejeuner.svg";
import pool from "@/assets/picto-piscine.svg";
import terrace from "@/assets/picto-terrasse.svg";
import poolPhoto from "@/assets/piscine.jpg";
import woods from "@/assets/sous-bois.jpg";
import { container, heading, Section, textLink, whiteCard } from "@/components/site/blocks";
import { Gallery, Photo, type PhotoFile } from "@/components/site/gallery";
import { usePageMeta } from "@/lib/page-meta";
import { fromPrice } from "@/lib/prices";
import { useSite } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Faq } from "./faq";
import { SearchBar } from "./search-bar";

const Hero = () => (
  <section className="bg-sky">
    <div className={cn(container, "grid items-end gap-6 pt-6 desk:grid-cols-2 desk:gap-8")}>
      <div className="hero-text flex flex-col items-start gap-6 pb-[72px]">
        <h1 className="font-display text-[52px] text-burgundy uppercase leading-none desk:text-[92px]">Dormez dans le A</h1>
        <p className="max-w-[520px] text-[21px] leading-normal">
          Trois chalets en bois, une maison avec piscine et des chambres d’hôte, entre les noyers et les montagnes du Vercors.
        </p>
        <Link
          to={paths.chalets}
          className="py-2 font-bold text-burgundy underline underline-offset-[5px] transition-[text-underline-offset] hover:underline-offset-8"
        >
          Voir les chalets
        </Link>
      </div>
      <Link to={paths.chalets} className="group relative block aspect-[620/520] w-full">
        <span className="absolute top-[10%] left-[4.2%] h-[90%] w-[91.6%] overflow-hidden [clip-path:polygon(50%_0,100%_100%,0_100%)]">
          <img
            src={facade}
            alt="Façade en bois d’un chalet en A, sous un ciel bleu"
            className="under-roof zoom size-full object-cover object-top group-hover:scale-105"
          />
        </span>
        <svg viewBox="0 0 620 520" aria-hidden="true" className="absolute inset-0 size-full">
          <path
            className="roof"
            pathLength={1}
            d="M13 520 L310 27.3 L607 520"
            fill="none"
            stroke="#6B1526"
            strokeWidth="26"
            strokeLinejoin="miter"
          />
        </svg>
      </Link>
    </div>
  </section>
);

interface StayCardProps {
  title: string;
  text: string;
  price: string;
  to: string;
  link: string;
}

const StayText = ({ title, text, price, to, link, large = false }: StayCardProps & { large?: boolean }) => (
  <div className="flex flex-col items-start justify-center gap-2.5 px-7 py-[26px]">
    <h3 className={cn("font-bold text-burgundy leading-[1.2]", large ? "text-3xl" : "text-[26px]")}>{title}</h3>
    <p>{text}</p>
    <p className="font-bold">{price}</p>
    {/* Its ::after covers the card: a click anywhere on it follows the link */}
    <Link to={to} className={cn(textLink, "after:absolute after:inset-0")}>
      {link}{" "}
      <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1.5">
        →
      </span>
    </Link>
  </div>
);

const Stays = () => {
  const { pricing } = useSite();
  return (
    <Section>
      <h2 className={heading}>Trois façons de dormir</h2>
      <div className="grid gap-7 desk:grid-cols-[6fr_7fr]">
        <article className={cn(whiteCard, "lift reveal group relative flex flex-col")}>
          <div className="overflow-hidden h-[300px] w-full grow desk:h-[420px]">
            <img
              src={chaletPhoto}
              alt="Grand chalet en A avec sa terrasse en bois et sa table rouge"
              loading="lazy"
              className="zoom size-full object-cover object-[50%_62%] group-hover:scale-105"
            />
          </div>
          <StayText
            large
            title="Les chalets en A"
            text="Deux grands pour 5, un petit pour 2. Tout en bois, chauffés et climatisés, ouverts toute l’année."
            price={fromPrice(pricing, "grand", "petit")}
            to={paths.chalets}
            link="Découvrir les chalets"
          />
        </article>
        <div className="flex flex-col gap-7">
          <article className={cn(whiteCard, "lift reveal group relative grid flex-1 desk:grid-cols-2")}>
            <div className="overflow-hidden h-[220px] w-full desk:h-full">
              <img
                src={housePhoto}
                alt="La maison vue du ciel, au milieu des noyers, avec la piscine"
                loading="lazy"
                className="zoom size-full object-cover object-[34%_100%] group-hover:scale-105"
              />
            </div>
            <StayText
              title="La maison"
              text="4 chambres climatisées pour 10 personnes, avec piscine, billard et terrain de pétanque."
              price={fromPrice(pricing, "maison")}
              to={paths.house}
              link="Découvrir la maison"
            />
          </article>
          <article className={cn(whiteCard, "lift reveal group relative grid flex-1 desk:grid-cols-2")}>
            <div className="overflow-hidden h-[220px] w-full desk:h-full">
              <img
                src={roomPhoto}
                alt="Chambre d’hôte, grand lit au couvre-lit fleuri et fauteuil ancien"
                loading="lazy"
                className="zoom size-full object-cover object-[55%_50%] group-hover:scale-105"
              />
            </div>
            <StayText
              title="Les chambres d’hôte"
              text="Pour 2, 3 ou 6, avec salle de bain privée et petit-déjeuner. Ou toute la maison, pour 15."
              price={fromPrice(pricing, "chambre-2", "chambre-3", "chambre-6")}
              to={paths.rooms}
              link="Découvrir les chambres"
            />
          </article>
        </div>
      </div>
    </Section>
  );
};

const amenities = [
  [pool, "Piscine"],
  [billiards, "Billard"],
  [petanque, "Pétanque"],
  [breakfast, "Petit-déjeuner"],
  [terrace, "Terrasse"],
] as const;

const Amenities = () => (
  <section aria-label="Sur place" className="bg-burgundy">
    <ul
      className={cn(
        container,
        "flex flex-wrap justify-center gap-y-7 py-[52px] text-center font-bold text-white leading-[1.3] desk:justify-between desk:px-20",
      )}
    >
      {amenities.map(([icon, name]) => (
        <li key={name} className="icon-hop flex w-1/3 flex-col items-center gap-3.5 desk:w-auto">
          <img src={icon} alt="" width={84} height={84} className="size-[84px]" />
          {name}
        </li>
      ))}
    </ul>
  </section>
);

const Family = () => (
  <section className="bg-white">
    <div className={cn(container, "grid items-center gap-10 py-14 desk:grid-cols-[5fr_6fr] desk:gap-16 desk:py-24")}>
      {/* To replace with the family's photo once they send it */}
      <div className="flex aspect-[4/3] w-full items-center justify-center bg-sky font-bold text-burgundy">Photo de la famille</div>
      <div className="flex flex-col items-start gap-[22px]">
        <h2 className={heading}>Vous serez bien reçus</h2>
        <p className="text-[21px] leading-[1.55]">
          Nous sommes Jérôme, Rockia, Bryan et Andy, une petite famille avec un grand cœur. Chez nous, on reçoit simplement, dans la bonne
          humeur, et on aime prendre le temps avec nos hôtes.
        </p>
        <Link to="#contact" className={textLink}>
          Nous appeler ou nous écrire
        </Link>
      </div>
    </div>
  </section>
);

/** Opens the place in Google Maps, on the visitor's click only. */
const mapUrl = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

const addressPhotos = {
  pool: { src: poolPhoto, alt: "Piscine hors sol et sa terrasse en bois devant la maison au toit bordeaux" },
  livingRoom: { src: livingRoom, alt: "Séjour de la maison, cuisine ouverte rouge et mur bleu" },
};

interface AddressProps {
  photo: PhotoFile;
  name: string;
  street: string;
  planks: [string, string][];
}

const Address = ({ photo, name, street, planks }: AddressProps) => (
  <div className="reveal flex flex-col">
    <Photo photo={photo} className="aspect-[3/2]" />
    <div className={cn(whiteCard, "px-6 py-5")}>
      <h3 className="font-bold text-[26px] text-burgundy leading-tight">{name}</h3>
      <p className="mt-1">{street}</p>
      <a href={mapUrl(`${street} ${name}`)} target="_blank" rel="noreferrer" className={cn(textLink, "inline-block")}>
        Voir sur la carte
      </a>
    </div>
    {planks.map(([text, width]) => (
      <p key={text} style={{ width }} className="plank border-burgundy-edge border-b-4 bg-burgundy px-6 py-[11px] font-bold text-white">
        {text}
      </p>
    ))}
  </div>
);

const Addresses = () => (
  <Gallery photos={addressPhotos}>
    <Section>
      <h2 className={heading}>Deux adresses</h2>
      <div className="grid gap-7 desk:grid-cols-2">
        <Address
          photo={addressPhotos.pool}
          name="La Motte-Fanjas"
          street="85 les Hauvets, 26190"
          planks={[
            ["Les 3 chalets et les 4 chambres d’hôte", "86%"],
            ["Piscine face à la forêt", "73%"],
            ["Boire et manger sur place", "80%"],
          ]}
        />
        <Address
          photo={addressPhotos.livingRoom}
          name="Sainte-Eulalie-en-Royans"
          street="8 allée les Portes du Vercors, 26190"
          planks={[
            ["La maison, rien que pour vous", "78%"],
            ["Piscine, billard et pétanque", "88%"],
            ["Vue sur la montagne", "70%"],
          ]}
        />
      </div>
    </Section>
  </Gallery>
);

const sights = [
  ["Pont-en-Royans", ", ses maisons suspendues sur la Bourne", "94%"],
  ["La grotte de Choranche", " et ses stalactites", "82%"],
  ["Combe Laval", ", la route taillée dans la falaise", "90%"],
  ["Saint-Nazaire-en-Royans", ", son aqueduc au-dessus de l’eau", "100%"],
] as const;

const Around = () => (
  <section id="royans" className="bg-sky">
    <div className="mx-auto grid max-w-[1440px] desk:grid-cols-[5fr_7fr]">
      <img
        src={woods}
        alt="Sous les arbres, un chalet en bois et les collines au fond"
        loading="lazy"
        className="h-[300px] w-full object-cover object-[60%_40%] desk:h-full desk:max-h-[720px]"
      />
      <div className="flex flex-col justify-center gap-7 px-5 py-14 desk:px-20 desk:py-[88px]">
        <h2 className={heading}>Autour, le Royans</h2>
        <p className="max-w-[580px] text-xl leading-[1.55]">
          Un petit pays de noyers au pied du Vercors. Le matin, ce sont les oiseaux qui réveillent. Après, il y a de quoi faire.
        </p>
        <ul className="flex flex-col">
          {sights.map(([name, rest, width]) => (
            <li key={name} style={{ width }}>
              <a href={mapUrl(name)} target="_blank" rel="noreferrer" className={cn(whiteCard, "plank block px-[22px] py-[13px]")}>
                <strong className="text-burgundy">{name}</strong>
                {rest}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

export const Home = () => {
  usePageMeta();
  return (
    <>
      <Hero />
      <SearchBar />
      <Stays />
      <Amenities />
      <Family />
      <Addresses />
      <Around />
      <Faq />
    </>
  );
};
