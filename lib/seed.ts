import type { Status } from "./types";
type S = { q: string; t: "movie" | "tv"; y?: number; status: Status };
const w = (q: string, y?: number): S => ({ q, t: "movie", y, status: "watchlist" });
const d = (q: string, y?: number, t: "movie" | "tv" = "movie"): S => ({ q, t, y, status: "watched" });

export const SEED: S[] = [
  w("Avengers: Doomsday"), w("Spider-Man: Brand New Day"), w("Shyam Singha Roy", 2021),
  w("Laapataa Ladies"), w("Cadaver", 2022), w("Dejavu", 2022), w("Salute", 2022),
  w("Eleven", 2025), w("Jana Gana Mana", 2022),
  d("Theri", 2016), d("Charlie", 2015), d("The Matrix", 1999), d("Halo", 2022, "tv"),
  d("Hey Sinamika", 2022), d("Divergent", 2014), d("Fabricated City", 2017), d("Siddat", 2025),
  d("Dacoit"), d("Thiruchitrambalam", 2022), d("Blast"), d("Srimanthudu", 2015),
  d("Project Hail Mary", 2026), d("Dia", 2020),
];
