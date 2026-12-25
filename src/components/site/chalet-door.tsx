import { paths } from "@shared/routes";
import { Eye, EyeOff } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import logo from "@/assets/logo.svg";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** The cladding: planks of uneven heights and tints, from the top of the A to the ground. */
const planks = Array.from({ length: 42 }, (_, i) => ({
  y: i * 17.5 + [0, 3, -2, 4, 1][i % 5],
  color: ["#d9822b", "#cf7826", "#e08d38", "#c86f20", "#d57f2c", "#dc8832", "#ca7423"][(i * 3) % 7],
}));

const Chalet = () => (
  <svg viewBox="0 0 1000 735" aria-hidden="true" className="absolute top-0 left-1/2 h-full w-auto -translate-x-1/2 overflow-visible">
    <clipPath id="gable">
      <path d="M500 0 L1000 735 L0 735 Z" />
    </clipPath>
    <g clipPath="url(#gable)" className="under-roof">
      {planks.map(({ y, color }) => (
        <g key={y}>
          <rect y={y} width="1000" height="24" fill={color} />
          <rect y={y} width="1000" height="2.5" fill="#8a4513" opacity="0.55" />
        </g>
      ))}
    </g>
    <g stroke="#6b1526" strokeWidth="9" strokeLinejoin="round">
      <path d="M500 128 L564 222 L436 222 Z" className="attic-window" />
      <path d="M500 132 L500 222" strokeWidth="6" />
    </g>
    <path d="M-14 756 L500 0 L1014 756" pathLength={1} fill="none" stroke="#6b1526" strokeWidth="24" className="roof" />
  </svg>
);

/** The cliffs of the Vercors, far then near. */
const Mountains = () => (
  <svg
    viewBox="0 0 1600 420"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
    className="absolute inset-x-0 bottom-0 -z-10 h-[62%] w-full"
  >
    <path
      d="M0 190 L120 120 L210 128 L300 60 L430 74 L520 150 L640 130 L760 190 L900 150 L1010 84 L1160 70 L1240 116 L1350 40 L1480 58 L1600 130 V420 H0 Z"
      fill="#a3cfe6"
    />
    <path
      d="M0 300 L140 236 L260 250 L400 190 L540 262 L700 290 L880 280 L1060 226 L1200 238 L1330 180 L1470 214 L1600 262 V420 H0 Z"
      fill="#8fbfd9"
    />
    <path d="M0 372 Q240 312 520 356 T1060 350 T1600 340 V420 H0 Z" fill="#6fa3bd" />
  </svg>
);

/**
 * The pages before the back office: a chalet whose door is the form. The attic lights up once someone is at the door.
 * The A grows with the form, so its top is always the same height above the door.
 */
export const ChaletDoor = ({ title, description, children }: { title: string; description: string; children: ReactNode }) => {
  const { t } = useTranslation();
  return (
    <main className="relative isolate flex min-h-svh flex-1 flex-col items-center overflow-x-clip bg-sky">
      <Mountains />
      <Link to={paths.home} className="z-10 mx-5 mt-4 mb-6 self-start desk:absolute desk:top-0 desk:left-0 desk:m-8">
        <img src={logo} alt={t("login.backToSite")} width={340} height={42} className="h-auto w-[210px] desk:w-[290px]" />
      </Link>
      <div className="chalet relative mt-auto pt-[236px] desk:pt-[290px]">
        <Chalet />
        <div className="relative w-[min(400px,calc(100vw-32px))] border-burgundy border-x-8 border-t-8 bg-white px-5 pt-6 pb-7 desk:px-8 desk:pt-6">
          <h1 className="font-display text-[26px] text-burgundy uppercase leading-[1.15] desk:text-[30px]">{title}</h1>
          <p className="mt-1.5 mb-5 text-muted-foreground">{description}</p>
          <div className="flex flex-col gap-4">{children}</div>
        </div>
      </div>
      <div className="relative h-9 w-full border-burgundy-edge border-b-[10px] bg-burgundy" />
    </main>
  );
};

export const doorInput = "h-12 bg-mist text-base md:text-base";

/** A password that can be read before it is sent. */
export const PasswordInput = ({ className, ...props }: Omit<ComponentProps<typeof Input>, "type">) => {
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className={cn(doorInput, "pr-12", className)} />
      <button
        type="button"
        aria-label={t(shown ? "login.hidePassword" : "login.showPassword")}
        onClick={() => setShown(!shown)}
        className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center text-muted-foreground hover:text-burgundy"
      >
        <Icon className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
};
