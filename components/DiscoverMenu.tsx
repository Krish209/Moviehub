"use client";
import { useEffect, useRef, useState } from "react";
import { GENRES } from "@/lib/genres";
import { ChevronDown, genreClass, ShuffleIcon } from "./Cards";

export type SurpriseKind = "movie" | "tv" | "anime" | "list";
const SURPRISE: [SurpriseKind, string][] = [["movie", "A movie"], ["tv", "A TV show"], ["anime", "An anime"], ["list", "From our watchlist"]];

export function DiscoverPanel({ onSurprise, onGenre }: { onSurprise: (k: SurpriseKind) => void; onGenre: (g: string) => void }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-xs font-medium text-white/50">Surprise me</p>
        <div className="grid grid-cols-2 gap-2">
          {SURPRISE.map(([k, n]) => (
            <button key={k} onClick={() => onSurprise(k)} className="flex items-center gap-2 rounded-xl bg-white/[0.07] px-3 py-2.5 text-left text-sm transition hover:bg-white/15">
              <ShuffleIcon className="size-4 shrink-0 text-marigold" /><span className="truncate">{n}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-medium text-white/50">Browse by genre</p>
        <div className="flex flex-wrap gap-1.5">
          {GENRES.map((g) => (
            <button key={g.name} onClick={() => onGenre(g.name)} className={`rounded-full border px-3 py-1 text-xs font-medium transition hover:brightness-125 ${genreClass(g.name)}`}>{g.name}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DiscoverDropdown({ onSurprise, onGenre }: { onSurprise: (k: SurpriseKind) => void; onGenre: (g: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("pointerdown", h);
    return () => window.removeEventListener("pointerdown", h);
  }, [open]);
  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-5 py-2 text-sm font-medium transition ${open ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/10"}`}>
        Discover <ChevronDown className={`size-4 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute left-1/2 top-full z-50 w-[26rem] -translate-x-1/2 pt-2">
          <div className="rounded-2xl border border-white/10 bg-ink/95 p-4 shadow-2xl backdrop-blur-xl">
            <DiscoverPanel onSurprise={(k) => { setOpen(false); onSurprise(k); }} onGenre={(g) => { setOpen(false); onGenre(g); }} />
          </div>
        </div>
      )}
    </div>
  );
}
