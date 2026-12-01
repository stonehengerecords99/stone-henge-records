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

export const SHOP_URL = "https://elasticstage.com/stonehengerecords";

export const formatNames: Record<ReleaseFormat, string> = {
  album: "Album",
  ep: "EP",
  single: "Single",
};

export const artists: Artist[] = [
  {
    slug: "funkhouzer",
    name: "FUNKHOUZER",
    photo: "/images/artist-funkhouzer.jpg?v=2",
    hero: "/images/artist-funkhouzer-hero.jpg?v=3",
    city: "",
    bio: "Rap, no extra packaging. Scar landed first. The follow-up did not wait around.",
    spotifyUrl: "https://open.spotify.com/artist/1elY5BsxBIK0Hd4ICj3iQA",
  },
  {
    slug: "lanray-x",
    name: "Lanray X",
    photo: "/images/artist-lanray-x.jpg?v=2",
    hero: "/images/artist-lanray-x-hero.jpg",
    city: "",
    bio: "Writer and vocalist. Albums when there is an album. Singles when there is not. Also on FUNKHOUZER's Scar.",
    spotifyUrl: "https://open.spotify.com/artist/6iPQFleeT6Qdk1yCtwUes7",
  },
  {
    slug: "sub-aether",
    name: "SUB AETHER",
    photo: "/images/artist-sub-aether.jpg?v=2",
    hero: "/images/artist-sub-aether-hero.jpg",
    city: "",
    bio: "Two-track nights. Close To You, then Who Wants It?",
    spotifyUrl: "https://open.spotify.com/artist/4byDYae0do4o8Yec8vTXna",
  },
  {
    slug: "pearly-relic",
    name: "Pearly Relic",
    photo: "/images/artist-pearly-relic.jpg?v=2",
    hero: "/images/artist-pearly-relic-hero.jpg?v=4",
    city: "",
    bio: "Guitar records put out as singles. Waves through Lay Back... Relax.",
    spotifyUrl: "https://open.spotify.com/artist/76Xwwl9X7YLTiSTOfwWL8l",
  },
  {
    slug: "vanity-poets",
    name: "Vanity Poets",
    photo: "/images/artist-vanity-poets.jpg",
    hero: "/images/artist-vanity-poets-hero.jpg?v=3",
    city: "",
    bio: "Two-track single. Late For The Gig, then Rented Movies.",
    spotifyUrl: "https://open.spotify.com/artist/7AOZ5sKM7OafFCkuzF3OPj",
  },
];

export const releases: Release[] = [
  {
    id: "why-you-a-bitch",
    title: "why you a bitch? (feat. A. R. P.)",
    artistSlug: "funkhouzer",
    date: "2026-07-31",
    cover: "/images/cover-why-you-a-bitch.jpg",
    format: "single",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [{ title: "why you a bitch? (feat. A. R. P.)", duration: 168 }],
  },
  {
    id: "scar",
    title: "Scar",
    artistSlug: "funkhouzer",
    date: "2025-12-05",
    cover: "/images/cover-scar.jpg",
    format: "single",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [{ title: "Scar", duration: 156 }],
  },
  {
    id: "dreaming",
    title: "Dreaming",
    artistSlug: "lanray-x",
    date: "2026-07-05",
    cover: "/images/cover-dreaming.jpg",
    format: "single",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [{ title: "Dreaming", duration: 132 }],
  },
  {
    id: "who-wants-it",
    title: "Who Wants It?",
    artistSlug: "sub-aether",
    date: "2026-02-19",
    cover: "/images/cover-who-wants-it.jpg",
    format: "single",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [{ title: "Who Wants It?", duration: 230 }],
  },
  {
    id: "close-to-you",
    title: "Close To You",
    artistSlug: "sub-aether",
    date: "2024-09-05",
    cover: "/images/cover-close-to-you.jpg",
    format: "single",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [
      { title: "Close To You", duration: 211 },
      { title: "Move", duration: 184 },
    ],
  },
  {
    id: "lay-back-relax",
    title: "Lay Back... Relax",
    artistSlug: "pearly-relic",
    date: "2026-01-17",
    cover: "/images/cover-lay-back-relax.jpg",
    format: "single",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [
      { title: "Lay Back... Relax", duration: 235 },
      { title: "Drifting", duration: 157 },
    ],
  },
  {
    id: "hope-you-never-call",
    title: "Hope You Never Call",
    artistSlug: "pearly-relic",
    date: "2024-04-03",
    cover: "/images/cover-hope-you-never-call.jpg",
    format: "single",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [{ title: "Hope You Never Call", duration: 170 }],
  },
  {
    id: "daywalker",
    title: "Daywalker",
    artistSlug: "pearly-relic",
    date: "2023-11-01",
    cover: "/images/cover-daywalker.jpg",
    format: "single",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [{ title: "Daywalker", duration: 237 }],
  },
  {
    id: "waves",
    title: "Waves",
    artistSlug: "pearly-relic",
    date: "2023-05-18",
    cover: "/images/cover-waves.jpg",
    format: "single",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [{ title: "Waves", duration: 187 }],
  },
  {
    id: "rented-movies",
    title: "Rented Movies",
    artistSlug: "vanity-poets",
    date: "2026-09-04",
    cover: "/images/cover-rented-movies.jpg",
    format: "single",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [
      { title: "Late For The Gig - Intro", duration: 45 },
      { title: "Rented Movies", duration: 175 },
    ],
  },
];

export const shows: Show[] = [
  {
    id: "lanray-x-bloc",
    artistSlug: "lanray-x",
    venue: "Bloc+",
    city: "Glasgow",
    date: "2026-09-18",
    status: "tickets",
  },
  {
    id: "funkhouzer-stereo",
    artistSlug: "funkhouzer",
    venue: "Stereo",
    city: "Glasgow",
    date: "2026-10-03",
    status: "tickets",
  },
  {
    id: "pearly-relic-hug",
    artistSlug: "pearly-relic",
    venue: "The Hug and Pint",
    city: "Glasgow",
    date: "2026-10-17",
    status: "soon",
  },
  {
    id: "sub-aether-sleazy",
    artistSlug: "sub-aether",
    venue: "Nice N Sleazy",
    city: "Glasgow",
    date: "2026-10-31",
    status: "tickets",
  },
  {
    id: "lanray-x-tuts",
    artistSlug: "lanray-x",
    venue: "King Tut's",
    city: "Glasgow",
    date: "2026-11-14",
    status: "tickets",
  },
  {
    id: "funkhouzer-swg3",
    artistSlug: "funkhouzer",
    venue: "SWG3",
    city: "Glasgow",
    date: "2026-12-05",
    status: "sold",
  },
];

export const tickerItems = [
  "NEW — FUNKHOUZER, why you a bitch? (feat. A. R. P.)",
  "NEW — Vanity Poets, Rented Movies",
  "NEW — Lanray X, Dreaming",
  "NEW — SUB AETHER, Who Wants It?",
  "NEW — Pearly Relic, Lay Back... Relax",
  "SINGLE — FUNKHOUZER, Scar",
];

export function artistBySlug(slug: string) {
  return artists.find((artist) => artist.slug === slug);
}

export function releaseById(id: string) {
  return releases.find((release) => release.id === id);
}

export function releasesFor(slug: string) {
  return releases
    .filter((release) => release.artistSlug === slug)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function shopReleases() {
  return [...releases].sort((a, b) => b.date.localeCompare(a.date));
}

export function showsFor(slug: string) {
  return shows.filter((show) => show.artistSlug === slug);
}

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
