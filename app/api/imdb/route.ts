import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { kvGet, kvSet } from "@/lib/db";
import { tmdb } from "@/lib/tmdb";

export const maxDuration = 30;

// Looks up IMDb ratings through OMDb. TMDB gives the IMDb id, OMDb gives the rating.
// Results are cached in the database so the free OMDb quota (1,000 a day) lasts.
export async function GET(req: Request) {
  if (!(await getUser())) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  const apiKey = process.env.OMDB_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "OMDB_API_KEY is not set, so IMDb ratings can't load." }, { status: 400 });
  const keys = (new URL(req.url).searchParams.get("keys") || "")
    .split(",").filter((k) => /^(movie|tv)-\d+$/.test(k)).slice(0, 24);
  const ratings: Record<string, number | null> = {};
  let limited = false;

  await Promise.all(keys.map(async (k) => {
    const hit = await kvGet<{ r: number | null }>(`imdb:${k}`);
    if (hit) { ratings[k] = hit.r; return; }
    try {
      const [type, id] = k.split("-");
      const ex = await tmdb<{ imdb_id?: string }>(`/${type}/${id}/external_ids`);
      let r: number | null = null;
      if (ex.imdb_id) {
        const o = await (await fetch(`https://www.omdbapi.com/?i=${ex.imdb_id}&apikey=${apiKey}`)).json();
        if (o.Response === "False" && /limit/i.test(o.Error || "")) { limited = true; return; }
        const n = parseFloat(o.imdbRating);
        r = Number.isFinite(n) ? n : null;
      }
      ratings[k] = r;
      await kvSet(`imdb:${k}`, { r }, r === null ? 86400 : 14 * 86400);
    } catch { /* skip this one */ }
  }));
  return NextResponse.json({ ratings, limited });
}
