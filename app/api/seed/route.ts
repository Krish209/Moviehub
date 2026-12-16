/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getUser, MEMBERS } from "@/lib/auth";
import { getItems, saveItems } from "@/lib/db";
import { SEED } from "@/lib/seed";
import { buildItem, tmdb } from "@/lib/tmdb";
import type { Item } from "@/lib/types";

export const maxDuration = 60;

export async function POST() {
  const who = await getUser();
  if (!who || !MEMBERS.includes(who)) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  const list = await getItems();
  const missed: string[] = [];
  const found = await Promise.all(
    SEED.map(async (s) => {
      try {
        const search = (y?: number) =>
          tmdb(`/search/${s.t}`, { query: s.q, ...(y ? { [s.t === "movie" ? "year" : "first_air_date_year"]: y } : {}) });
        let hit = (await search(s.y)).results?.[0];
        if (!hit && s.y) hit = (await search()).results?.[0];
        if (!hit) throw new Error("none");
        return await buildItem(s.t, hit.id, s.status);
      } catch {
        missed.push(s.q);
        return null;
      }
    })
  );
  const seen = new Set(list.map((i) => `${i.mediaType}-${i.tmdbId}`));
  const fresh: Item[] = [];
  for (const it of found) {
    if (!it || seen.has(`${it.mediaType}-${it.tmdbId}`)) continue;
    seen.add(`${it.mediaType}-${it.tmdbId}`);
    fresh.push(it);
  }
  const items = [...list, ...fresh];
  await saveItems(items);
  return NextResponse.json({ items, missed });
}
