/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { buildItem, tmdb, toResult } from "@/lib/tmdb";

const today = () => new Date().toISOString().slice(0, 10);
const ANIME = { with_genres: 16, with_original_language: "ja" };
const tag = (rs: any[], t: "movie" | "tv") => rs.map((r) => ({ ...r, media_type: t }));
function mix(a: any[], b: any[]) {
  const out: any[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); }
  return out;
}

async function lists(tab: string, kind: string): Promise<{ raw: any[]; forced?: "movie" | "tv" }> {
  const up = { sort_by: "popularity.desc" };
  if (tab === "home") {
    if (kind === "popular") return { raw: (await tmdb("/trending/all/week")).results };
    const [m, t] = await Promise.all(
      kind === "top"
        ? [tmdb("/movie/top_rated"), tmdb("/tv/top_rated")]
        : [tmdb("/discover/movie", { ...up, "primary_release_date.gte": today() }), tmdb("/discover/tv", { ...up, "first_air_date.gte": today() })]
    );
    return { raw: mix(tag(m.results, "movie"), tag(t.results, "tv")) };
  }
  if (tab === "movie") {
    const p = kind === "popular" ? "/movie/popular" : kind === "top" ? "/movie/top_rated" : "/discover/movie";
    return { raw: (await tmdb(p, kind === "upcoming" ? { ...up, "primary_release_date.gte": today() } : {})).results, forced: "movie" };
  }
  if (tab === "tv") {
    const p = kind === "popular" ? "/tv/popular" : kind === "top" ? "/tv/top_rated" : "/discover/tv";
    return { raw: (await tmdb(p, kind === "upcoming" ? { ...up, "first_air_date.gte": today() } : {})).results, forced: "tv" };
  }
  const params =
    kind === "top" ? { ...ANIME, sort_by: "vote_average.desc", "vote_count.gte": 300 }
    : kind === "upcoming" ? { ...ANIME, ...up, "first_air_date.gte": today() }
    : { ...ANIME, ...up };
  return { raw: (await tmdb("/discover/tv", params)).results, forced: "tv" };
}

export async function GET(req: Request) {
  if (!(await getUser())) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  const sp = new URL(req.url).searchParams;
  try {
    const id = Number(sp.get("id"));
    if (id) { // full details for the preview window
      const item = await buildItem(sp.get("type") === "tv" ? "tv" : "movie", id, "watchlist");
      return NextResponse.json({ ...item, id: "", watchedOn: "" });
    }
    const q = sp.get("q")?.trim();
    if (q) {
      const raw = (await tmdb("/search/multi", { query: q, include_adult: "false" })).results as any[];
      return NextResponse.json({ results: raw.filter((r) => r.media_type === "movie" || r.media_type === "tv").map((r) => toResult(r)) });
    }
    const { raw, forced } = await lists(sp.get("tab") || "home", sp.get("list") || "popular");
    const results = raw
      .filter((r) => r.poster_path && (forced || r.media_type === "movie" || r.media_type === "tv"))
      .map((r) => toResult(r, forced));
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "TMDB request failed. Check TMDB_API_KEY." }, { status: 502 });
  }
}
