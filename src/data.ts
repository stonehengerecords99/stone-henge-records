export type Artist = {
  slug: string;
  name: string;
  photo: string;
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
    photo: "/images/artist-funkhouzer.jpg",
    city: "",
    bio: "Rap, no extra packaging. Scar landed first. The follow-up did not wait around.",
    spotifyUrl: "https://open.spotify.com/artist/1elY5BsxBIK0Hd4ICj3iQA",
  },
  {
    slug: "lanray-x",
    name: "Lanray X",
    photo: "/images/artist-lanray-x.jpg?v=2",
    city: "",
    bio: "Writer and vocalist. Albums when there is an album. Singles when there is not. Also on FUNKHOUZER's Scar.",
    spotifyUrl: "https://open.spotify.com/artist/6iPQFleeT6Qdk1yCtwUes7",
  },
  {
    slug: "sub-aether",
    name: "SUB AETHER",
    photo: "/images/artist-sub-aether.jpg",
    city: "",
    bio: "Two-track nights. Close To You, then Who Wants It?",
    spotifyUrl: "https://open.spotify.com/artist/4byDYae0do4o8Yec8vTXna",
  },
  {
    slug: "pearly-relic",
    name: "Pearly Relic",
    photo: "/images/artist-pearly-relic.jpg",
    city: "",
    bio: "Guitar records put out as singles. Waves through Lay Back... Relax.",
    spotifyUrl: "https://open.spotify.com/artist/76Xwwl9X7YLTiSTOfwWL8l",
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
    id: "naughty-society",
    title: "Naughty Society",
    artistSlug: "lanray-x",
    date: "2025-10-24",
    cover: "/images/cover-naughty-society.jpg",
    format: "album",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [
      { title: "Intro (feat. Mama Lanre)", duration: 43 },
      { title: "Trybe Art", duration: 217 },
      { title: "Best Version Of Us (feat. Hanna-Ruth)", duration: 162 },
      { title: "What Isn't Mine (feat. Tom Officer)", duration: 195 },
      { title: "Make Money", duration: 192 },
      { title: "Base 19 (G WING)", duration: 169 },
      { title: "Was It Worth It", duration: 241 },
      { title: "Interlude", duration: 54 },
      { title: "Knock The Hustle", duration: 175 },
      { title: "Dive Into Your Pain (feat. Jasmin Jet)", duration: 300 },
    ],
  },
  {
    id: "usb",
    title: "USB",
    artistSlug: "lanray-x",
    date: "2025-07-03",
    cover: "/images/cover-usb.jpg",
    format: "ep",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [
      { title: "Two Wrongs (feat. Jeanny)", duration: 250 },
      { title: "Hierarchy", duration: 138 },
      { title: "Bronson", duration: 74 },
      { title: "Trial and Error (feat. Damon Grass)", duration: 168 },
      { title: "Sobered Thoughts", duration: 150 },
    ],
  },
  {
    id: "crime-and-justice",
    title: "Crime & Justice (feat. Lxnda)",
    artistSlug: "lanray-x",
    date: "2023-01-27",
    cover: "/images/cover-crime-and-justice.jpg",
    format: "single",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [{ title: "Crime & Justice", duration: 185 }],
  },
  {
    id: "art-galleries-through-my-pen",
    title: "Art Galleries Through My Pen",
    artistSlug: "lanray-x",
    date: "2022-12-29",
    cover: "/images/cover-art-galleries.jpg",
    format: "ep",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [
      { title: "Jeje", duration: 238 },
      { title: "Marina", duration: 217 },
      { title: "Daylight", duration: 190 },
      { title: "Side Piece", duration: 193 },
      { title: "Luxury Sin", duration: 185 },
      { title: "Back Side", duration: 228 },
    ],
  },
  {
    id: "wonder",
    title: "Wonder",
    artistSlug: "lanray-x",
    date: "2021-09-15",
    cover: "/images/cover-wonder.jpg",
    format: "single",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [{ title: "Wonder", duration: 220 }],
  },
  {
    id: "step-it-up",
    title: "Step It Up",
    artistSlug: "lanray-x",
    date: "2020-08-05",
    cover: "/images/cover-step-it-up.jpg",
    format: "ep",
    status: "out",
    price: "Buy",
    buyUrl: SHOP_URL,
    tracks: [
      { title: "Omotola", duration: 168 },
      { title: "GTLT ( YOU GET TO LIVE TWICE)", duration: 186 },
      { title: "Fire", duration: 160 },
      { title: "Menu For Murda", duration: 282 },
    ],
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
  "ALBUM — Lanray X, Naughty Society",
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
