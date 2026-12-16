import { Redis } from "@upstash/redis";
import type { Item } from "./types";

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
export const hasDb = !!redis;

export async function getItems(key = "library"): Promise<Item[]> {
  return (await kvGet<Item[]>(key)) ?? [];
}
export async function saveItems(list: Item[], key = "library") {
  await kvSet(key, list);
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

// Generic key-value helpers (comments, IMDb cache). Memory fallback when no database is connected.
const kvMem = ((globalThis as unknown as { __kv?: Map<string, unknown> }).__kv ??= new Map<string, unknown>());
export async function kvGet<T>(k: string): Promise<T | null> {
  if (!redis) return (kvMem.get(k) as T | undefined) ?? null;
  return (await redis.get<T>(k)) ?? null;
}
export async function kvSet(k: string, v: unknown, ex?: number) {
  if (!redis) { kvMem.set(k, v); return; }
  if (ex) await redis.set(k, v, { ex }); else await redis.set(k, v);
}
