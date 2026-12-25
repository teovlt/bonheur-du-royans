import { paths } from "@shared/routes";
import { Link } from "react-router";
import chaletIcon from "@/assets/icone-chalet.svg";
import roomIcon from "@/assets/icone-chambre.svg";
import houseIcon from "@/assets/icone-maison.svg";
import { cn } from "@/lib/utils";
import { heading, Section, whiteCard } from "./blocks";

const stays = [
  { to: paths.chalets, icon: chaletIcon, name: "Les chalets en A", text: "Pour 2 ou 5, à La Motte-Fanjas" },
  { to: paths.rooms, icon: roomIcon, name: "Les chambres d’hôte", text: "Pour 2, 3 ou 6, à La Motte-Fanjas" },
  { to: paths.house, icon: houseIcon, name: "La maison", text: "Pour 10, à Sainte-Eulalie-en-Royans" },
];

/** Links to the two other kinds of accommodation. */
export const AlsoHere = ({ except }: { except: string }) => (
  <Section>
    <h2 className={heading}>Aussi chez nous</h2>
    <div className="grid gap-7 desk:grid-cols-2">
      {stays
        .filter(({ to }) => to !== except)
        .map(({ to, icon, name, text }) => (
          <Link key={to} to={to} className={cn(whiteCard, "lift reveal flex items-center gap-[22px] px-7 py-6")}>
            <img src={icon} alt="" width={72} height={72} className="size-[72px] shrink-0" />
            <span>
              <strong className="block text-2xl text-burgundy leading-[1.3]">{name}</strong>
              {text}
            </span>
          </Link>
        ))}
    </div>
  </Section>
);
