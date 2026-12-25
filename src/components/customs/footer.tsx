import { paths } from "@shared/routes";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import logo from "@/assets/logo-blanc.svg";
import { buttonStyle, container } from "@/components/site/blocks";
import { phoneHref, useSite } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Who made the site: credited in the footer and on the legal notice. */
export const AUTHOR = { name: "Téo Villet", url: "https://teovillet.fr" } as const;

export const Footer = () => {
  const { t } = useTranslation();
  const { phone, email } = useSite().info;

  return (
    <footer id="contact" className="bg-ink text-white">
      <div className={cn(container, "grid gap-14 py-14 desk:grid-cols-[6fr_5fr] desk:pt-20")}>
        <div className="flex flex-col items-start gap-5">
          <h2 className="font-display text-[32px] uppercase leading-[1.15] desk:text-5xl">Une question ? Appelez-nous</h2>
          <a href={phoneHref(phone)} className={cn(buttonStyle, "min-h-[60px] text-2xl")}>
            {phone}
          </a>
          <a
            href={`mailto:${email}`}
            className="py-2 font-bold underline underline-offset-[5px] transition-[text-underline-offset,color] hover:text-sky hover:underline-offset-8"
          >
            {email}
          </a>
        </div>
        <div className="grid content-start gap-7 text-[17px] desk:grid-cols-2">
          <p>
            <strong className="text-sky">Chalets et chambres</strong>
            <br />
            85 les Hauvets
            <br />
            26190 La Motte-Fanjas
          </p>
          <p>
            <strong className="text-sky">Maison</strong>
            <br />8 allée les Portes du Vercors
            <br />
            26190 Sainte-Eulalie-en-Royans
          </p>
        </div>
      </div>
      <div className={cn(container, "flex flex-wrap items-center justify-between gap-x-8 gap-y-5 pt-6 pb-10 text-base")}>
        <img src={logo} alt="Le Bonheur du Royans" width={300} height={37} className="h-[30px] w-[242px] desk:h-[37px] desk:w-[300px]" />
        <nav aria-label={t("footer.legal")} className="flex flex-wrap gap-x-6 gap-y-2">
          <Link to={paths.legalNotice} className="hover:underline">
            {t("legal.notice.title")}
          </Link>
          <Link to={paths.privacy} className="hover:underline">
            {t("legal.privacy.title")}
          </Link>
        </nav>
        <p>
          {t("footer.madeBy")}{" "}
          <a href={AUTHOR.url} className="underline hover:text-sky">
            {AUTHOR.name}
          </a>
        </p>
      </div>
    </footer>
  );
};
