import type { Item, Who } from "@/lib/types";

export const color = {
  a: { dot: "bg-marigold", chip: "bg-marigold text-ink", accent: "accent-marigold" },
  b: { dot: "bg-mint", chip: "bg-mint text-ink", accent: "accent-mint" },
};

type IC = { className?: string };
export const Star = ({ className }: IC) => (
  <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden><path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L1.3 7.8l6.1-.7z" /></svg>
);
export const Heart = ({ className }: IC) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><path d="M12 20.5s-8-4.9-8-11A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5c0 6.1-8 11-8 11z" /></svg>
);
export const XIcon = ({ className }: IC) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const PencilIcon = ({ className }: IC) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-4-4L4 16v4zM14 6l4 4" /></svg>
);
export const SearchIcon = ({ className }: IC) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
);

const CHIPS = [
  "border-sky-400/60 bg-sky-400/15 text-sky-200", "border-rose-400/60 bg-rose-400/15 text-rose-200",
  "border-amber-400/60 bg-amber-400/15 text-amber-200", "border-emerald-400/60 bg-emerald-400/15 text-emerald-200",
  "border-violet-400/60 bg-violet-400/15 text-violet-200", "border-pink-400/60 bg-pink-400/15 text-pink-200",
  "border-orange-400/60 bg-orange-400/15 text-orange-200", "border-teal-400/60 bg-teal-400/15 text-teal-200",
];
export function GenreChip({ g }: { g: string }) {
  let h = 0;
  for (const c of g) h = (h * 31 + c.charCodeAt(0)) % CHIPS.length;
  return <span className={`rounded-full border px-3 py-1 text-xs font-medium ${CHIPS[h]}`}>{g}</span>;
}

export function Score({ w, label, v, big }: { w: Who; label: string; v: number | null; big?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-2 rounded-xl bg-white/[0.07] ${big ? "px-4 py-3" : "px-2.5 py-1.5"}`}>
      <span className={`flex min-w-0 items-center gap-1.5 text-white/75 ${big ? "text-sm" : "text-xs"}`}>
        <span className={`size-2 shrink-0 rounded-full ${color[w].dot}`} />
        <span className="truncate">{label}</span>
      </span>
      <span className={`font-bold ${big ? "text-2xl" : "text-sm"} ${v === null ? "text-white/35" : "text-white"}`}>{v === null ? "–" : v}</span>
    </div>
  );
}

// "You" first, then the other person
export function Ratings({ m, who, names }: { m: Item; who: Who; names: Record<Who, string> }) {
  const o: Who = who === "a" ? "b" : "a";
  const cell = (w: Who, label: string) => {
    const v = m.ratings[w];
    return (
      <div className="min-w-0 px-2 text-center">
        <p className={`truncate text-[11px] font-medium ${w === "a" ? "text-marigold" : "text-mint"}`}>{label}</p>
        <p className="mt-0.5 flex items-center justify-center gap-1 font-bold">
          {v === null ? <span className="text-white/35">–</span> : <><Star className="size-3.5 text-yellow-300" />{v}</>}
        </p>
      </div>
    );
  };
  return (
    <div className="grid grid-cols-2 divide-x divide-white/10 rounded-xl bg-white/[0.06] py-2">
      {cell(who, "You")}{cell(o, names[o])}
    </div>
  );
}

export function PosterCard({ poster, title, year, score, tag, onClick, children }: {
  poster: string; title: string; year?: number; score?: number; tag?: string; onClick: () => void; children?: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <button onClick={onClick} aria-label={`Open ${title}`}
        className="group relative block aspect-[2/3] w-full overflow-hidden rounded-2xl bg-plum ring-1 ring-white/10 transition duration-300 hover:ring-white/30">
        {poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-110 group-hover:blur-[1px] group-hover:brightness-70" /> // with blur effect
          // <img src={poster} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-110 group-hover:brightness-60" />
        ) : <span className="grid h-full place-items-center font-display text-6xl font-extrabold text-white/20">{title[0]}</span>}
        {score ? (
          <span className="absolute left-2 top-2 inline-flex origin-top-left items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-xs font-semibold backdrop-blur transition duration-300 group-hover:scale-110">
            <Star className="size-3 text-yellow-300" />{score}
          </span>
        ) : null}
        {tag && <span className="absolute right-2 top-2 origin-top-right rounded-full bg-black/65 px-2.5 py-0.5 text-xs backdrop-blur transition duration-300 group-hover:scale-110">{tag}</span>}
        <span className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-black/90 via-black/60 to-transparent px-3 pb-3 pt-14 text-left">
          <span className="block origin-bottom-left transition duration-300 group-hover:scale-[1.08]">
            <span className="block truncate font-semibold leading-snug transition-colors duration-300 group-hover:text-marigold">{title}</span>
            {year ? <span className="block text-xs text-white/70">{year}</span> : null}
          </span>
        </span>
      </button>
      {children}
    </div>
  );
}
