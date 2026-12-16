export type Genre = { name: string; movie: number | null; tv: number | null };
// TMDB uses different genre ids for movies and TV; null means TMDB has no such TV category.
export const GENRES: Genre[] = [
  { name: "Action", movie: 28, tv: 10759 }, { name: "Adventure", movie: 12, tv: 10759 },
  { name: "Animation", movie: 16, tv: 16 }, { name: "Comedy", movie: 35, tv: 35 },
  { name: "Crime", movie: 80, tv: 80 }, { name: "Documentary", movie: 99, tv: 99 },
  { name: "Drama", movie: 18, tv: 18 }, { name: "Family", movie: 10751, tv: 10751 },
  { name: "Fantasy", movie: 14, tv: 10765 }, { name: "Horror", movie: 27, tv: null },
  { name: "Mystery", movie: 9648, tv: 9648 }, { name: "Romance", movie: 10749, tv: null },
  { name: "Science Fiction", movie: 878, tv: 10765 }, { name: "Thriller", movie: 53, tv: null },
  { name: "War", movie: 10752, tv: 10768 },
];
