import { heading, whiteCard } from "@/components/site/blocks";
import { practical } from "@/content/stay";
import { cn } from "@/lib/utils";

/** Questions whose answer is not known yet (src/content/stay.ts) are left out. */
export const questions = ({ arrivalFrom, departureBefore, pets } = practical) => [
  {
    question: "Peut-on manger sur place ?",
    answer: "Oui, à La Motte-Fanjas, pour les chalets comme pour les chambres d’hôte. Le petit-déjeuner est servi aux chambres d’hôte.",
  },
  { question: "Acceptez-vous les chèques vacances ?", answer: "Oui, à La Motte-Fanjas. Dites-le-nous au moment de réserver." },
  ...(arrivalFrom && departureBefore
    ? [{ question: "À quelle heure arriver ?", answer: `À partir de ${arrivalFrom}, départ avant ${departureBefore}.` }]
    : []),
  ...(pets ? [{ question: "Les animaux sont-ils acceptés ?", answer: pets }] : []),
];

export const Faq = () => (
  <section className="mx-auto grid max-w-[1280px] gap-12 px-5 py-14 desk:grid-cols-[4fr_7fr] desk:px-12 desk:py-24">
    <h2 className={heading}>Avant de venir</h2>
    <div className="flex flex-col gap-2.5">
      {questions().map(({ question, answer }, i) => (
        <details key={question} open={i === 0} className={cn(whiteCard, "group")}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-[18px] font-bold text-burgundy text-xl [&::-webkit-details-marker]:hidden">
            {question}
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0 group-open:rotate-45">
              <path d="M10 1 L10 19 M1 10 L19 10" stroke="#C4163F" strokeWidth="4" />
            </svg>
          </summary>
          <p className="px-6 pb-[22px]">{answer}</p>
        </details>
      ))}
    </div>
  </section>
);
