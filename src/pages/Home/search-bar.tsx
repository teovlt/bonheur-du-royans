import { places, today } from "@shared/booking";
import { paths } from "@shared/routes";
import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { buttonStyle, container } from "@/components/site/blocks";
import { cn } from "@/lib/utils";

const label = "flex flex-col gap-1.5 font-bold text-[15px] text-white leading-[1.3]";
const input =
  "min-h-[52px] w-full rounded-[2px] border-2 border-[#6f8796] bg-white px-3 font-medium text-[17px] text-ink outline-offset-3 focus-visible:outline-white";

/** Takes the visitor's choices to the booking page, in its URL. On a phone: the accommodation only. */
export const SearchBar = () => {
  const navigate = useNavigate();
  const [from, setFrom] = useState("");

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const filled = [...new FormData(event.currentTarget)].filter(([, value]) => value) as [string, string][];
    navigate(`${paths.booking}?${new URLSearchParams(filled)}`);
  };

  return (
    <section aria-label="Rechercher des dates" className="border-burgundy-edge border-b-4 bg-burgundy">
      <form onSubmit={onSubmit} className={cn(container, "flex flex-col gap-4 py-[26px] desk:flex-row desk:items-end")}>
        <label className={cn(label, "desk:flex-[2]")}>
          Hébergement
          <select name="hebergement" className={input}>
            <option value="">Tous</option>
            {places.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className={cn(label, "hidden desk:flex desk:flex-1")}>
          Arrivée
          <input
            type="date"
            name="arrivee"
            min={today()}
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            className={input}
          />
        </label>
        <label className={cn(label, "hidden desk:flex desk:flex-1")}>
          Départ
          <input type="date" name="depart" min={from || today()} className={input} />
        </label>
        <label className={cn(label, "hidden desk:flex desk:flex-1")}>
          Voyageurs
          <input type="number" name="voyageurs" min={1} max={15} defaultValue={2} className={input} />
        </label>
        <button type="submit" className={cn(buttonStyle, "cursor-pointer desk:flex-[1.2]")}>
          Voir les dates
        </button>
      </form>
    </section>
  );
};
