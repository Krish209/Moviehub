"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Extra, Item, Result, Slot, Space, Status, Who } from "@/lib/types";
import { ChevronDown, Heart, Logo, PosterCard, Ratings, SearchIcon, color } from "./Cards";
import ChatBot from "./ChatBot";
import { Detail } from "./Detail";
import { DiscoverDropdown, DiscoverPanel, type SurpriseKind } from "./DiscoverMenu";
import GenreView, { type GKind } from "./GenreView";
import { Editor, Search } from "./Modals";
import { ImdbNotice, ScoreProvider, type Source } from "./ScoreContext";

type Names = Record<Who, string>;
type Tab = "home" | "movie" | "tv" | "anime";
type Ref = { tmdbId: number; mediaType: "movie" | "tv" };
type ListKey = "popular" | "top" | "upcoming";
type Lists = Record<ListKey, Result[] | null>;
type Shuffle = SurpriseKind | null;

const TABS: [Tab, string][] = [["home", "Home"], ["movie", "Movies"], ["tv", "TV Shows"], ["anime", "Anime"]];
const NOUN: Record<Tab, string> = { home: "", movie: " Movies", tv: " TV Shows", anime: " Anime" };
const JSON_H = { "Content-Type": "application/json" };
const GRID = "grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6";
const IDLE_MS = 30 * 60 * 1000; // sign out after 30 minutes without activity
const fmt = (d: string) => (d ? new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Date not set");
const kindTag = (k: string, on: boolean) => (!on ? undefined : k === "tv" ? "TV Show" : k === "anime" ? "Anime" : undefined);
const brand = "bg-gradient-to-r from-marigold to-mint bg-clip-text font-display font-extrabold tracking-tight text-transparent";

function Section({ title, count, action, children }: { title: string; count?: number; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {title}
          {count !== undefined && <span className="ml-2 font-medium text-white/50">({count})</span>}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Stats({ items, slot, solo, names }: { items: Item[]; slot: Slot; solo: boolean; names: Names }) {
  const w = items.filter((i) => i.status === "watched");
  const avg = (k: Slot) => {
    const r = w.map((i) => i.ratings[k]).filter((v): v is number => v !== null);
    return r.length ? (r.reduce((a, b) => a + b, 0) / r.length).toFixed(1) : "–";
  };
  const o: Slot = slot === "a" ? "b" : "a";
  const tiles: [string, string | number][] = solo
    ? [["Watched", w.length], ["On My Watchlist", items.length - w.length], ["My Average Rating", avg(slot)]]
    : [["Watched Together", w.length], ["On the Watchlist", items.length - w.length], ["Your Average Rating", avg(slot)], [`${names[o]}'s Average`, avg(o)]];
  return (
    <div className={`mt-6 grid gap-3 ${solo ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4"}`}>
      {tiles.map(([l, v]) => (
        <div key={l} className="rounded-2xl bg-white/[0.05] px-4 py-3">
          <p className="font-display text-2xl font-bold">{v}</p>
          <p className="truncate text-xs text-white/55">{l}</p>
        </div>
      ))}
    </div>
  );
}

function UserMenu({ who, names, onLogout, showRatings, onToggleRatings, source, onSource }: { who: Who; names: Names; onLogout: () => void; showRatings: boolean; onToggleRatings: () => void; source: Source; onSource: (s: Source) => void }) {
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
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu"
        className={`grid size-9 place-items-center rounded-full text-sm font-bold ring-2 ring-white/20 ${color[who].chip}`}>{names[who][0]}</button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 w-72 pt-2">
          <div className="rounded-2xl border border-white/10 bg-ink/95 p-2 shadow-2xl backdrop-blur-xl">
            <div className="px-3 py-2"><p className="text-xs text-white/50">Signed in as</p><p className="font-semibold">{names[who]}</p></div>
            <button role="switch" aria-checked={showRatings} onClick={onToggleRatings}
              className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-white/10">
              <span>Show ratings</span>
              <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${showRatings ? "bg-mint" : "bg-white/25"}`}>
                <span className={`absolute top-0.5 size-4 rounded-full bg-white transition-all ${showRatings ? "left-[18px]" : "left-0.5"}`} />
              </span>
            </button>
            <div className="flex items-center justify-between gap-3 px-3 py-2">
              <p className="shrink-0 text-sm">Rating source</p>
              <div className="flex w-32 shrink-0 rounded-full bg-white/10 p-0.5 text-xs font-semibold">
                {(["tmdb", "imdb"] as Source[]).map((s) => (
                  <button key={s} onClick={() => onSource(s)} aria-pressed={source === s}
                    className={`flex-1 rounded-full py-1.5 transition ${source === s ? "bg-white text-ink" : "text-white/70 hover:text-white"}`}>{s === "tmdb" ? "TMDB" : "IMDb"}</button>
                ))}
              </div>
            </div>
            <button role="menuitem" onClick={onLogout} className="w-full rounded-xl px-3 py-2 text-left text-sm text-rose-200 hover:bg-white/10">Sign out</button>
          </div>
        </div>
      )}
    </div>
  );
}

const Chevron = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);

function Row({ title, list, have, home, onOpen, onAdd }: {
  title: string; list: Result[] | null; have: Set<string>; home: boolean;
  onOpen: (r: Result) => void; onAdd: (r: Result) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rs = list?.filter((r) => !have.has(`${r.mediaType}-${r.tmdbId}`)) ?? [];
  if (list && !rs.length) return null;
  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: "smooth" });
  const arrow = "grid size-9 place-items-center rounded-full border border-white/15 transition hover:bg-white/10";
  return (
    <Section title={title} action={
      <div className="hidden gap-2 sm:flex">
        <button onClick={() => go(-1)} aria-label="Scroll left" className={arrow}><Chevron d="M15 6l-6 6 6 6" /></button>
        <button onClick={() => go(1)} aria-label="Scroll right" className={arrow}><Chevron d="M9 6l6 6-6 6" /></button>
      </div>
    }>
      <div ref={ref} className="-mx-4 grid snap-x scroll-px-4 auto-cols-[42vw] grid-flow-col grid-rows-2 gap-x-3 gap-y-5 overflow-x-auto px-4 pb-2 pt-1 [scrollbar-width:none] sm:mx-0 sm:scroll-px-1 sm:auto-cols-[11rem] sm:gap-x-4 sm:px-1 [&::-webkit-scrollbar]:hidden">
        {!list && Array.from({ length: 12 }, (_, k) => <div key={k} className="aspect-[2/3] animate-pulse rounded-2xl bg-white/[0.06]" />)}
        {rs.map((r) => (
          <div key={`${r.mediaType}-${r.tmdbId}`} className="snap-start">
            <PosterCard poster={r.poster} title={r.title} year={r.year} score={r.score} media={r} tag={kindTag(r.anime ? "anime" : r.mediaType, home)} onClick={() => onOpen(r)}>
              
              {/* // The "Add to watchlist" button is commented out because it was causing issues with the layout and user experience. It can be re-enabled if needed, but for now, we are focusing on the main functionality of opening items and displaying them in the dashboard. */}
              {/* <button onClick={() => onAdd(r)} className="flex items-center justify-center gap-1.5 rounded-lg border border-white/20 py-1.5 text-sm transition hover:bg-white/10">
                <Heart className="size-4" />Add to watchlist
              </button> */}
            </PosterCard>
          </div>
        ))}
      </div>
    </Section>
  );
}

export default function Dashboard({ initial, initialMine, who, names, dbOk }: { initial: Item[]; initialMine: Item[]; who: Who; names: Names; dbOk: boolean }) {
  const isMember = who === "a" || who === "b";
  const [lib, setLib] = useState<Record<Space, Item[]>>({ together: initial, mine: initialMine });
  const space: Space = isMember ? "together" : "mine"; // the two friends share Together; guests get a private list
  const items = lib[space];
  const setItems = (v: Item[] | ((p: Item[]) => Item[])) =>
    setLib((l) => ({ ...l, [space]: typeof v === "function" ? v(l[space]) : v }));
  const solo = space === "mine";
  const slot: Slot = solo ? "a" : (who as Slot);
  const [tab, setTab] = useState<Tab>("home");
  const [selId, setSelId] = useState<string | null>(null);
  const [preview, setPreview] = useState<Item | null>(null);
  const [extra, setExtra] = useState<Extra | null>(null);
  const [shuffle, setShuffle] = useState<Shuffle>(null);
  const [editing, setEditing] = useState(false);
  const [searching, setSearching] = useState(false);
  const [lists, setLists] = useState<Lists>({ popular: null, top: null, upcoming: null });
  const [showAll, setShowAll] = useState(false);
  const [showAllWl, setShowAllWl] = useState(false);
  const [busy, setBusy] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [mDisc, setMDisc] = useState(false);
  const [genre, setGenre] = useState<string | null>(null);
  const [showRatings, setShowRatings] = useState(true);
  const [source, setSource] = useState<Source>("tmdb");
  const [gKind, setGKind] = useState<GKind>("movie");
  const req = useRef(0);
  const router = useRouter();

  async function call(url: string, init?: RequestInit) {
    const res = await fetch(url, init);
    if (res.status === 401) { router.refresh(); return { ok: false, d: { error: "Your session ended. Please sign in again." } }; }
    return { ok: res.ok, d: await res.json() };
  }
  async function logout() {
    await fetch("/api/auth", { method: "DELETE" });
    router.refresh();
  }

  // The detail page gets its own history entry, so the phone's back button closes it.
  function clearDetail() { req.current++; setSelId(null); setPreview(null); setExtra(null); setEditing(false); setShuffle(null); }
  function pushDetail() { if (!history.state?.detail) history.pushState({ detail: 1 }, ""); }
  function closeDetail() { if (history.state?.detail) history.back(); else clearDetail(); }
  useEffect(() => {
    window.addEventListener("popstate", clearDetail);
    return () => window.removeEventListener("popstate", clearDetail);
  }, []);

  useEffect(() => { // sign out after 30 minutes of inactivity
    let t: ReturnType<typeof setTimeout>;
    const reset = () => { clearTimeout(t); t = setTimeout(logout, IDLE_MS); };
    const ev = ["pointerdown", "keydown", "scroll", "touchstart"];
    ev.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => { clearTimeout(t); ev.forEach((e) => window.removeEventListener(e, reset)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { // remember the toggle on this device (default: visible)
    try {
      if (localStorage.getItem("df-show-ratings") === "0") setShowRatings(false);
      if (localStorage.getItem("df-rating-source") === "imdb") setSource("imdb");
    } catch { /* ignore */ }
  }, []);
  function changeSource(s: Source) {
    setSource(s);
    try { localStorage.setItem("df-rating-source", s); } catch { /* ignore */ }
  }
  function toggleRatings() {
    setShowRatings((v) => {
      try { localStorage.setItem("df-show-ratings", v ? "0" : "1"); } catch { /* ignore */ }
      return !v;
    });
  }

  useEffect(() => {
    const s = () => setScrolled(window.scrollY > 8);
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(el.tagName)) { e.preventDefault(); setSearching(true); }
    };
    s();
    window.addEventListener("scroll", s, { passive: true });
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("scroll", s); window.removeEventListener("keydown", k); };
  }, []);

  useEffect(() => {
    let live = true;
    setLists({ popular: null, top: null, upcoming: null });
    setShowAll(false);
    setShowAllWl(false);
    (["popular", "top", "upcoming"] as ListKey[]).forEach((k) =>
      fetch(`/api/tmdb?tab=${tab}&list=${k}`).then((r) => r.json())
        .then((d) => live && setLists((p) => ({ ...p, [k]: d.results ?? [] })))
        .catch(() => live && setLists((p) => ({ ...p, [k]: [] })))
    );
    return () => { live = false; };
  }, [tab]);

  const inTab = items.filter((i) => tab === "home" || i.kind === tab);
  const watchlist = inTab.filter((i) => i.status === "watchlist");
  const watched = inTab.filter((i) => i.status === "watched").sort((x, y) => y.watchedOn.localeCompare(x.watchedOn));
  const have = new Set(items.map((i) => `${i.mediaType}-${i.tmdbId}`));
  const cur = items.find((i) => i.id === selId) ?? null;
  const shown = cur ?? preview;
  const home = tab === "home";
  const pick = (k: Tab) => { setTab(k); setGenre(null); setMenu(false); window.scrollTo({ top: 0 }); };

  async function add(r: Ref, status: Status): Promise<Item | null> {
    const { ok, d } = await call("/api/items", { method: "POST", headers: JSON_H, body: JSON.stringify({ tmdbId: r.tmdbId, mediaType: r.mediaType, status, space }) });
    if (ok) { setItems((p) => [d, ...p]); return d; }
    alert(d.error);
    return null;
  }
  async function patch(id: string, body: object) {
    const { ok, d } = await call(`/api/items/${id}`, { method: "PATCH", headers: JSON_H, body: JSON.stringify({ ...body, space }) });
    if (ok) { setItems((p) => p.map((x) => (x.id === id ? d : x))); setEditing(false); } else alert(d.error);
  }
  async function remove(id: string) {
    if (!confirm("Remove this from the ledger?")) return;
    await call(`/api/items/${id}?space=${space}`, { method: "DELETE" });
    setItems((p) => p.filter((x) => x.id !== id));
    closeDetail();
  }
  async function seed() {
    setBusy(true);
    const { ok, d } = await call("/api/seed", { method: "POST" });
    if (ok) { setItems(d.items); if (d.missed.length) alert(`Couldn't find: ${d.missed.join(", ")}. Add them with Search.`); }
    else alert(d.error || "Import failed");
    setBusy(false);
  }

  async function openItem(it: Item, sh: Shuffle = null) {
    const my = ++req.current;
    pushDetail(); setPreview(null); setExtra(null); setEditing(false); setSelId(it.id); setShuffle(sh);
    const { ok, d } = await call(`/api/tmdb?type=${it.mediaType}&id=${it.tmdbId}`);
    if (ok && my === req.current) setExtra(d.extra);
  }
  async function openPreview(r: Result, sh: Shuffle = null) {
    const my = ++req.current;
    pushDetail(); setSelId(null); setExtra(null); setEditing(false); setShuffle(sh);
    setPreview({ id: "", tmdbId: r.tmdbId, mediaType: r.mediaType, kind: r.anime ? "anime" : r.mediaType, status: "watchlist", title: r.title,
      year: r.year, poster: r.poster, backdrop: "", genres: [], duration: 0, seasons: 0, overview: r.overview, tmdbScore: r.score, watchedOn: "", ratings: { a: null, b: null } });
    const { ok, d } = await call(`/api/tmdb?type=${r.mediaType}&id=${r.tmdbId}`);
    if (ok && my === req.current) { setExtra(d.extra); setPreview(d.item); }
  }
  const openResult = (r: Result) => {
    const it = items.find((i) => i.tmdbId === r.tmdbId && i.mediaType === r.mediaType);
    return it ? openItem(it) : openPreview(r);
  };

  async function surprise(k: SurpriseKind) {
    setMenu(false);
    if (k === "list") {
      const wl = items.filter((i) => i.status === "watchlist" && i.id !== selId);
      if (!wl.length) return alert("Your watchlist has nothing else to pick from.");
      return openItem(wl[Math.floor(Math.random() * wl.length)], "list");
    }
    const { ok, d } = await call(`/api/tmdb?random=${k}`);
    if (!ok) return alert(d.error);
    const pool = (d.results as Result[]).filter((r) => !have.has(`${r.mediaType}-${r.tmdbId}`) && r.tmdbId !== preview?.tmdbId);
    if (!pool.length) return alert("Nothing new to suggest right now. Try again.");
    openPreview(pool[Math.floor(Math.random() * pool.length)], k);
  }
  function openGenre(name: string) {
    setGenre(name); setMenu(false);
    setGKind(tab === "tv" ? "tv" : tab === "anime" ? "anime" : "movie");
    window.scrollTo({ top: 0 });
  }

  const title = (k: ListKey) =>
    k === "popular" ? `Trending${NOUN[tab]}` : k === "top" ? `Top Rated${NOUN[tab]}` : `Upcoming${NOUN[tab]}`;

  return (
    <ScoreProvider source={source}>
      <header className={`sticky top-0 z-40 border-b transition-colors duration-300 ${scrolled || menu ? "border-white/10 bg-ink/60 shadow-lg shadow-black/20 backdrop-blur-xl" : "border-transparent bg-ink"}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-8 lg:py-5">
          <div className="flex items-center gap-4">
            <button onClick={() => pick("home")} className="flex items-center gap-2.5 text-left" aria-label="SharedScreens home">
              <Logo className="size-8 lg:size-9" />
              <span className={`text-xl lg:text-2xl ${brand}`}>SharedScreens</span>
            </button>
          </div>
          <nav aria-label="Sections" className="hidden items-center gap-1 lg:flex">
            {TABS.map(([k, n]) => (
              <button key={k} onClick={() => pick(k)} aria-current={tab === k && !genre ? "page" : undefined}
                className={`whitespace-nowrap rounded-full px-5 py-2 text-sm font-medium transition ${tab === k && !genre ? "bg-white text-ink" : "text-white/70 hover:bg-white/10"}`}>{n}</button>
            ))}
            <DiscoverDropdown onSurprise={surprise} onGenre={openGenre} />
          </nav>
          <div className="flex items-center justify-end gap-2.5">
            <button onClick={() => setSearching(true)} aria-label="Search"
              className="flex size-9 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.06] text-sm text-white/60 transition hover:bg-white/10 lg:h-10 lg:w-60 lg:justify-start lg:px-4">
              <SearchIcon className="size-4" />
              <span className="hidden lg:inline">Search titles</span>
              <kbd className="ml-auto hidden rounded bg-white/10 px-1.5 text-xs lg:inline">/</kbd>
            </button>
            <UserMenu who={who} names={names} onLogout={logout} showRatings={showRatings} onToggleRatings={toggleRatings} source={source} onSource={changeSource} />
            <button onClick={() => setMenu((o) => !o)} aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu}
              className="grid size-9 place-items-center rounded-full border border-white/15 bg-white/[0.06] transition hover:bg-white/10 lg:hidden">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d={menu ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
              </svg>
            </button>
          </div>
        </div>
        {menu && (
          <nav aria-label="Sections" className="absolute inset-x-0 top-full flex max-h-[80dvh] flex-col gap-1 overflow-y-auto border-b border-white/10 bg-ink/95 px-4 pb-4 pt-2 shadow-2xl backdrop-blur-xl lg:hidden">
            {TABS.map(([k, n]) => (
              <button key={k} onClick={() => pick(k)} aria-current={tab === k && !genre ? "page" : undefined}
                className={`w-full rounded-xl px-4 py-3 text-left font-medium transition ${tab === k && !genre ? "bg-white text-ink" : "text-white/80 hover:bg-white/10"}`}>{n}</button>
            ))}
            <button onClick={() => setMDisc((o) => !o)} aria-expanded={mDisc} className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left font-medium text-white/80 hover:bg-white/10">
              Discover <ChevronDown className={`size-4 transition ${mDisc ? "rotate-180" : ""}`} />
            </button>
            {mDisc && <div className="px-2 pb-2 pt-1"><DiscoverPanel onSurprise={surprise} onGenre={openGenre} /></div>}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-2 sm:px-6 lg:px-8">
        {!dbOk && (
          <div role="alert" className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
            The database is not connected, so changes will not be saved. Add Upstash Redis in Vercel (see README).
          </div>
        )}
        <ImdbNotice />
        {items.length === 0 && !solo && (
          <div className="mt-10 rounded-3xl border border-dashed border-white/20 p-8 text-center">
            <p className="font-display text-2xl font-bold">Your ledger is empty</p>
            <p className="mx-auto mt-2 max-w-md text-white/60">Load the movies you already watched and the ones you plan to watch, or use Search to add your own.</p>
            <button onClick={seed} disabled={busy} className="mt-5 rounded-xl bg-marigold px-6 py-3 font-semibold text-ink hover:brightness-110 disabled:opacity-60">
              {busy ? "Importing, this takes a few seconds…" : "Import our starter list"}
            </button>
          </div>
        )}

        {genre ? (
          <GenreView name={genre} kind={gKind} setKind={setGKind} have={have} onBack={() => setGenre(null)} onOpen={openResult} onAdd={(r) => add(r, "watchlist")} />
        ) : (
          <>
            {home && showRatings && items.length > 0 && <Stats items={items} slot={slot} solo={solo} names={names} />}

            <Section title="Watchlist" count={watchlist.length}>
              {watchlist.length ? (
                <>
                  <div className={GRID}>
                    {(showAllWl ? watchlist : watchlist.slice(0, 12)).map((m) => (
                      <PosterCard key={m.id} poster={m.poster} title={m.title} year={m.year} score={m.tmdbScore} media={m} tag={kindTag(m.kind, home)} onClick={() => openItem(m)} />
                    ))}
                  </div>
                  {watchlist.length > 12 && (
                    <button onClick={() => setShowAllWl(!showAllWl)} className="mt-6 rounded-xl border border-white/15 px-5 py-2.5 text-sm hover:bg-white/10">
                      {showAllWl ? "Show Fewer" : `Show All ${watchlist.length}`}
                    </button>
                  )}
                </>
              ) : <p className="text-white/55">Nothing queued. Tap the heart on a suggestion below, or use Discover → Surprise me.</p>}
            </Section>

            <Section title="Already Watched" count={watched.length}>
              {watched.length ? (
                <>
                  <div className={GRID}>
                    {(showAll ? watched : watched.slice(0, 12)).map((m) => (
                      <PosterCard key={m.id} poster={m.poster} title={m.title} year={m.year} score={m.tmdbScore} media={m} tag={kindTag(m.kind, home)} onClick={() => openItem(m)}>
                        {showRatings && <Ratings m={m} slot={slot} solo={solo} names={names} />}
                      </PosterCard>
                    ))}
                  </div>
                  {watched.length > 12 && (
                    <button onClick={() => setShowAll(!showAll)} className="mt-6 rounded-xl border border-white/15 px-5 py-2.5 text-sm hover:bg-white/10">
                      {showAll ? "Show Fewer" : `Show All ${watched.length}`}
                    </button>
                  )}
                </>
              ) : <p className="text-white/55">Nothing watched here yet.</p>}
            </Section>

            {(["popular", "top", "upcoming"] as ListKey[]).map((k) => (
              <Row key={k} title={title(k)} list={lists[k]} have={have} home={home} onOpen={openResult} onAdd={(r) => add(r, "watchlist")} />
            ))}
          </>
        )}
      </main>

      <footer className="border-t border-white/10 px-4 py-8 text-center text-sm text-white/55">
        <p className="inline-flex items-center gap-1.5">Made with <Heart className="size-4 fill-rose-400 text-rose-400" /> lots of love for our movie nights.</p>
        <p className="mt-1">© {new Date().getFullYear()} SharedScreens. All rights reserved.</p>
        <p className="mx-auto mt-3 max-w-md text-xs text-white/40">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      </footer>

      {shown && (
        <Detail m={shown} extra={extra} who={who} names={names} slot={slot} space={space} inList={!!cur} onBack={closeDetail}
          onPatch={(b) => patch(shown.id, b)} onEdit={() => setEditing(true)} onRemove={() => remove(shown.id)}
          onSet={async (s) => {
            if (cur) return patch(cur.id, { status: s });
            const it = await add(shown, s);
            if (it) { setPreview(null); setSelId(it.id); }
          }}
          onShuffle={shuffle ? () => surprise(shuffle) : undefined} onOpenSimilar={openResult} />
      )}
      {cur && editing && <Editor m={cur} onClose={() => setEditing(false)} onSave={(b) => patch(cur.id, b)} />}
      {searching && <Search have={have} onClose={() => setSearching(false)} onAdd={add} onOpen={(r) => { setSearching(false); openResult(r); }} />}
      <ChatBot onOpen={openResult} space={space} />
    </ScoreProvider>
  );
}
