import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface PhotoFile {
  src: string;
  alt: string;
}

const OpenPhoto = createContext<(photo: PhotoFile) => void>(() => {});

const control =
  "flex size-[52px] cursor-pointer items-center justify-center rounded-[2px] border-raspberry-edge border-b-4 bg-raspberry text-white transition-colors hover:bg-[#d91d4a] active:translate-y-0.5";

const Control = ({ label, path, onClick }: { label: string; path: string; onClick: () => void }) => (
  <button type="button" aria-label={label} onClick={onClick} className={control}>
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="4" />
    </svg>
  </button>
);

/** Makes every `Photo` inside open full screen, with the page's other photos one arrow away. */
export const Gallery = ({ photos, children }: { photos: Record<string, PhotoFile>; children: ReactNode }) => {
  const all = Object.values(photos);
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const isOpen = index !== null;

  useEffect(() => {
    // The browser's own modal: keeps the focus inside, closes on Escape, then gives the focus back to the photo
    if (isOpen) dialog.current?.showModal();
  }, [isOpen]);

  const move = (step: number) => setIndex(((index as number) + step + all.length) % all.length);
  const close = () => dialog.current?.close();

  return (
    <OpenPhoto value={(photo) => setIndex(all.indexOf(photo))}>
      {children}
      {isOpen && (
        <dialog
          ref={dialog}
          aria-label="Photos"
          onClose={() => setIndex(null)}
          onKeyDown={({ key }) => {
            if (key === "ArrowRight") move(1);
            if (key === "ArrowLeft") move(-1);
          }}
          className="lightbox m-0 size-full max-h-none max-w-none bg-transparent text-white backdrop:bg-ink/95"
        >
          <div className="flex size-full flex-col gap-4 p-4 desk:p-8">
            <div className="flex items-center justify-between">
              <p className="font-bold text-lg">
                {index + 1} / {all.length}
              </p>
              <Control label="Fermer" path="M3 3 L19 19 M19 3 L3 19" onClick={close} />
            </div>
            <img
              key={index}
              src={all[index].src}
              alt={all[index].alt}
              className="fade-in zoom-in-95 min-h-0 w-full flex-1 animate-in object-contain duration-300"
            />
            <div className="flex items-center justify-between gap-4">
              <Control label="Photo précédente" path="M14 2 L5 11 L14 20" onClick={() => move(-1)} />
              <p className="text-center text-base leading-snug desk:text-lg">{all[index].alt}</p>
              <Control label="Photo suivante" path="M8 2 L17 11 L8 20" onClick={() => move(1)} />
            </div>
          </div>
        </dialog>
      )}
    </OpenPhoto>
  );
};

/** A photo that opens full screen. `className` sizes the frame, `position` places the photo inside it. */
export const Photo = ({
  photo,
  className,
  position,
  eager = false,
}: {
  photo: PhotoFile;
  className?: string;
  position?: string;
  eager?: boolean;
}) => {
  const open = useContext(OpenPhoto);
  return (
    <button
      type="button"
      aria-label={`Agrandir la photo : ${photo.alt}`}
      onClick={() => open(photo)}
      className={cn("group/photo relative block w-full cursor-zoom-in overflow-hidden", className)}
    >
      <img
        src={photo.src}
        alt={photo.alt}
        loading={eager ? "eager" : "lazy"}
        className={cn("zoom size-full object-cover group-hover/photo:scale-105", position)}
      />
      <span
        aria-hidden="true"
        className="absolute right-0 bottom-0 flex size-12 translate-y-full items-center justify-center bg-raspberry text-white transition-transform duration-300 group-hover/photo:translate-y-0 group-focus-visible/photo:translate-y-0"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M12 2 L18 2 L18 8 M8 18 L2 18 L2 12 M18 2 L11.5 8.5 M2 18 L8.5 11.5" fill="none" stroke="currentColor" strokeWidth="3" />
        </svg>
      </span>
    </button>
  );
};
