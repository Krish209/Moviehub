"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import type { Item, Result, Status, Who } from "@/lib/types";
import { color, GenreChip, Heart, PencilIcon, Score, SearchIcon, Star, XIcon } from "./Cards";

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
    <div onClick={onClose} className={`fixed inset-0 z-50 flex justify-center bg-black/75 backdrop-blur-sm sm:p-6 ${top ? "items-start sm:pt-[7vh]" : "items-end sm:items-center"}`}>
      <div onClick={(e) => e.stopPropagation()}
        className={`sheet relative w-full overflow-hidden border border-white/10 bg-ink sm:rounded-3xl ${top ? "rounded-b-3xl" : "rounded-t-3xl"} ${wide ? "max-w-3xl" : "max-w-2xl"}`}>
        {!noClose && <button onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 z-20 grid size-10 place-items-center rounded-full bg-black/55 text-white/80 backdrop-blur transition hover:bg-black/80 hover:text-white">
          <XIcon className="size-5" />
        </button>}
        <div className={`relative max-h-[92dvh] overflow-y-auto sm:max-h-[86dvh] ${noClose ? "p-4 sm:p-5" : "p-5 sm:p-7"}`}>{children}</div>
      </div>
    </div>
  );
}

function RatingInput({ v, onSave }: { v: number | null; onSave: (n: number | null) => void }) {
  const [n, setN] = useState<number | null>(v);
  const [hov, setHov] = useState<number | null>(null);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  const commit = (x: number | null, now?: boolean) => {
    setN(x);
    clearTimeout(t.current);
    if (now) onSave(x); else t.current = setTimeout(() => onSave(x), 400);
  };
  const step = (d: number) => commit(Math.min(10, Math.max(0.5, Math.round(((n ?? 7) + d) * 2) / 2)));
  const show = hov ?? n ?? 0;
  const pm = "grid size-7 place-items-center rounded-full bg-white/10 text-lg leading-none hover:bg-white/20";
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">
          Your rating
          {n !== null && <button onClick={() => commit(null, true)} className="ml-2 text-xs font-normal text-white/55 underline underline-offset-4">Clear</button>}
        </span>
        <span className="flex items-center gap-1.5">
          <button type="button" onClick={() => step(-0.5)} aria-label="Lower rating" className={pm}>−</button>
          <span className="w-9 text-center font-bold">{n === null ? "–" : n}</span>
          <button type="button" onClick={() => step(0.5)} aria-label="Raise rating" className={pm}>+</button>
        </span>
      </div>
      <div className="mt-2.5 flex w-full max-w-[240px]" onMouseLeave={() => setHov(null)}>
        {Array.from({ length: 10 }, (_, k) => k + 1).map((i) => {
          const fill = Math.min(1, Math.max(0, show - (i - 1)));
          return (
            <span key={i} className="relative aspect-square min-w-0 max-w-6 flex-1">
              <Star className="absolute inset-0 size-full text-white/15" />
              <span className="absolute inset-0" style={{ clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }}><Star className="size-full text-yellow-300" /></span>
              <button type="button" aria-label={`${i - 0.5} out of 10`} onMouseEnter={() => setHov(i - 0.5)} onClick={() => commit(i - 0.5)} className="absolute inset-y-0 left-0 w-1/2" />
              <button type="button" aria-label={`${i} out of 10`} onMouseEnter={() => setHov(i)} onClick={() => commit(i)} className="absolute inset-y-0 right-0 w-1/2" />
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function Detail({ m, who, inList, onClose, onPatch, onEdit, onRemove, onAdd }: {
  m: Item; who: Who; inList: boolean; onClose: () => void;
  onPatch: (b: object) => void; onEdit: () => void; onRemove: () => void; onAdd: (s: Status) => void;
}) {
  const meta = [kindLabel[m.kind], m.year || null, m.duration ? fmtDur(m.duration) : null, m.seasons ? `${m.seasons} season${m.seasons > 1 ? "s" : ""}` : null].filter(Boolean);
  return (
    <Overlay onClose={onClose} wide>
      {m.backdrop && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-cover bg-center opacity-25 [mask-image:linear-gradient(to_bottom,black,transparent)]"
          style={{ backgroundImage: `url(${m.backdrop})` }} />
      )}
      <div className="relative grid gap-6 sm:grid-cols-[220px_1fr]">
        <div className="mx-auto w-40 overflow-hidden rounded-2xl ring-1 ring-white/15 sm:w-full">
          {m.poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={m.poster} alt={`Poster of ${m.title}`} className="aspect-[2/3] w-full object-cover" />
          ) : <div className="grid aspect-[2/3] place-items-center bg-plum font-display text-7xl text-white/20">{m.title[0]}</div>}
        </div>
        <div className="min-w-0">
          <h2 className="pr-10 font-display text-3xl font-extrabold leading-tight sm:text-4xl">{m.title}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/75">
            {meta.map((x, i) => (
              <Fragment key={i}>{i > 0 && <span className="text-white/30">•</span>}<span>{x}</span></Fragment>
            ))}
            {m.tmdbScore > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-white"><Star className="size-4 text-yellow-300" />{m.tmdbScore}</span>
            )}
          </div>
          {m.genres.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{m.genres.map((g) => <GenreChip key={g} g={g} />)}</div>}
          {m.overview && <p className="mt-4 leading-relaxed text-white/75">{m.overview}</p>}

          {inList && (
            <div className="mt-6">
              <p className="mb-2 text-sm text-white/60">{m.status === "watched" ? `Watched on ${fmtDate(m.watchedOn)}` : "On our watchlist"}</p>
              <RatingInput key={m.id} v={m.ratings[who]} onSave={(n) => onPatch({ rating: n })} />
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {!inList && (<>
              <button onClick={() => onAdd("watchlist")} className={primary}><Heart className="size-4" />Add to watchlist</button>
              <button onClick={() => onAdd("watched")} className={ghost}>Already watched</button>
            </>)}
            {inList && m.status === "watchlist" && (<>
              <button onClick={() => onPatch({ status: "watched" })} className={primary}>We watched it</button>
              <button onClick={onRemove} className={danger}>Remove from watchlist</button>
            </>)}
            {inList && m.status === "watched" && (<>
              <button onClick={() => onPatch({ status: "watchlist" })} className={primary}><Heart className="size-4" />Move to watchlist</button>
              <button onClick={onRemove} className={danger}>Remove from watched</button>
            </>)}
            
            {/*  edit button in modal */}
            {/* {inList && (
              <button onClick={onEdit} aria-label="Edit details" title="Edit details"
                className="grid size-11 place-items-center rounded-xl border border-white/15 transition hover:bg-white/10"><PencilIcon className="size-5" /></button>
            )} */}
            </div>
        </div>
      </div>
    </Overlay>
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
export function Search({ have, onClose, onAdd }: {
  have: Set<string>; onClose: () => void; onAdd: (r: Result, s: Status) => Promise<unknown>;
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
              {r.poster ? <img src={r.poster} alt="" className="h-32 w-[82px] shrink-0 rounded-xl object-cover" /> : <div className="h-28 w-[76px] shrink-0 rounded-xl bg-plum" />}
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug">{r.title} {r.year ? <span className="font-normal text-white/50">({r.year})</span> : null}</p>
                <p className="mt-0.5 flex items-center gap-2 text-xs text-white/55">
                  <span>{r.anime ? "Anime" : r.mediaType === "tv" ? "TV show" : "Movie"}</span>
                  {r.score > 0 && <span className="inline-flex items-center gap-1"><Star className="size-3 text-yellow-300" />{r.score}</span>}
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-white/65">{r.overview}</p>
                {have.has(k) ? <p className="mt-2 text-sm text-mint">Already in your list</p> : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button onClick={() => onAdd(r, "watchlist")} className="inline-flex items-center gap-1.5 rounded-lg bg-marigold px-3 py-1.5 text-sm font-semibold text-ink"><Heart className="size-4" />Add to watchlist</button>
                    <button onClick={() => onAdd(r, "watched")} className="rounded-lg border border-white/20 px-3 py-1.5 text-sm hover:bg-white/10">Already watched</button>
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
