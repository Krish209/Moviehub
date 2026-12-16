export type Who = "a" | "b" | "c" | "d"; // who is signed in
export type Slot = "a" | "b"; // which rating column on a title
export type Space = "together" | "mine";
export type Kind = "movie" | "tv" | "anime";
export type Status = "watchlist" | "watched";
export type Item = {
  id: string; tmdbId: number; mediaType: "movie" | "tv"; kind: Kind; status: Status;
  title: string; year: number; poster: string; backdrop: string; genres: string[];
  duration: number; seasons: number; overview: string; tmdbScore: number;
  watchedOn: string; ratings: Record<Slot, number | null>;
};
export type Result = {
  tmdbId: number; mediaType: "movie" | "tv"; title: string; year: number;
  poster: string; overview: string; score: number; anime: boolean;
};
export type Extra = {
  tagline: string; creditLabel: string; credit: string;
  cast: { name: string; role: string; photo: string }[];
  trailer: string; providers: { name: string; logo: string }[]; providerLink: string; region: string;
  similar: Result[]; language: string; release: string; votes: number; status: string;
};
