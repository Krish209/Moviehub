"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";

export type Source = "tmdb" | "imdb";
type Media = { mediaType: "movie" | "tv"; tmdbId: number };
type Ctx = {
  source: Source; error: string;
  score: (m: Media, tmdb: number) => number | string | undefined;
  ensure: (m: Media) => void;
};
const C = createContext<Ctx>({ source: "tmdb", error: "", score: (_, t) => (t > 0 ? t : undefined), ensure: () => {} });
export const useScores = () => useContext(C);
const key = (m: Media) => `${m.mediaType}-${m.tmdbId}`;

export function ScoreProvider({ source, children }: { source: Source; children: React.ReactNode }) {
  const [map, setMap] = useState<Record<string, number | null>>({});
  const [error, setError] = useState("");
  const pending = useRef(new Set<string>());
  const asked = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flush = useCallback(async () => {
    const keys = [...pending.current];
    pending.current.clear();
    for (let i = 0; i < keys.length; i += 20) {
      const chunk = keys.slice(i, i + 20);
      const retry = () => chunk.forEach((k) => asked.current.delete(k));
      try {
        const r = await fetch(`/api/imdb?keys=${chunk.join(",")}`);
        const d = await r.json();
        if (!r.ok) { setError(d.error || "IMDb lookup failed"); retry(); return; }
        if (d.limited) { setError("The OMDb daily limit was reached. IMDb ratings will work again tomorrow."); retry(); }
        else setError("");
        setMap((p) => {
          const next = { ...p, ...d.ratings };
          if (!d.limited) chunk.forEach((k) => { if (!(k in next)) next[k] = null; });
          return next;
        });
      } catch { setError("IMDb lookup failed. Check your connection."); retry(); return; }
    }
  }, []);

  const ensure = useCallback((m: Media) => {
    const k = key(m);
    if (asked.current.has(k)) return;
    asked.current.add(k);
    pending.current.add(k);
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 150);
  }, [flush]);

  const score = (m: Media, tmdb: number) => {
    if (source === "tmdb") return tmdb > 0 ? tmdb : undefined;
    const v = map[key(m)];
    if (v === undefined) return error ? undefined : "…";
    return v ?? undefined;
  };
  return <C.Provider value={{ source, error, score, ensure }}>{children}</C.Provider>;
}

export function ImdbNotice() {
  const { source, error } = useScores();
  if (source !== "imdb" || !error) return null;
  return (
    <div role="alert" className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
      {error}
    </div>
  );
}
