export type Artist = {
  slug: string;
  name: string;
  photo: string;
  hero?: string;
  city: string;
  bio: string;
  spotifyUrl: string;
  instagramUrl?: string;
};

export type Track = {
  title: string;
  duration: number;
};

export type ReleaseFormat = "album" | "ep" | "single";

export type Release = {
  id: string;
  title: string;
  artistSlug: string;
  date: string;
  cover: string;
  format: ReleaseFormat;
  status: "out" | "soon";
  price: string;
  buyUrl: string;
  tracks: Track[];
};

export type Show = {
  id: string;
  artistSlug: string;
  venue: string;
  city: string;
  date: string;
  status: "tickets" | "soon" | "sold";
};

export type SiteImages = {
  aboutHero: string;
};

export type SiteSettings = {
  shopUrl: string;
  shopOrder?: string[];
};

export type SiteContent = {
  settings: SiteSettings;
  siteImages: SiteImages;
  artists: Artist[];
  releases: Release[];
  shows: Show[];
  tickerItems: string[];
};

export const formatNames: Record<ReleaseFormat, string> = {
  album: "Album",
  ep: "EP",
  single: "Single",
};

export function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateShort(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

export function formatDuration(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function uniqueArtistSlug(
  preferred: string,
  artists: Artist[],
  selfIndex: number,
) {
  const base = slugify(preferred) || `artist-${selfIndex + 1}`;
  const used = new Set(
    artists
      .map((artist, index) => (index === selfIndex ? "" : artist.slug))
      .filter(Boolean),
  );
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

export function normalizeArtistsForPublish(artists: Artist[]) {
  const withSlugs = artists.map((artist, index) => ({
    ...artist,
    slug: uniqueArtistSlug(
      artist.slug || artist.name || `artist-${index + 1}`,
      artists,
      index,
    ),
  }));
  return withSlugs.map((artist, index) => ({
    ...artist,
    slug: uniqueArtistSlug(artist.slug, withSlugs, index),
  }));
}