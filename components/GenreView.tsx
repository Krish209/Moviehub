"use client";
import { useEffect, useState } from "react";
import type { Result } from "@/lib/types";
import { BackIcon, Heart, PosterCard } from "./Cards";

export type GKind = "movie" | "tv" | "anime";
const KINDS: [GKind, string][] = [["movie", "Movies"], ["tv", "TV Shows"], ["anime", "Anime"]];

export default function GenreView({ name, kind, setKind, have, onBack, onOpen, onAdd }: {
  name: string; kind: GKind; setKind: (k: GKind) => void; have: Set<string>;
  onBack: () => void; onOpen: (r: Result) => void; onAdd: (r: Result) => void;
}) {
  const [res, setRes] = useState<Result[]>([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [na, setNa] = useState(false);
  const [err, setErr] = useState("");

  async function load(p: number, replace: boolean) {
    setLoading(true);
    try {
      const r = await fetch(`/api/tmdb?genre=${encodeURIComponent(name)}&kind=${kind}&page=${p}`);
      const d = await r.json();
      if (!r.ok) setErr(d.error || "Could not load");
      else {
        setErr(""); setNa(!!d.unavailable); setMore(!!d.hasMore); setPage(p);
        setRes((prev) => (replace ? d.results : [...prev, ...d.results]));
      }
    } catch { setErr("Could not load. Check your connection."); }
    setLoading(false);
  }
  useEffect(() => { setRes([]); load(1, true); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [name, kind]);

  return (
    <section className="mt-6">
      <button onClick={onBack} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm transition hover:bg-white/10">
        <BackIcon className="size-4" />Back
      </button>
      <h1 className="mt-5 bg-gradient-to-r from-marigold to-mint bg-clip-text font-display text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl">{name}</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {KINDS.map(([k, n]) => (
          <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k}
            className={`rounded-full px-4 py-1.5 text-sm transition ${kind === k ? "bg-white text-ink" : "bg-white/10 text-white/75 hover:bg-white/15"}`}>{n}</button>
        ))}
      </div>
      {err && <p role="alert" className="mt-6 text-rose-300">{err}</p>}
      {na && <p className="mt-8 text-white/60">TMDB has no “{name}” category for TV shows and anime. Try Movies.</p>}
      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {res.map((r) => {
          const inList = have.has(`${r.mediaType}-${r.tmdbId}`);
          return (
            <PosterCard key={`${r.mediaType}-${r.tmdbId}`} poster={r.poster} title={r.title} year={r.year} score={r.score} media={r} onClick={() => onOpen(r)}>
              
              {/* // The "Add to watchlist" button is commented out because the user already has the item in their list. If you want to allow adding items that are already in the list, you can uncomment this section and modify the logic accordingly. */}
              {/* {inList
                ? <p className="py-1.5 text-center text-sm text-mint">In your list</p>
                : <button onClick={() => onAdd(r)} className="flex items-center justify-center gap-1.5 rounded-lg border border-white/20 py-1.5 text-sm transition hover:bg-white/10"><Heart className="size-4" />Add to watchlist</button>} */}
            </PosterCard>
          );
        })}
        {loading && Array.from({ length: 6 }, (_, k) => <div key={k} className="aspect-[2/3] animate-pulse rounded-2xl bg-white/[0.06]" />)}
      </div>
      {!loading && more && (
        <div className="mt-8 text-center"><button onClick={() => load(page + 1, false)} className="rounded-xl border border-white/15 px-6 py-2.5 text-sm transition hover:bg-white/10">Load more</button></div>
      )}
    </section>
  );
}
