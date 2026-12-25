import { paths } from "@shared/routes";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

/** The blocks every page of the site is made of. Colours and fonts: src/styles/index.css. */

export const container = "mx-auto w-full max-w-[1280px] px-5 desk:px-12";
export const heading = "font-display text-[32px] text-burgundy uppercase leading-[1.15] desk:text-5xl";
export const whiteCard = "border-sky-edge border-b-4 bg-white";
export const textLink =
  "py-2 font-bold text-raspberry underline underline-offset-[5px] transition-[text-underline-offset,color] hover:text-burgundy hover:underline-offset-8";
/** Pressing the button in: its edge gets thinner and it moves down by as much. */
export const buttonStyle =
  "inline-flex min-h-[54px] items-center justify-center whitespace-nowrap rounded-[2px] border-raspberry-edge border-b-4 bg-raspberry px-7 font-bold text-[17px] text-white transition-[background-color,translate] hover:translate-y-0.5 hover:border-b-2 hover:bg-[#d91d4a] active:translate-y-1 active:border-b-0";

export const Section = ({ children, className }: { children: ReactNode; className?: string }) => (
  <section className={className}>
    <div className={cn(container, "flex flex-col gap-10 py-14 desk:py-24")}>{children}</div>
  </section>
);

export const DatesButton = ({ to = paths.booking }: { to?: string }) => (
  <Link to={to} className={buttonStyle}>
    Voir les dates
  </Link>
);

/** A list drawn as planks of uneven lengths, like the chalets' cladding. `width` is a percentage. */
export const Planks = ({ items, dark = false }: { items: readonly (readonly [text: string, width: number])[]; dark?: boolean }) => (
  <ul className="flex flex-col">
    {items.map(([text, width]) => (
      <li
        key={text}
        style={{ width: `${width}%` }}
        className={cn(
          "plank border-b-4 px-[22px] py-[13px] font-medium leading-[1.45]",
          dark ? "border-burgundy-edge bg-burgundy text-white" : "border-sky-edge bg-white",
        )}
      >
        {text}
      </li>
    ))}
  </ul>
);

/** The top of an accommodation page: title and price on the left, photo on the right. */
export const PageHero = ({
  title,
  text,
  price,
  bookingUrl,
  photo,
}: {
  title: string;
  text: string;
  price: string;
  bookingUrl: string;
  photo: ReactNode;
}) => (
  <section className="bg-sky">
    <div className={cn(container, "grid items-end gap-6 pt-10 desk:grid-cols-2 desk:gap-14")}>
      <div className="hero-text flex flex-col items-start gap-6 desk:pb-16">
        <h1 className="font-display text-[52px] text-burgundy uppercase leading-[1.12] desk:text-7xl">{title}</h1>
        <p className="max-w-[540px] text-[21px] leading-normal">{text}</p>
        <p className="font-bold text-xl">{price}</p>
        <DatesButton to={bookingUrl} />
      </div>
      {photo}
    </div>
  </section>
);

/** The burgundy strip that leads to the booking page. */
export const BookingStrip = ({ title, text, bookingUrl }: { title: string; text: string; bookingUrl: string }) => (
  <section className="bg-burgundy text-white">
    <div className={cn(container, "flex flex-col items-stretch justify-between gap-7 py-14 desk:flex-row desk:items-center desk:py-16")}>
      <div className="flex flex-col gap-2.5">
        <h2 className="font-display text-[32px] uppercase leading-[1.15] desk:text-[40px]">{title}</h2>
        <p className="text-[19px]">{text}</p>
      </div>
      <DatesButton to={bookingUrl} />
    </div>
  </section>
);

/** Rows with a name and one value per column. Scrolls sideways when there are more columns than fit. */
export const CompareTable = ({
  label,
  columns,
  rows,
}: {
  label: string;
  columns: readonly string[];
  rows: readonly (readonly string[])[];
}) => (
  <div className="overflow-x-auto">
    <table aria-label={label} className="w-full border-separate border-spacing-0 text-left text-base leading-[1.4] desk:text-lg">
      <thead>
        <tr className="*:border-burgundy-edge *:border-b-4 *:bg-burgundy *:px-2.5 *:py-[13px] *:text-white desk:*:px-[22px] desk:*:py-4">
          <td className="w-[34%]" />
          {columns.map((column) => (
            <th key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, ...values]) => (
          <tr
            key={name}
            className="*:transition-colors hover:*:bg-mist *:border-[#c9ddea] *:border-b-2 *:bg-white *:px-2.5 *:py-[13px] desk:*:px-[22px] desk:*:py-[15px]"
          >
            <th scope="row" className="text-burgundy">
              {name}
            </th>
            {columns.map((column, i) => (
              <td key={column}>{values[i]}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
