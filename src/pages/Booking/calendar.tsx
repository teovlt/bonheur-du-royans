import { isNightTaken, isStayTaken, type PlaceId, sayDay, type TakenPeriod, today } from "@shared/booking";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Months are counted from year 0, so the next one is always + 1. */
const monthOf = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
const MONTHS_AHEAD = 18;

const monthFormat = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

const monthDays = (month: number) => {
  const year = Math.floor(month / 12);
  const first = new Date(Date.UTC(year, month % 12, 1));
  const count = new Date(Date.UTC(year, (month % 12) + 1, 0)).getUTCDate();
  return {
    title: monthFormat.format(first),
    /** Column of the 1st, Monday being 1. */
    firstColumn: ((first.getUTCDay() + 6) % 7) + 1,
    days: Array.from({ length: count }, (_, i) => `${first.toISOString().slice(0, 8)}${String(i + 1).padStart(2, "0")}`),
  };
};

const weekdays = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const navButton =
  "min-h-[46px] cursor-pointer rounded-[2px] border-sky-edge border-b-4 bg-mist px-4 font-bold text-base text-burgundy transition-colors enabled:hover:border-raspberry disabled:cursor-default disabled:opacity-50";

interface CalendarProps {
  place: PlaceId;
  taken: readonly TakenPeriod[];
  from: string | null;
  to: string | null;
  onChange: (from: string, to: string | null) => void;
}

/** Two months (one on a phone): the first click sets the arrival, the second the departure, the next one starts again. */
export const Calendar = ({ place, taken, from, to, onChange }: CalendarProps) => {
  const now = today();
  const firstMonth = monthOf(now);
  const [month, setMonth] = useState(from ? monthOf(from) : firstMonth);
  const [pointed, setPointed] = useState<string | null>(null);

  /** The departure day may be the arrival day of the next guests, as long as every night before it is free. */
  const canLeaveOn = (day: string) => from !== null && to === null && day > from && !isStayTaken(taken, place, from, day);

  /** While choosing the departure, the stay is drawn up to the day under the pointer. */
  const stayEnd = to ?? (pointed && canLeaveOn(pointed) ? pointed : null);

  const renderMonth = (shown: number, className?: string) => {
    const { title, firstColumn, days } = monthDays(shown);
    return (
      <div key={shown} className={cn("min-w-0", className)}>
        <h3 className="mb-3 font-bold text-[19px] first-letter:uppercase">{title}</h3>
        <div className="grid grid-cols-7 gap-y-[3px] text-center text-base">
          {weekdays.map((weekday) => (
            <abbr key={weekday} title={weekday} className="pb-1.5 font-bold text-burgundy uppercase no-underline">
              {weekday[0]}
            </abbr>
          ))}
          {days.map((day, i) => {
            const leavable = canLeaveOn(day);
            const full = isNightTaken(taken, place, day) && !leavable && day !== to;
            const isEnd = day === from || day === to;
            const isInside = from !== null && to !== null && day > from && day < to;
            const isDrawn = from !== null && stayEnd !== null && day > from && day < stayEnd;
            return (
              <button
                key={day}
                type="button"
                disabled={full || day < now}
                aria-label={sayDay(day) + (full ? ", complet" : "")}
                aria-pressed={isEnd || isInside}
                onPointerEnter={() => setPointed(day)}
                onPointerLeave={() => setPointed(null)}
                onClick={() => (leavable ? onChange(from as string, day) : onChange(day, null))}
                style={i === 0 ? { gridColumnStart: firstColumn } : undefined}
                className={cn(
                  "h-[46px] min-w-0 cursor-pointer transition-colors enabled:hover:bg-sky disabled:cursor-default disabled:text-[#5d6b76]",
                  full && "line-through",
                  day < now && "opacity-50",
                  isDrawn && "bg-sky font-bold text-burgundy enabled:hover:bg-sky",
                  isEnd && "bg-raspberry font-bold text-white enabled:hover:bg-raspberry",
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4 border-sky-edge border-b-4 bg-white px-4 pt-[22px] pb-[26px] desk:px-6">
      <div className="flex items-center justify-between gap-3">
        <button type="button" disabled={month <= firstMonth} onClick={() => setMonth(month - 1)} className={navButton}>
          Mois d’avant
        </button>
        <button type="button" disabled={month >= firstMonth + MONTHS_AHEAD} onClick={() => setMonth(month + 1)} className={navButton}>
          Mois d’après
        </button>
      </div>
      <div className="grid gap-9 desk:grid-cols-2">
        {renderMonth(month)}
        {renderMonth(month + 1, "hidden desk:block")}
      </div>
      <p className="text-[#4f5b66] text-base">Les jours barrés sont déjà pris.</p>
    </div>
  );
};
