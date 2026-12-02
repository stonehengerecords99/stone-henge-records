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
  spotifyUrl?: string;
  tracks: Track[];
  inShop?: boolean;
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