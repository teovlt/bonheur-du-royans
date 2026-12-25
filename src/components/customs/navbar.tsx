import { paths } from "@shared/routes";
import { useState } from "react";
import { Link, NavLink } from "react-router";
import logo from "@/assets/logo.svg";
import { container } from "@/components/site/blocks";
import { cn } from "@/lib/utils";

/** `width` is the length of the plank in the mobile menu, in percent. */
const pages = [
  { to: paths.chalets, label: "Les chalets", width: 88 },
  { to: paths.house, label: "La maison", width: 76 },
  { to: paths.rooms, label: "Les chambres", width: 93 },
  { to: paths.prices, label: "Tarifs", width: 72 },
];
const anchors = [
  { to: `${paths.home}#royans`, label: "Le Royans", width: 81 },
  // The footer of the page the visitor is on
  { to: "#contact", label: "Contact", width: 70 },
];

const desktopLink = "menu-link";
const plank = "plank border-b-4 px-5 py-3 text-white";

export const Navbar = () => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="menu-bar sticky top-0 z-40 bg-sky">
      <div className={cn(container, "flex items-center justify-between gap-6 py-3.5")}>
        <Link to={paths.home} onClick={close}>
          <img
            src={logo}
            alt="Le Bonheur du Royans, accueil"
            width={340}
            height={42}
            className="h-[30px] w-[242px] desk:h-[42px] desk:w-[340px]"
          />
        </Link>

        <nav
          aria-label="Menu principal"
          className="hidden items-center gap-5 whitespace-nowrap font-bold text-[17px] text-burgundy desk:flex min-[1100px]:gap-7"
        >
          {pages.map(({ to, label }) => (
            <NavLink key={to} to={to} className={desktopLink}>
              {label}
            </NavLink>
          ))}
          {anchors.map(({ to, label }) => (
            <Link key={to} to={to} className={desktopLink}>
              {label}
            </Link>
          ))}
          <Link
            to={paths.booking}
            className="flex min-h-[46px] items-center rounded-[2px] border-raspberry-edge border-b-4 bg-raspberry px-[22px] text-white transition-[background-color,translate] hover:translate-y-0.5 hover:border-b-2 hover:bg-[#d91d4a] active:translate-y-1 active:border-b-0"
          >
            Réserver
          </Link>
        </nav>

        <button
          type="button"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex size-[46px] cursor-pointer items-center justify-center desk:hidden"
        >
          <svg width="30" height="24" viewBox="0 0 30 24" aria-hidden="true">
            <path d="M0 3 L30 3 M0 12 L23 12 M0 21 L27 21" stroke="#6B1526" strokeWidth="5" />
          </svg>
        </button>
      </div>

      {open && (
        <nav aria-label="Menu mobile" className="flex flex-col items-start pb-4 font-bold text-[19px] desk:hidden">
          {[...pages, ...anchors].map(({ to, label, width }) => (
            <Link key={to} to={to} onClick={close} style={{ width: `${width}%` }} className={cn(plank, "border-burgundy-edge bg-burgundy")}>
              {label}
            </Link>
          ))}
          <Link to={paths.booking} onClick={close} className={cn(plank, "w-[82%] border-raspberry-edge bg-raspberry")}>
            Réserver
          </Link>
        </nav>
      )}
    </header>
  );
};
