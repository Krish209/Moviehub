export type Who = "a" | "b";
export type Kind = "movie" | "tv" | "anime";
export type Status = "watchlist" | "watched";
export type Item = {
  id: string; tmdbId: number; mediaType: "movie" | "tv"; kind: Kind; status: Status;
  title: string; year: number; poster: string; backdrop: string; genres: string[];
  duration: number; seasons: number; overview: string; tmdbScore: number;
  watchedOn: string; ratings: Record<Who, number | null>;
};
export type Result = {
  tmdbId: number; mediaType: "movie" | "tv"; title: string; year: number;
  poster: string; overview: string; score: number; anime: boolean;
};
