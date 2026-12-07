/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Item, Status } from "./types";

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

export async function buildItem(mediaType: "movie" | "tv", tmdbId: number, status: Status): Promise<Item> {
  const d = await tmdb(`/${mediaType}/${tmdbId}`);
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

export function toResult(r: any, forced?: "movie" | "tv") {
  return {
    tmdbId: r.id, mediaType: forced || r.media_type, title: r.title || r.name,
    year: yearOf(r.release_date || r.first_air_date), poster: img(r.poster_path),
    overview: r.overview || "", score: round(r.vote_average),
    anime: (r.genre_ids || []).includes(16) && r.original_language === "ja",
  };
}
