import type { SpotifyReleaseImport, SpotifyTrackRow } from "./spotify.js";

const BROWSER_HEADERS: HeadersInit = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml",
  "Accept-Language": "en-GB,en;q=0.9",
};

function guessFormatFromTrackCount(count: number): SpotifyReleaseImport["format"] {
  if (count <= 2) return "single";
  if (count <= 6) return "ep";
  return "album";
}

function metaContent(html: string, property: string) {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
    "i",
  );
  const m = html.match(re);
  if (m?.[1]) return m[1];
  const re2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
    "i",
  );
  return re2.exec(html)?.[1] ?? "";
}

function durationFromIso(iso?: string) {
  if (!iso?.startsWith("PT")) return 180;
  const m = iso.match(/PT(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 180;
  const mins = Number(m[1] ?? 0);
  const secs = Number(m[2] ?? 0);
  return Math.max(1, mins * 60 + secs);
}

type JsonLdNode = {
  "@type"?: string | string[];
  name?: string;
  datePublished?: string;
  image?: string | string[] | { url?: string };
  track?: JsonLdTrack | JsonLdTrack[];
  numTracks?: number;
};

type JsonLdTrack = {
  "@type"?: string;
  name?: string;
  duration?: string;
  position?: number;
};

function jsonLdTypes(node: JsonLdNode): string[] {
  const t = node["@type"];
  if (!t) return [];
  return Array.isArray(t) ? t : [t];
}

function imageFromJsonLd(image: JsonLdNode["image"]) {
  if (!image) return "";
  if (typeof image === "string") return image;
  if (Array.isArray(image)) return typeof image[0] === "string" ? image[0] : "";
  if (typeof image === "object" && image.url) return image.url;
  return "";
}

function tracksFromJsonLd(raw: JsonLdTrack | JsonLdTrack[] | undefined): SpotifyTrackRow[] {
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return list
    .map((track) => ({
      title: track.name?.trim() ?? "",
      duration: durationFromIso(track.duration),
    }))
    .filter((track) => track.title);
}

function parseJsonLdAlbums(html: string): JsonLdNode[] {
  const albums: JsonLdNode[] = [];
  const scripts = [
    ...html.matchAll(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/gi),
  ];
  for (const match of scripts) {
    try {
      const data = JSON.parse(match[1]) as JsonLdNode | JsonLdNode[];
      const nodes = Array.isArray(data) ? data : [data];
      for (const node of nodes) {
        const types = jsonLdTypes(node);
        if (
          types.some((t) =>
            ["MusicAlbum", "MusicRelease", "Album", "EP"].includes(t),
          )
        ) {
          albums.push(node);
        }
        if (types.includes("MusicRecording") && node.name) {
          albums.push({
            "@type": "MusicAlbum",
            name: node.name,
            track: {
              "@type": "MusicRecording",
              name: node.name,
              duration: node.duration,
            },
          });
        }
      }
    } catch {
      /* next */
    }
  }
  return albums;
}

export async function fetchReleaseFromPage(url: string): Promise<SpotifyReleaseImport> {
  const res = await fetch(url, { headers: BROWSER_HEADERS, redirect: "follow" });
  if (!res.ok) {
    throw new Error("Could not open that link.");
  }
  const html = await res.text();
  const albums = parseJsonLdAlbums(html);

  let album = albums.find((a) => tracksFromJsonLd(a.track).length > 0) ?? albums[0];

  const ogTitle = metaContent(html, "og:title");
  const ogImage = metaContent(html, "og:image");

  const title =
    album?.name?.trim() ||
    ogTitle.replace(/\s*[|\-–].*$/, "").trim() ||
    "Untitled";

  let tracks = tracksFromJsonLd(album?.track);
  if (tracks.length === 0) {
    throw new Error(
      "Couldn't find a tracklist on that page. Try a Spotify album link, or a page that lists tracks openly.",
    );
  }

  const cover = imageFromJsonLd(album?.image) || ogImage;
  const date =
    album?.datePublished?.slice(0, 10) ?? new Date().toISOString().slice(0, 10);

  return {
    title,
    date,
    format: guessFormatFromTrackCount(tracks.length),
    tracks,
    cover,
    sourceName: title,
  };
}