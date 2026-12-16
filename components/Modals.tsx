"use client";
import { useEffect, useState } from "react";
import type { Item, Result, Status, Who } from "@/lib/types";
import { Heart, ScoreBadge, SearchIcon, XIcon } from "./Cards";

type Names = Record<Who, string>;
const fmtDate = (d: string) =>
  d ? new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "date not set";
const fmtDur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`);
const kindLabel = { movie: "Movie", tv: "TV show", anime: "Anime" };
const btn = "inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-semibold transition";
const primary = `${btn} bg-marigold text-ink hover:brightness-110`;
const ghost = `${btn} border border-white/15 font-medium hover:bg-white/10`;
const danger = `${btn} border border-rose-400/40 font-medium text-rose-200 hover:bg-rose-400/10`;

function Overlay({ onClose, children, wide, top, noClose }: { onClose: () => void; children: React.ReactNode; wide?: boolean; top?: boolean; noClose?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div data-overlay onClick={onClose} className={`fixed inset-0 z-50 flex justify-center bg-black/75 backdrop-blur-sm sm:p-6 ${top ? "items-start sm:pt-[7vh]" : "items-end sm:items-center"}`}>
      <div onClick={(e) => e.stopPropagation()}
        className={`sheet relative w-full overflow-hidden border border-white/10 bg-ink sm:rounded-3xl ${top ? "h-dvh rounded-none sm:h-auto sm:rounded-3xl" : "rounded-t-3xl"} ${wide ? "max-w-3xl" : "max-w-2xl"}`}>
        {!noClose && <button onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 z-20 grid size-10 place-items-center rounded-full bg-black/55 text-white/80 backdrop-blur transition hover:bg-black/80 hover:text-white">
          <XIcon className="size-5" />
        </button>}
        <div className={`relative overflow-y-auto sm:max-h-[86dvh] ${top ? "h-full sm:h-auto" : "max-h-[92dvh]"} ${noClose ? "p-4 sm:p-5" : "p-5 sm:p-7"}`}>{children}</div>
      </div>
    </div>
  );
}

export function Editor({ m, onClose, onSave }: { m: Item; onClose: () => void; onSave: (b: object) => void }) {
  const [f, setF] = useState({
    title: m.title, year: String(m.year || ""), duration: String(m.duration || ""), watchedOn: m.watchedOn,
    poster: m.poster, genres: m.genres.join(", "), overview: m.overview,
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const L = "mb-1 block text-sm text-white/70";
  return (
    <Overlay onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(f); }}>
        <h2 className="pr-10 font-display text-3xl font-bold">Edit details</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className={L}>Title</span><input required value={f.title} onChange={set("title")} className="inp" /></label>
          <label><span className={L}>Year</span><input type="number" inputMode="numeric" value={f.year} onChange={set("year")} className="inp" /></label>
          <label><span className={L}>Minutes per movie or episode</span><input type="number" inputMode="numeric" value={f.duration} onChange={set("duration")} className="inp" /></label>
          <label><span className={L}>Date watched</span><input type="date" value={f.watchedOn} onChange={set("watchedOn")} className="inp" /></label>
          <label><span className={L}>Categories, separated by commas</span><input value={f.genres} onChange={set("genres")} className="inp" /></label>
          <label className="sm:col-span-2"><span className={L}>Poster image link</span><input value={f.poster} onChange={set("poster")} className="inp" /></label>
          <label className="sm:col-span-2"><span className={L}>Overview</span><textarea rows={4} value={f.overview} onChange={set("overview")} className="inp" /></label>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className={ghost}>Cancel</button>
          <button className={primary}>Save changes</button>
        </div>
      </form>
    </Overlay>
  );
}

type F = "all" | "movie" | "tv" | "anime";
export function Search({ have, onClose, onAdd, onOpen }: {
  have: Set<string>; onClose: () => void; onAdd: (r: Result, s: Status) => Promise<unknown>; onOpen: (r: Result) => void;
}) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Result[] | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [f, setF] = useState<F>("all");

  useEffect(() => {
    if (q.trim().length < 2) { setRes(null); setErr(""); setLoading(false); return; }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/tmdb?q=${encodeURIComponent(q.trim())}`);
        const d = await r.json();
        if (!r.ok) setErr(d.error || "Search failed"); else { setErr(""); setRes(d.results); }
      } catch { setErr("Search failed. Check your connection."); }
      setLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const list = res?.filter((r) => f === "all" || (f === "anime" ? r.anime : f === "tv" ? r.mediaType === "tv" && !r.anime : r.mediaType === "movie"));
  const chips: [F, string][] = [["all", "All"], ["movie", "Movies"], ["tv", "TV Shows"], ["anime", "Anime"]];

  return (
    <Overlay onClose={onClose} top noClose>
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-white/50" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search movies, TV shows, anime" aria-label="Search"
            className="inp h-12 rounded-2xl pl-11 text-base" />
        </div>
        <button onClick={onClose} aria-label="Close search" className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white">
          <XIcon className="size-5" />
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {chips.map(([k, n]) => (
          <button key={k} onClick={() => setF(k)} aria-pressed={f === k}
            className={`rounded-full px-4 py-1.5 text-sm transition ${f === k ? "bg-white text-ink" : "bg-white/8 text-white/75 hover:bg-white/15"}`}>{n}</button>
        ))}
      </div>
      <div className="mt-5 space-y-3">
        {!res && !loading && !err && <p className="py-8 text-center text-white/50">Start typing a title. Tip: press <kbd className="rounded bg-white/10 px-1.5">/</kbd> anywhere to search.</p>}
        {loading && [0, 1, 2].map((k) => <div key={k} className="h-28 animate-pulse rounded-2xl bg-white/[0.06]" />)}
        {err && <p role="alert" className="text-sm text-rose-300">{err}</p>}
        {!loading && list && !list.length && <p className="py-8 text-center text-white/60">Nothing found for “{q}”.</p>}
        {!loading && list?.map((r) => {
          const k = `${r.mediaType}-${r.tmdbId}`;
          return (
            <div key={k} className="flex gap-3 rounded-2xl bg-white/[0.05] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <button onClick={() => onOpen(r)} aria-label={`Open ${r.title}`} className="group h-31 w-18 shrink-0 overflow-hidden rounded-xl bg-plum sm:h-32 sm:w-[90px]">
                {r.poster && <img src={r.poster} alt="" className="h-full w-full object-cover" />}
              </button>
              <div className="min-w-0 flex-1">
                <button onClick={() => onOpen(r)} className="text-left font-semibold leading-snug transition hover:text-marigold">{r.title} {r.year ? <span className="font-normal text-white/50">({r.year})</span> : null}</button>
                <p className="mt-0.5 flex items-center gap-2 text-xs text-white/55">
                  <span>{r.anime ? "Anime" : r.mediaType === "tv" ? "TV show" : "Movie"}</span>
                  <ScoreBadge media={r} tmdb={r.score} />
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-white/65">{r.overview}</p>
                {have.has(k) ? <p className="mt-2 text-sm text-mint">Already in your list</p> : (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <button onClick={() => onAdd(r, "watchlist")} className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-marigold px-2 py-1.5 text-[11px] font-semibold text-ink sm:gap-1.5 sm:px-3 sm:text-sm"><Heart className="size-3 sm:size-4" />Add to Watchlist</button>
                    <button onClick={() => onAdd(r, "watched")} className="whitespace-nowrap rounded-lg border border-white/20 px-2 py-1.5 text-[11px] hover:bg-white/10 sm:px-3 sm:text-sm">Already Watched</button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Overlay>
  );
}
