/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { GENRES } from "@/lib/genres";
import { getDetails, tmdb, toResult } from "@/lib/tmdb";

const today = () => new Date().toISOString().slice(0, 10);
const ANIME = { with_genres: 16, with_original_language: "ja" };
const tag = (rs: any[], t: "movie" | "tv") => rs.map((r) => ({ ...r, media_type: t }));
function mix(a: any[], b: any[]) {
  const out: any[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); }
  return out;
}

async function lists(tab: string, kind: string, page: number): Promise<{ raw: any[]; forced?: "movie" | "tv" }> {
  const T = (p: string, q: Record<string, string | number> = {}) => tmdb(p, { ...q, page });
  const up = { sort_by: "popularity.desc" };
  if (tab === "home") {
    if (kind === "popular") return { raw: (await T("/trending/all/week")).results };
    const [m, t] = await Promise.all(
      kind === "top"
        ? [T("/movie/top_rated"), T("/tv/top_rated")]
        : [T("/discover/movie", { ...up, "primary_release_date.gte": today() }), T("/discover/tv", { ...up, "first_air_date.gte": today() })]
    );
    return { raw: mix(tag(m.results, "movie"), tag(t.results, "tv")) };
  }
  if (tab === "movie") {
    const p = kind === "popular" ? "/movie/popular" : kind === "top" ? "/movie/top_rated" : "/discover/movie";
    return { raw: (await T(p, kind === "upcoming" ? { ...up, "primary_release_date.gte": today() } : {})).results, forced: "movie" };
  }
  if (tab === "tv") {
    const p = kind === "popular" ? "/tv/popular" : kind === "top" ? "/tv/top_rated" : "/discover/tv";
    return { raw: (await T(p, kind === "upcoming" ? { ...up, "first_air_date.gte": today() } : {})).results, forced: "tv" };
  }
  const params =
    kind === "top" ? { ...ANIME, sort_by: "vote_average.desc", "vote_count.gte": 300 }
    : kind === "upcoming" ? { ...ANIME, ...up, "first_air_date.gte": today() }
    : { ...ANIME, ...up };
  return { raw: (await T("/discover/tv", params)).results, forced: "tv" };
}

export async function GET(req: Request) {
  if (!(await getUser())) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  const sp = new URL(req.url).searchParams;
  try {
    const id = Number(sp.get("id"));
    if (id) { // full details for the detail page
      const { item, extra } = await getDetails(sp.get("type") === "tv" ? "tv" : "movie", id);
      return NextResponse.json({ item: { ...item, id: "", watchedOn: "" }, extra });
    }
    const gname = sp.get("genre");
    if (gname) {
      const g = GENRES.find((x) => x.name === gname);
      const kind = sp.get("kind") || "movie";
      const gid = kind === "movie" ? g?.movie : g?.tv;
      if (!g || !gid) return NextResponse.json({ results: [], hasMore: false, unavailable: true });
      const base = { sort_by: "popularity.desc", "vote_count.gte": kind === "anime" ? 50 : 100, page: Number(sp.get("page")) || 1 };
      const d = kind === "movie" ? await tmdb("/discover/movie", { ...base, with_genres: gid })
        : kind === "tv" ? await tmdb("/discover/tv", { ...base, with_genres: gid })
        : await tmdb("/discover/tv", { ...base, ...ANIME, with_genres: gid === 16 ? "16" : `16,${gid}` });
      return NextResponse.json({
        results: d.results.filter((x: any) => x.poster_path).map((x: any) => toResult(x, kind === "movie" ? "movie" : "tv")),
        hasMore: d.page < d.total_pages && d.page < 20,
      });
    }
    const rk = sp.get("random");
    if (rk) {
      const p = { sort_by: "popularity.desc", "vote_count.gte": rk === "anime" ? 200 : 500, "vote_average.gte": rk === "anime" ? 7 : 6.5, ...(rk === "anime" ? ANIME : {}) };
      const path = rk === "movie" ? "/discover/movie" : "/discover/tv";
      let d = await tmdb(path, { ...p, page: 1 + Math.floor(Math.random() * 12) });
      if (!d.results?.length) d = await tmdb(path, p);
      return NextResponse.json({ results: d.results.filter((x: any) => x.poster_path).map((x: any) => toResult(x, rk === "movie" ? "movie" : "tv")) });
    }
    const q = sp.get("q")?.trim();
    if (q) {
      const raw = (await tmdb("/search/multi", { query: q, include_adult: "false" })).results as any[];
      return NextResponse.json({ results: raw.filter((r) => r.media_type === "movie" || r.media_type === "tv").map((r) => toResult(r)) });
    }
    const tabName = sp.get("tab") || "home";
    const kindName = sp.get("list") || "popular";
    const [p1, p2] = await Promise.all([
      lists(tabName, kindName, 1),
      lists(tabName, kindName, 2).catch(() => ({ raw: [] as any[], forced: undefined })),
    ]);
    const forced = p1.forced;
    const seen = new Set<string>();
    const results = [...p1.raw, ...p2.raw]
      .filter((r) => r.poster_path && (forced || r.media_type === "movie" || r.media_type === "tv"))
      .map((r) => toResult(r, forced))
      .filter((r) => { const k = `${r.mediaType}-${r.tmdbId}`; if (seen.has(k)) return false; seen.add(k); return true; });
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "TMDB request failed. Check TMDB_API_KEY." }, { status: 502 });
  }
}
