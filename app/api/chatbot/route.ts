/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getUser, names } from "@/lib/auth";
import { resolveSpace } from "@/lib/space";
import { getItems } from "@/lib/db";
import { GENRES } from "@/lib/genres";
import { tmdb, toResult } from "@/lib/tmdb";
import type { Item, Result, Who } from "@/lib/types";

export const maxDuration = 30;
type Turn = { role: "user" | "bot"; text: string };
const ALIAS: Record<string, string> = { "sci-fi": "Science Fiction", scifi: "Science Fiction", "science fiction": "Science Fiction", romantic: "Romance", scary: "Horror", funny: "Comedy", animated: "Animation", cartoon: "Animation" };
const toPick = (i: Item): Result => ({ tmdbId: i.tmdbId, mediaType: i.mediaType, title: i.title, year: i.year, poster: i.poster, overview: i.overview, score: i.tmdbScore, anime: i.kind === "anime" });
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

// With an Anthropic key the bot chats freely and knows your history. Titles written as **Title (Year)** become clickable cards.
async function askClaude(message: string, history: Turn[], library: Item[], solo: Who | null): Promise<{ reply: string; picks: Result[] } | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const watched = library.filter((i) => i.status === "watched").slice(0, 60)
    .map((i) => (solo ? `${i.title} (${i.year}) rated ${i.ratings.a ?? "-"}` : `${i.title} (${i.year}) ${names.a}:${i.ratings.a ?? "-"} ${names.b}:${i.ratings.b ?? "-"}`)).join("; ");
  const wl = library.filter((i) => i.status === "watchlist").map((i) => i.title).join("; ");
  const who = solo ? `${names[solo]}, who keeps a private list` : `two friends, ${names.a} and ${names.b}`;
  const system = `You are Reel Buddy, the friendly assistant inside SharedScreens, a movie ledger used by ${who}. Recommend movies, TV shows and anime, answer questions about them and help pick what to watch. Keep replies under 120 words, warm and plain, with no headings. Write every title as **Title (Year)**. Never recommend something already watched. Already watched with ratings out of 10: ${watched || "nothing yet"}. Watchlist: ${wl || "empty"}.`;
  const msgs: { role: "user" | "assistant"; content: string }[] = [];
  for (const t of [...history, { role: "user" as const, text: message }]) {
    const role = t.role === "user" ? "user" : "assistant";
    if (!msgs.length && role !== "user") continue;
    if (msgs.at(-1)?.role === role) msgs[msgs.length - 1].content += "\n" + t.text;
    else msgs.push({ role, content: t.text });
  }
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.CHATBOT_MODEL || "claude-sonnet-4-6", max_tokens: 500, system, messages: msgs }),
    });
    if (!r.ok) return null;
    const d = await r.json();
    const reply: string = (d.content || []).map((b: any) => b.text || "").join("").trim();
    if (!reply) return null;
    const titles = [...reply.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1].replace(/\s*\((\d{4})\)\s*$/, "").trim()).slice(0, 4);
    const found = await Promise.all(titles.map(async (q) => {
      try { const s = await tmdb("/search/multi", { query: q }); const h = (s.results as any[]).find((x) => (x.media_type === "movie" || x.media_type === "tv") && x.poster_path); return h ? toResult(h) : null; }
      catch { return null; }
    }));
    return { reply, picks: found.filter((x): x is Result => !!x) };
  } catch { return null; }
}

// No AI key: still useful. Genre and "what should we watch" questions use TMDB and your own lists.
async function ruleBot(message: string, library: Item[]): Promise<{ reply: string; picks: Result[] }> {
  const m = message.toLowerCase();
  const have = new Set(library.map((i) => `${i.mediaType}-${i.tmdbId}`));
  const wl = library.filter((i) => i.status === "watchlist");
  if (wl.length && /watchlist|up next|tonight|pick for us|what should we watch/.test(m))
    return { reply: "Here are a few from your own watchlist. Pick one for tonight:", picks: shuffle(wl).slice(0, 4).map(toPick) };

  const gName = Object.entries(ALIAS).find(([a]) => m.includes(a))?.[1] ?? GENRES.find((g) => m.includes(g.name.toLowerCase()))?.name;
  const anime = /anime/.test(m);
  const tv = /\b(tv|series|shows?)\b/.test(m);
  if (gName || anime || /recommend|suggest|something|best|top|popular|good|new/.test(m)) {
    const g = GENRES.find((x) => x.name === gName);
    const type = anime || tv ? "tv" : "movie";
    const gid = anime ? (g?.tv ? `16,${g.tv}` : "16") : type === "movie" ? g?.movie : g?.tv;
    const params: Record<string, string | number> = { sort_by: "popularity.desc", "vote_count.gte": 300, "vote_average.gte": 6.5, page: 1 + Math.floor(Math.random() * 3) };
    if (gid) params.with_genres = gid;
    if (anime) params.with_original_language = "ja";
    const d = await tmdb(`/discover/${type}`, params);
    const picks = shuffle((d.results as any[]).filter((x) => x.poster_path && !have.has(`${type}-${x.id}`))).slice(0, 5).map((x) => toResult(x, type));
    if (picks.length) return { reply: `Here are some ${gName ? gName.toLowerCase() + " " : ""}${anime ? "anime" : tv ? "shows" : "movies"} you haven't watched yet:`, picks };
  }
  const s = await tmdb("/search/multi", { query: message.replace(/^(tell me about|what is|what's|who is)\s+/i, "") });
  const hits = (s.results as any[]).filter((x) => (x.media_type === "movie" || x.media_type === "tv") && x.poster_path);
  if (!hits.length) return { reply: "I couldn't find that. Try a title, a genre, or ask what to watch tonight.", picks: [] };
  const first = toResult(hits[0]);
  return { reply: `${first.title}${first.year ? ` (${first.year})` : ""}: ${first.overview.slice(0, 220)}${first.overview.length > 220 ? "…" : ""}`, picks: hits.slice(0, 4).map((x) => toResult(x)) };
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const sp = resolveSpace(b.space, user);
  if (!sp) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const message = String(b.message || "").trim().slice(0, 500);
  if (!message) return NextResponse.json({ error: "Say something first." }, { status: 400 });
  const history: Turn[] = Array.isArray(b.history)
    ? b.history.slice(-8).map((t: any) => ({ role: t.role === "user" ? "user" : "bot", text: String(t.text || "").slice(0, 1000) })) : [];
  try {
    const library = await getItems(sp.libKey);
    const out = (await askClaude(message, history, library, sp.id === "together" ? null : user)) ?? (await ruleBot(message, library));
    return NextResponse.json(out);
  } catch {
    return NextResponse.json({ error: "I couldn't look that up. Check the TMDB key and try again." }, { status: 502 });
  }
}
