"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import type { Extra, Item, Result, Slot, Space, Status, Who } from "@/lib/types";
import { BackIcon, CheckIcon, GenreChip, Heart, PencilIcon, PlayIcon, PosterCard, ScoreBadge, ShuffleIcon, Star, TrashIcon } from "./Cards";
import Comments from "./Comments";
import { useScores } from "./ScoreContext";

const KIND = { movie: "Movie", tv: "TV show", anime: "Anime" };
const fmtDur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`);
const fmtDate = (d: string) =>
  d ? new Date(d.length === 10 ? d + "T00:00:00" : d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "date not set";
const bar = "pointer-events-auto inline-flex h-11 items-center gap-2 rounded-full bg-black/55 px-4 text-sm font-medium backdrop-blur transition hover:bg-black/75";
const iconBtn = "grid size-11 place-items-center rounded-xl border border-white/15 transition hover:bg-white/10";

function RatingInput({ v, onSave }: { v: number | null; onSave: (n: number | null) => void }) {
  const [n, setN] = useState<number | null>(v);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  const commit = (x: number | null, now?: boolean) => {
    setN(x);
    clearTimeout(t.current);
    if (now) onSave(x); else t.current = setTimeout(() => onSave(x), 400);
  };
  const step = (d: number) => commit(n === null ? 7 : Math.min(10, Math.max(0.5, n + d)));
  const pm = "grid size-9 place-items-center rounded-full text-xl leading-none transition hover:bg-white/15 active:scale-90 disabled:opacity-30";
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.05] px-4 py-3">
      <div>
        <p className="font-semibold">Your rating</p>
        {n !== null
          ? <button onClick={() => commit(null, true)} className="text-xs text-white/50 underline underline-offset-4">Clear</button>
          : <p className="text-xs text-white/50">Tap + to rate</p>}
      </div>
      <div className="flex items-center rounded-full bg-white/10 p-1">
        <button type="button" onClick={() => step(-0.5)} disabled={n !== null && n <= 0.5} aria-label="Lower rating" className={pm}>−</button>
        <span className="flex w-16 items-center justify-center gap-1 text-lg font-bold"><Star className="size-4 text-yellow-300" />{n === null ? "–" : n}</span>
        <button type="button" onClick={() => step(0.5)} disabled={n !== null && n >= 10} aria-label="Raise rating" className={pm}>+</button>
      </div>
    </div>
  );
}


function StatusToggle({ status, inList, onSet }: { status: Status; inList: boolean; onSet: (s: Status) => void }) {
  const opt = (s: Status, label: string, Icon: typeof Heart) => {
    const on = inList && status === s;
    return (
      <button key={s} onClick={() => !on && onSet(s)} aria-pressed={on}
        className={`flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition ${on ? (s === "watchlist" ? "bg-marigold text-ink" : "bg-mint text-ink") : "text-white/75 hover:bg-white/10"}`}>
        <Icon className={`size-4 ${on && s === "watchlist" ? "fill-current" : ""}`} />{label}
      </button>
    );
  };
  return (
    <div className="flex w-full rounded-full border border-white/15 bg-white/[0.06] p-1 sm:w-auto sm:min-w-[300px]">
      {opt("watchlist", "Watchlist", Heart)}{opt("watched", "Watched", CheckIcon)}
    </div>
  );
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="mb-4 font-display text-2xl font-bold">{title}</h2>
      {children}
    </section>
  );
}
const scroller = "-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden";

export function Detail({ m, extra, who, names, slot, space, inList, onBack, onPatch, onEdit, onRemove, onSet, onShuffle, onOpenSimilar }: {
  m: Item; extra: Extra | null; who: Who; names: Record<Who, string>; slot: Slot; space: Space; inList: boolean; onBack: () => void;
  onPatch: (b: object) => void; onEdit: () => void; onRemove: () => void; onSet: (s: Status) => void;
  onShuffle?: () => void; onOpenSimilar: (r: Result) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { source } = useScores();
  useEffect(() => {
    document.body.style.overflow = "hidden";
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[data-overlay]")) onBack(); };
    window.addEventListener("keydown", k);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", k); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { ref.current?.scrollTo({ top: 0 }); }, [m.tmdbId]);

  const bd = m.backdrop ? m.backdrop.replace("/w780/", "/w1280/") : "";
  const meta = [KIND[m.kind], m.year || null, m.duration ? fmtDur(m.duration) : null, m.seasons ? `${m.seasons} season${m.seasons > 1 ? "s" : ""}` : null].filter(Boolean);
  const facts = ([
    [extra?.creditLabel ?? "", extra?.credit ?? ""], ["Release date", extra?.release ? fmtDate(extra.release) : ""],
    ["Language", extra?.language ?? ""], ["Status", extra?.status ?? ""],
  ] as [string, string][]).filter(([l, v]) => l && v);

  return (
    <div ref={ref} className="fixed inset-0 z-50 overflow-y-auto bg-ink">
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between p-3 sm:p-5">
        <button onClick={onBack} className={bar}><BackIcon className="size-4" />Back</button>
        {onShuffle && <button onClick={onShuffle} className={bar}><ShuffleIcon className="size-4" />Another</button>}
      </div>

      {/* // background poster in any app open */}     
      <div className="relative h-[40vh] min-h-[250px] sm:h-[56vh]">
        {bd ? <div className="absolute inset-0 bg-cover bg-top" style={{ backgroundImage: `url(${bd})` }} /> : <div className="absolute inset-0 bg-gradient-to-br from-plum to-ink" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-black/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/20 to-transparent" />
      </div>

      <div className="relative mx-auto -mt-24 max-w-6xl px-4 pb-20 sm:-mt-52 sm:px-8">
        <div className="grid gap-6 md:grid-cols-[260px_1fr] md:gap-10">
          <div className="mx-auto w-44 self-start overflow-hidden rounded-2xl shadow-2xl shadow-black/60 ring-1 ring-white/15 sm:w-52 md:w-full">
            {m.poster ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.poster} alt={`Poster of ${m.title}`} className="aspect-[2/3] w-full object-cover" />
            ) : <div className="grid aspect-[2/3] place-items-center bg-plum font-display text-7xl text-white/20">{m.title[0]}</div>}
          </div>

          <div className="min-w-0 md:pt-24">
            {extra?.tagline && <p className="mb-2 italic text-white/60">{extra.tagline}</p>}
            <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">{m.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/75">
              {meta.map((x, i) => <Fragment key={i}>{i > 0 && <span className="text-white/30">•</span>}<span>{x}</span></Fragment>)}
              <ScoreBadge media={m} tmdb={m.tmdbScore} className="font-semibold text-white" />
              {source === "tmdb" && extra && extra.votes > 0 && <span className="text-white/50">({new Intl.NumberFormat("en", { notation: "compact" }).format(extra.votes)})</span>}
            </div>
            {m.genres.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{m.genres.map((g) => <GenreChip key={g} g={g} />)}</div>}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <StatusToggle status={m.status} inList={inList} onSet={onSet} />
              {extra?.trailer && (
                <a href={extra.trailer} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-medium transition hover:bg-white/10">
                  <PlayIcon className="size-4" />Trailer
                </a>
              )}
              {inList && <button onClick={onEdit} aria-label="Edit details" title="Edit details" className={iconBtn}><PencilIcon className="size-5" /></button>}
              {inList && <button onClick={onRemove} aria-label="Remove from list" title="Remove from list" className={`${iconBtn} text-rose-300 hover:bg-rose-400/10`}><TrashIcon className="size-5" /></button>}
            </div>

            {inList && (
              <div className="mt-5 max-w-md">
                <p className="mb-2 text-sm text-white/60">{m.status === "watched" ? `Watched on ${fmtDate(m.watchedOn)}` : "On our watchlist"}</p>
                <RatingInput key={m.id} v={m.ratings[slot]} onSave={(n) => onPatch({ rating: n })} />
              </div>
            )}
          </div>
        </div>

        {m.overview && (
          <Row title="Overview"><p className="max-w-3xl text-lg leading-relaxed text-white/80">{m.overview}</p></Row>
        )}

        {facts.length > 0 && (
          <dl className={`mt-8 grid grid-cols-2 gap-4 rounded-2xl bg-white/[0.04] p-5 ${({ 1: "sm:grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" } as Record<number, string>)[facts.length]}`}>
            {facts.map(([l, v], i) => (
              <div key={l} className={`min-w-0 ${i === facts.length - 1 && facts.length % 2 === 1 ? "col-span-2 sm:col-span-1" : ""}`}>
                <dt className="text-xs text-white/50">{l}</dt><dd className="mt-1 font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {!extra && <p className="mt-8 text-sm text-white/45">Loading cast, streaming info and more…</p>}

        {extra && extra.cast.length > 0 && (
          <Row title="Cast">
            <div className={scroller}>
              {extra.cast.map((c, i) => (
                <div key={i} className="w-24 shrink-0 text-center">
                  {c.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.photo} alt="" loading="lazy" className="mx-auto size-20 rounded-full object-cover ring-1 ring-white/15" />
                  ) : <div className="mx-auto grid size-20 place-items-center rounded-full bg-plum text-xl text-white/40">{c.name[0]}</div>}
                  <p className="mt-2 truncate text-sm font-medium">{c.name}</p>
                  <p className="truncate text-xs text-white/50">{c.role}</p>
                </div>
              ))}
            </div>
          </Row>
        )}

        {extra && extra.providers.length > 0 && (
          <Row title={`Where to watch in ${extra.region}`}>
            <div className="flex flex-wrap items-center gap-3">
              {extra.providers.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.name} src={p.logo} alt={p.name} title={p.name} className="size-12 rounded-xl ring-1 ring-white/15" />
              ))}
            </div>

            {/* // no need for a link to JustWatch, since we already have the provider links in the extra.providers array */}
            {/* <p className="mt-3 text-xs text-white/40">Streaming data by <a href={extra.providerLink || "https://www.justwatch.com"} target="_blank" rel="noreferrer" className="underline underline-offset-4">JustWatch</a>.</p> */}
          </Row>
        )}

        {extra && extra.similar.length > 0 && (
          <Row title="More like this">
            <div className={scroller}>
              {extra.similar.map((r) => (
                <div key={`${r.mediaType}-${r.tmdbId}`} className="w-32 shrink-0 sm:w-40">
                  <PosterCard poster={r.poster} title={r.title} year={r.year} score={r.score} media={r} onClick={() => onOpenSimilar(r)} />
                </div>
              ))}
            </div>
          </Row>
        )}

        <Row title={space === "mine" ? "Private notes" : "Comments"}><Comments mediaKey={`${m.mediaType}-${m.tmdbId}`} who={who} names={names} space={space} /></Row>
      </div>
    </div>
  );
}
