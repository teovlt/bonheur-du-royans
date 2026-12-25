import { BOOKING_HONEYPOT, bookingLimits, isStayTaken, nightsBetween, places, plural, sayDay, sayStay } from "@shared/booking";
import { offerFor, quoteStay, sayEuros } from "@shared/pricing";
import { paths } from "@shared/routes";
import { type FormEvent, type InputHTMLAttributes, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { container, heading } from "@/components/site/blocks";
import { ApiError, api } from "@/lib/api";
import { usePageMeta } from "@/lib/page-meta";
import { phoneHref, useSite } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Calendar } from "./calendar";
import { initialStay } from "./initial-stay";
import { useTakenPeriods } from "./use-taken-periods";

const subheading = "font-bold text-[26px] text-burgundy leading-tight";
const fieldLabel = "flex flex-col gap-1.5 font-bold text-base text-burgundy leading-[1.3]";
const field =
  "min-h-[52px] w-full rounded-[2px] border-2 border-input bg-white px-3.5 font-medium text-[17px] text-ink transition-colors hover:border-burgundy focus:border-burgundy aria-invalid:border-raspberry";
const stepButton =
  "h-12 w-[52px] cursor-pointer font-bold text-2xl text-raspberry transition-colors enabled:hover:bg-mist enabled:active:bg-sky disabled:cursor-default disabled:opacity-40";

const Field = ({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) => (
  <label className={fieldLabel}>
    {label}
    <input required className={field} {...props} />
  </label>
);

const errorMessage = (status: number) => {
  if (status === 400) return "Vérifiez votre nom, votre téléphone et votre e-mail.";
  if (status === 409) return "Ces dates viennent d’être prises. Choisissez-en d’autres.";
  if (status === 429) return "Trop de demandes envoyées. Réessayez dans une heure, ou appelez-nous.";
  return "La demande n’a pas pu partir. Réessayez, ou appelez-nous.";
};

type Status = { kind: "idle" | "sending" | "sent" } | { kind: "error"; message: string; fields: string[] };

export const Booking = () => {
  usePageMeta(
    "Réserver",
    "Choisissez votre chalet, la maison ou une chambre d’hôte et vos dates. On vous confirme par téléphone ou par e-mail.",
  );
  const [search] = useSearchParams();
  const [stay, setStay] = useState(() => initialStay(search));
  const [contact, setContact] = useState({ name: "", phone: "", email: "", message: "" });
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [periods, setPeriods] = useTakenPeriods("/availability");
  const { pricing, info } = useSite();

  const { place, from, to, guests } = stay;
  const taken = periods ?? [];
  // Dates from the URL are only checked once the calendar is loaded
  const conflict = from !== null && to !== null && isStayTaken(taken, place.id, from, to);
  const ready = from !== null && to !== null && !conflict;
  const quote = ready ? quoteStay(pricing, offerFor(place.id, guests), from, to) : null;
  const summary =
    from === null ? "Choisissez vos dates" : to === null ? `Arrivée le ${sayDay(from)}, choisissez le départ` : sayStay(from, to);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const honeypot = new FormData(event.currentTarget).get(BOOKING_HONEYPOT);
    setStatus({ kind: "sending" });
    try {
      await api("/booking", { method: "POST", body: { place: place.id, from, to, guests, ...contact, [BOOKING_HONEYPOT]: honeypot } });
      setStatus({ kind: "sent" });
      window.scrollTo(0, 0);
    } catch (error) {
      const { status: code, body } = error instanceof ApiError ? error : new ApiError(0, {});
      setStatus({ kind: "error", message: errorMessage(code), fields: Array.isArray(body.fields) ? body.fields : [] });
      // Someone was faster: show the calendar as it is now
      if (code === 409) api<typeof taken>("/availability").then(setPeriods, () => {});
    }
  };

  const contactProps = (name: keyof typeof contact) => ({
    name,
    value: contact[name],
    maxLength: bookingLimits[name],
    "aria-invalid": status.kind === "error" && status.fields.includes(name),
    onChange: (event: { target: { value: string } }) => setContact({ ...contact, [name]: event.target.value }),
  });

  return (
    <>
      <section className="bg-sky">
        <div className={cn(container, "flex flex-col gap-4 pt-10 pb-[52px]")}>
          <h1 className="font-display text-[52px] text-burgundy uppercase leading-[1.12] desk:text-7xl">Réserver</h1>
          <p className="max-w-[640px] text-[21px] leading-normal">
            Choisissez votre hébergement et vos dates. On vous confirme par téléphone ou par e-mail, rien n’est payé en ligne à cette étape.
          </p>
        </div>
      </section>

      {status.kind === "sent" ? (
        <section role="status" className={cn(container, "flex flex-col items-start gap-6 py-14 desk:pt-24 desk:pb-40")}>
          <h2 className={heading}>C’est noté, à bientôt</h2>
          <p className="max-w-[640px] text-[21px] leading-normal">
            {place.name}, {summary}, {plural(guests, "voyageur")}. On vérifie les dates et on vous rappelle pour confirmer.
          </p>
          <button
            type="button"
            onClick={() => setStatus({ kind: "idle" })}
            className="min-h-[52px] cursor-pointer rounded-[2px] border-sky-edge border-b-4 bg-white px-[26px] font-bold text-[17px] text-burgundy transition-colors hover:border-raspberry"
          >
            Modifier ma demande
          </button>
        </section>
      ) : (
        <form onSubmit={onSubmit} className={cn(container, "grid items-start gap-9 py-14 desk:grid-cols-[8fr_4fr] desk:pt-16 desk:pb-24")}>
          <div className="flex min-w-0 flex-col gap-[52px]">
            <div className="flex flex-col gap-[18px]">
              <h2 className={subheading}>Où dormez-vous ?</h2>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-3">
                {places.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={option.id === place.id}
                    onClick={() => setStay({ place: option, guests: Math.min(guests, option.max), from: null, to: null })}
                    className={cn(
                      "lift min-h-[76px] cursor-pointer rounded-[2px] border-b-4 px-[18px] py-3 text-left text-base leading-[1.35]",
                      option.id === place.id ? "border-burgundy-edge bg-burgundy text-white" : "border-sky-edge bg-white",
                    )}
                  >
                    <strong className="block text-[19px]">{option.name}</strong>
                    {option.detail}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-[18px]">
              <h2 className={subheading}>Quand venez-vous ?</h2>
              <Calendar
                place={place.id}
                taken={taken}
                from={from}
                to={to}
                onChange={(start, end) => setStay({ ...stay, from: start, to: end })}
              />
              {periods === null && <p role="alert">Le calendrier n’a pas pu se charger : on vérifiera les dates avec vous.</p>}
              {conflict && (
                <p role="alert" className="font-bold text-raspberry">
                  Ces dates sont déjà prises. Choisissez-en d’autres.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-[18px]">
              <h2 className={subheading}>Qui vient ?</h2>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-4">
                {/* biome-ignore lint/a11y/useSemanticElements: a fieldset cannot be laid out like the fields beside it */}
                <div role="group" aria-label="Voyageurs" className={fieldLabel}>
                  Voyageurs
                  <div className="flex h-[52px] items-center rounded-[2px] border-2 border-input bg-white">
                    <button
                      type="button"
                      aria-label="Un voyageur de moins"
                      disabled={guests <= 1}
                      onClick={() => setStay({ ...stay, guests: guests - 1 })}
                      className={stepButton}
                    >
                      −
                    </button>
                    <output className="flex-1 text-center text-ink text-lg">{guests}</output>
                    <button
                      type="button"
                      aria-label="Un voyageur de plus"
                      disabled={guests >= place.max}
                      onClick={() => setStay({ ...stay, guests: guests + 1 })}
                      className={stepButton}
                    >
                      +
                    </button>
                  </div>
                </div>
                <Field label="Votre nom" autoComplete="name" {...contactProps("name")} />
                <Field
                  label="Votre téléphone"
                  type="tel"
                  autoComplete="tel"
                  minLength={bookingLimits.phoneMin}
                  {...contactProps("phone")}
                />
                <Field label="Votre e-mail" type="email" autoComplete="email" {...contactProps("email")} />
              </div>
              <label className={fieldLabel}>
                Un mot pour nous ?
                <textarea
                  rows={4}
                  placeholder="Un repas sur place, des chèques vacances, une heure d’arrivée…"
                  className={cn(field, "resize-y py-3.5")}
                  {...contactProps("message")}
                />
              </label>
              <p className="text-base">
                Vos coordonnées servent uniquement à répondre à votre demande.{" "}
                <Link to={paths.privacy} className="underline">
                  En savoir plus
                </Link>
              </p>
              {/* Honeypot: off-screen for people, filled in by bots (the server then sends nothing) */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label htmlFor="booking-website">Website</label>
                <input id="booking-website" name={BOOKING_HONEYPOT} type="text" tabIndex={-1} autoComplete="off" />
              </div>
            </div>
          </div>

          <aside className="flex desk:sticky desk:top-[110px] flex-col gap-[18px] border-burgundy-edge border-b-4 bg-burgundy px-7 py-[30px] text-white text-xl leading-[1.4]">
            <h2 className="font-bold text-[26px] leading-tight">Votre séjour</h2>
            <p>
              <strong>{place.name}</strong>
              <br />
              {place.village}
            </p>
            <p className="first-letter:uppercase">{summary}</p>
            {ready && <p className="-mt-[18px] font-bold">{plural(nightsBetween(from, to), "nuit")}</p>}
            <p>{plural(guests, "voyageur")}</p>
            {quote ? (
              <div className="border-sky border-t-2 pt-[18px]">
                {quote.lines.map(({ label, amount }) => (
                  <p key={label} className="flex justify-between gap-4 text-lg">
                    <span>{label}</span> <span>{sayEuros(amount)}</span>
                  </p>
                ))}
                <p className="flex justify-between gap-4 font-bold text-2xl">
                  <span>Total estimé</span> <span>{sayEuros(quote.total)}</span>
                </p>
                <p className="mt-1 text-base">Hors suppléments, à confirmer ensemble.</p>
              </div>
            ) : (
              <p className="border-sky border-t-2 pt-[18px]">Tarif à confirmer ensemble</p>
            )}
            {status.kind === "error" && (
              <p role="alert" className="bg-white px-4 py-3 font-bold text-base text-raspberry">
                {status.message}
              </p>
            )}
            <button
              type="submit"
              disabled={!ready || status.kind === "sending"}
              className="min-h-14 cursor-pointer rounded-[2px] border-raspberry-edge border-b-4 bg-raspberry px-5 font-bold text-lg transition-[background-color,translate] enabled:hover:translate-y-0.5 enabled:hover:border-b-2 enabled:hover:bg-[#d91d4a] disabled:cursor-default disabled:border-[#b4c2cb] disabled:bg-[#d5dee4] disabled:text-[#4f5b66]"
            >
              {status.kind === "sending" ? "Envoi…" : ready ? "Envoyer ma demande" : "Choisissez vos dates"}
            </button>
            <p className="text-[17px] leading-[1.45]">
              Plus simple de vive voix ?{" "}
              <a href={phoneHref(info.phone)} className="whitespace-nowrap font-bold underline">
                {info.phone}
              </a>
            </p>
          </aside>
        </form>
      )}
    </>
  );
};
