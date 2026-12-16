/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Extra, Item, Status } from "./types";

const BASE = "https://api.themoviedb.org/3";

export async function tmdb<T = any>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const key = process.env.TMDB_API_KEY || "";
  const u = new URL(BASE + path);
  Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, String(v)));
  const headers: Record<string, string> = {};
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`; // v4 token
  else u.searchParams.set("api_key", key); // v3 key
  const r = await fetch(u, { headers, next: { revalidate: 3600 } });
  if (!r.ok) throw new Error(`TMDB ${r.status}`);
  return r.json();
}

export const img = (p?: string | null, size = "w500") => (p ? `https://image.tmdb.org/t/p/${size}${p}` : "");
const yearOf = (d?: string) => Number((d || "").slice(0, 4)) || 0;
const round = (n?: number) => Math.round((n || 0) * 10) / 10;

const REGION = process.env.WATCH_REGION || "IN";

function mapItem(d: any, mediaType: "movie" | "tv", tmdbId: number, status: Status): Item {
  const gs: any[] = d.genres || [];
  const anime = gs.some((g) => g.id === 16) && d.original_language === "ja";
  return {
    id: crypto.randomUUID(), tmdbId, mediaType, kind: anime ? "anime" : mediaType, status,
    title: d.title || d.name, year: yearOf(d.release_date || d.first_air_date),
    poster: img(d.poster_path), backdrop: img(d.backdrop_path, "w780"), genres: gs.map((g) => g.name),
    duration: mediaType === "movie" ? d.runtime || 0 : d.episode_run_time?.[0] || 0,
    seasons: d.number_of_seasons || 0, overview: d.overview || "", tmdbScore: round(d.vote_average),
    watchedOn: status === "watched" ? new Date().toISOString().slice(0, 10) : "",
    ratings: { a: null, b: null },
  };
}

export async function buildItem(mediaType: "movie" | "tv", tmdbId: number, status: Status): Promise<Item> {
  return mapItem(await tmdb(`/${mediaType}/${tmdbId}`), mediaType, tmdbId, status);
}

export async function getDetails(mediaType: "movie" | "tv", tmdbId: number) {
  const d = await tmdb(`/${mediaType}/${tmdbId}`, { append_to_response: "credits,videos,recommendations,watch/providers" });
  const vids: any[] = (d.videos?.results || []).filter((v: any) => v.site === "YouTube");
  const vid = vids.find((v) => v.type === "Trailer" && v.official) || vids.find((v) => v.type === "Trailer") || vids[0];
  const crew: any[] = d.credits?.crew || [];
  const credit = mediaType === "movie"
    ? crew.filter((c) => c.job === "Director").map((c) => c.name).join(", ")
    : (d.created_by || []).map((c: any) => c.name).join(", ");
  const prov = d["watch/providers"]?.results?.[REGION];
  let language = "";
  try { language = new Intl.DisplayNames(["en"], { type: "language" }).of(d.original_language) || ""; } catch { /* ignore */ }
  const extra: Extra = {
    tagline: d.tagline || "", creditLabel: mediaType === "movie" ? "Directed by" : "Created by", credit,
    cast: (d.credits?.cast || []).slice(0, 12).map((c: any) => ({ name: c.name, role: c.character || "", photo: img(c.profile_path, "w185") })),
    trailer: vid ? `https://www.youtube.com/watch?v=${vid.key}` : "",
    providers: (prov?.flatrate || []).map((p: any) => ({ name: p.provider_name, logo: img(p.logo_path, "w92") })),
    providerLink: prov?.link || "", region: REGION,
    similar: (d.recommendations?.results || []).filter((r: any) => r.poster_path).slice(0, 12).map((r: any) => toResult(r, mediaType)),
    language, release: d.release_date || d.first_air_date || "", votes: d.vote_count || 0, status: d.status || "",
  };
  return { item: mapItem(d, mediaType, tmdbId, "watchlist"), extra };
}

export function toResult(r: any, forced?: "movie" | "tv") {
  return {
    tmdbId: r.id, mediaType: forced || r.media_type, title: r.title || r.name,
    year: yearOf(r.release_date || r.first_air_date), poster: img(r.poster_path),
    overview: r.overview || "", score: round(r.vote_average),
    anime: (r.genre_ids || []).includes(16) && r.original_language === "ja",
  };
}
