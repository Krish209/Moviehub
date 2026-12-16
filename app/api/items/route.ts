import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { getItems, saveItems } from "@/lib/db";
import { resolveSpace } from "@/lib/space";
import { buildItem } from "@/lib/tmdb";

export async function POST(req: Request) {
  const who = await getUser();
  if (!who) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  const b = await req.json();
  const sp = resolveSpace(b.space, who);
  if (!sp) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const mt = b.mediaType === "tv" ? "tv" : "movie";
  const id = Number(b.tmdbId);
  const status = b.status === "watched" ? "watched" : "watchlist";
  const list = await getItems(sp.libKey);
  if (list.some((i) => i.tmdbId === id && i.mediaType === mt))
    return NextResponse.json({ error: "Already in that list" }, { status: 409 });
  try {
    const item = await buildItem(mt, id, status);
    await saveItems([item, ...list], sp.libKey);
    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "TMDB request failed. Check TMDB_API_KEY." }, { status: 502 });
  }
}
