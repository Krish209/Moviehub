import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { getItems, saveItems } from "@/lib/db";
import { buildItem } from "@/lib/tmdb";

export async function POST(req: Request) {
  if (!(await getUser())) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  const b = await req.json();
  const mt = b.mediaType === "tv" ? "tv" : "movie";
  const id = Number(b.tmdbId);
  const status = b.status === "watched" ? "watched" : "watchlist";
  const list = await getItems();
  if (list.some((i) => i.tmdbId === id && i.mediaType === mt))
    return NextResponse.json({ error: "Already in your list" }, { status: 409 });
  try {
    const item = await buildItem(mt, id, status);
    await saveItems([item, ...list]);
    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "TMDB request failed. Check TMDB_API_KEY." }, { status: 502 });
  }
}
