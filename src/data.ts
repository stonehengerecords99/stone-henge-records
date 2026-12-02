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
  /** Album/EP/single on Spotify (shop listen button uses this before artist link). */
  spotifyUrl?: string;
  tracks: Track[];
  /** When false, show on artist profile only (not Shop / vinyl). Default: in shop. */
  inShop?: boolean;
};

/** Turn `www.spotify.com/...` into `https://…` so links are not treated as site paths. */
export function normalizeExternalUrl(url: string) {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  if (!trimmed.startsWith("/")) return `https://${trimmed.replace(/^\/+/, "")}`;
  return trimmed;
}

export function isSpotifyUrl(url: string) {
  return /spotify\.com/i.test(url);
}

/** Spotify icon on a shop release — only this release’s link (no artist fallback). */
export function releaseSpotifyUrl(release: Release) {
  const href = normalizeExternalUrl(release.spotifyUrl ?? "");
  if (!href || !isSpotifyUrl(href)) return "";
  if (/^https?:\/\/((www|open)\.)?spotify\.com\/?$/i.test(href)) return "";
  return href;
}

export function isShopRelease(release: Release) {
  return release.inShop !== false;
}

export function releaseTitleKey(title: string) {
  return slugify(title.trim());
}

/** One row per title on artist profiles; shop copy wins over profile-only. */
export function releasesForArtistDisplay(releases: Release[], artistSlug: string) {
  const forArtist = releases
    .filter((release) => release.artistSlug === artistSlug)
    .sort((a, b) => b.date.localeCompare(a.date));

  const picked = new Map<string, Release>();
  for (const release of forArtist) {
    const key = releaseTitleKey(release.title) || release.id;
    const existing = picked.get(key);
    if (!existing) {
      picked.set(key, release);
      continue;
    }
    if (isShopRelease(release) && !isShopRelease(existing)) {
      picked.set(key, release);
    }
  }

  return [...picked.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export function findArtistReleaseDuplicate(
  releases: Release[],
  artistSlug: string,
  title: string,
) {
  const key = releaseTitleKey(title);
  if (!key) return undefined;
  return releases.find(
    (release) =>
      release.artistSlug === artistSlug && releaseTitleKey(release.title) === key,
  );
}

/** Drop profile-only rows when the same title is already in the shop for that artist. */
export function dropRedundantProfileReleases(releases: Release[]) {
  const shopKeys = new Set(
    releases
      .filter(isShopRelease)
      .map((release) => `${release.artistSlug}:${releaseTitleKey(release.title)}`),
  );
  return releases.filter((release) => {
    if (release.inShop !== false) return true;
    const key = `${release.artistSlug}:${releaseTitleKey(release.title)}`;
    return !shopKeys.has(key);
  });
}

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
    spotifyUrl: normalizeExternalUrl(artist.spotifyUrl),
    instagramUrl: artist.instagramUrl
      ? normalizeExternalUrl(artist.instagramUrl)
      : undefined,
  }));
}

/** Map a release/show artistSlug to the canonical slug after roster normalization. */
export function remapToNormalizedArtistSlug(
  slug: string,
  draftArtists: Artist[],
  normalizedArtists: Artist[],
) {
  if (!slug) {
    return normalizedArtists[0]?.slug ?? "";
  }
  if (normalizedArtists.some((artist) => artist.slug === slug)) {
    return slug;
  }
  for (let i = 0; i < draftArtists.length; i++) {
    const draft = draftArtists[i];
    const normalized = normalizedArtists[i];
    if (!normalized) continue;
    if (
      draft.slug === slug ||
      normalized.slug === slug ||
      slugify(draft.name) === slug
    ) {
      return normalized.slug;
    }
  }
  return slug;
}