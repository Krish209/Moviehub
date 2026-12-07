import { Redis } from "@upstash/redis";
import type { Item } from "./types";

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
export const hasDb = !!redis;
const g = globalThis as unknown as { __items?: Item[] }; // local fallback without a database
const KEY = "library";

export async function getItems(): Promise<Item[]> {
  if (!redis) return g.__items ?? [];
  return (await redis.get<Item[]>(KEY)) ?? [];
}
export async function saveItems(list: Item[]) {
  if (!redis) g.__items = list;
  else await redis.set(KEY, list);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function clean(b: any) {
  const raw = Array.isArray(b.genres) ? b.genres : String(b.genres || "").split(",");
  return {
    title: String(b.title || "").trim().slice(0, 150),
    year: Number(b.year) || 0,
    poster: String(b.poster || "").trim().slice(0, 1000),
    genres: raw.map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 8) as string[],
    duration: Number(b.duration) || 0,
    overview: String(b.overview || "").slice(0, 2000),
  };
}
export const rate = (v: unknown): number | null =>
  v === null || v === undefined || v === "" ? null : Math.min(10, Math.max(0, Number(v) || 0));
