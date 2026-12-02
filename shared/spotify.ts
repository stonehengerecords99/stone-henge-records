export type SpotifyParsed =
  | { kind: "album"; id: string }
  | { kind: "track"; id: string };

export type SpotifyTrackRow = {
  title: string;
  duration: number;
};

export function parseSpotifyUrl(input: string): SpotifyParsed | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const candidates = [trimmed];
  if (!trimmed.includes("://")) {
    candidates.push(`https://${trimmed}`);
  }

  for (const value of candidates) {
    const album =
      value.match(/open\.spotify\.com\/album\/([a-zA-Z0-9]+)/) ??
      value.match(/spotify:album:([a-zA-Z0-9]+)/);
    if (album?.[1]) {
      return { kind: "album", id: album[1] };
    }
    const track =
      value.match(/open\.spotify\.com\/track\/([a-zA-Z0-9]+)/) ??
      value.match(/spotify:track:([a-zA-Z0-9]+)/);
    if (track?.[1]) {
      return { kind: "track", id: track[1] };
    }
  }

  return null;
}

async function spotifyAccessToken(clientId: string, clientSecret: string) {
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) {
    throw new Error("Spotify login failed — check API credentials in env.");
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("Spotify did not return an access token.");
  }
  return data.access_token;
}

async function spotifyGet<T>(path: string, token: string) {
  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Spotify API ${res.status}`);
  }
  return res.json() as Promise<T>;
}

type SpotifyTrack = { name: string; duration_ms: number };
type SpotifyPaging<T> = { items: T[]; next: string | null };
type SpotifyAlbum = { name: string };
type SpotifyAlbumFull = {
  name: string;
  release_date: string;
  album_type: string;
  total_tracks: number;
  images: { url: string }[];
};
type SpotifyTrackFull = {
  name: string;
  duration_ms: number;
  album: SpotifyAlbumFull;
};

export type SpotifyReleaseImport = {
  title: string;
  date: string;
  format: "album" | "ep" | "single";
  tracks: SpotifyTrackRow[];
  cover: string;
  sourceName?: string;
};

function guessFormat(totalTracks: number, albumType: string): SpotifyReleaseImport["format"] {
  if (albumType === "single" || totalTracks <= 2) return "single";
  if (totalTracks <= 6) return "ep";
  return "album";
}

export async function fetchSpotifyTracklist(
  url: string,
  clientId: string,
  clientSecret: string,
): Promise<{ tracks: SpotifyTrackRow[]; sourceName?: string }> {
  const parsed = parseSpotifyUrl(url);
  if (!parsed) {
    throw new Error(
      "Use a Spotify album or track link (open.spotify.com/album/… or …/track/…).",
    );
  }

  const token = await spotifyAccessToken(clientId, clientSecret);

  if (parsed.kind === "track") {
    const track = await spotifyGet<SpotifyTrack>(`/tracks/${parsed.id}`, token);
    return {
      tracks: [
        {
          title: track.name,
          duration: Math.max(1, Math.round(track.duration_ms / 1000)),
        },
      ],
      sourceName: track.name,
    };
  }

  const album = await spotifyGet<SpotifyAlbum>(`/albums/${parsed.id}`, token);
  const tracks: SpotifyTrackRow[] = [];
  let nextUrl: string | null = `/albums/${parsed.id}/tracks?limit=50`;

  while (nextUrl) {
    const page = await spotifyGet<SpotifyPaging<SpotifyTrack>>(nextUrl, token);
    for (const item of page.items) {
      tracks.push({
        title: item.name,
        duration: Math.max(1, Math.round(item.duration_ms / 1000)),
      });
    }
    if (page.next) {
      const uri = new URL(page.next);
      nextUrl = `${uri.pathname}${uri.search}`;
    } else {
      nextUrl = null;
    }
  }

  return { tracks, sourceName: album.name };
}

export async function fetchSpotifyReleaseImport(
  url: string,
  clientId: string,
  clientSecret: string,
): Promise<SpotifyReleaseImport> {
  const parsed = parseSpotifyUrl(url);
  if (!parsed) {
    throw new Error(
      "Use a Spotify album or track link (open.spotify.com/album/… or …/track/…).",
    );
  }

  const token = await spotifyAccessToken(clientId, clientSecret);

  if (parsed.kind === "track") {
    const track = await spotifyGet<SpotifyTrackFull>(`/tracks/${parsed.id}`, token);
    const cover = track.album.images[0]?.url ?? "";
    return {
      title: track.album.name || track.name,
      date: track.album.release_date || new Date().toISOString().slice(0, 10),
      format: "single",
      tracks: [
        {
          title: track.name,
          duration: Math.max(1, Math.round(track.duration_ms / 1000)),
        },
      ],
      cover,
      sourceName: track.name,
    };
  }

  const album = await spotifyGet<SpotifyAlbumFull>(`/albums/${parsed.id}`, token);
  const tracks: SpotifyTrackRow[] = [];
  let nextUrl: string | null = `/albums/${parsed.id}/tracks?limit=50`;

  while (nextUrl) {
    const page = await spotifyGet<SpotifyPaging<SpotifyTrack>>(nextUrl, token);
    for (const item of page.items) {
      tracks.push({
        title: item.name,
        duration: Math.max(1, Math.round(item.duration_ms / 1000)),
      });
    }
    if (page.next) {
      const uri = new URL(page.next);
      nextUrl = `${uri.pathname}${uri.search}`;
    } else {
      nextUrl = null;
    }
  }

  return {
    title: album.name,
    date: album.release_date || new Date().toISOString().slice(0, 10),
    format: guessFormat(tracks.length, album.album_type),
    tracks,
    cover: album.images[0]?.url ?? "",
    sourceName: album.name,
  };
}

const SPOTIFY_EMBED_HEADERS: HeadersInit = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml",
  "Accept-Language": "en-GB,en;q=0.9",
  "Sec-Fetch-Dest": "iframe",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "cross-site",
};

type SpotifyEmbedTrack = {
  title?: string;
  duration?: number;
};

type SpotifyEmbedEntity = {
  type?: string;
  name?: string;
  title?: string;
  releaseDate?: { isoString?: string } | null;
  trackList?: SpotifyEmbedTrack[];
  visualIdentity?: {
    image?: { url: string; maxWidth?: number }[];
  };
  duration?: number;
};

function coverFromEmbedEntity(entity: SpotifyEmbedEntity) {
  const images = entity.visualIdentity?.image ?? [];
  const sorted = [...images].sort(
    (a, b) => (b.maxWidth ?? 0) - (a.maxWidth ?? 0),
  );
  return sorted[0]?.url ?? "";
}

function dateFromEmbedEntity(entity: SpotifyEmbedEntity) {
  const iso = entity.releaseDate?.isoString;
  if (iso) return iso.slice(0, 10);
  return new Date().toISOString().slice(0, 10);
}

function parseSpotifyEmbedEntity(html: string): SpotifyEmbedEntity | null {
  const match = html.match(
    /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/,
  );
  if (!match) return null;
  try {
    const data = JSON.parse(match[1]) as {
      props?: { pageProps?: { state?: { data?: { entity?: SpotifyEmbedEntity } } } };
    };
    return data.props?.pageProps?.state?.data?.entity ?? null;
  } catch {
    return null;
  }
}

export async function fetchSpotifyReleaseFromEmbed(
  url: string,
): Promise<SpotifyReleaseImport> {
  const parsed = parseSpotifyUrl(url);
  if (!parsed) {
    throw new Error(
      "Use a Spotify album or track link (open.spotify.com/album/… or …/track/…).",
    );
  }

  const embedUrl = `https://open.spotify.com/embed/${parsed.kind}/${parsed.id}`;
  const res = await fetch(embedUrl, { headers: SPOTIFY_EMBED_HEADERS });
  if (!res.ok) {
    throw new Error("Could not load Spotify embed for that link.");
  }
  const html = await res.text();
  const entity = parseSpotifyEmbedEntity(html);
  if (!entity) {
    throw new Error("Could not read track data from that Spotify link.");
  }

  if (parsed.kind === "track") {
    const title = entity.title || entity.name || "Untitled";
    return {
      title,
      date: dateFromEmbedEntity(entity),
      format: "single",
      tracks: [
        {
          title,
          duration: Math.max(1, Math.round((entity.duration ?? 180_000) / 1000)),
        },
      ],
      cover: coverFromEmbedEntity(entity),
      sourceName: title,
    };
  }

  const trackList = entity.trackList ?? [];
  const tracks: SpotifyTrackRow[] = trackList
    .map((row) => ({
      title: row.title?.trim() ?? "",
      duration: Math.max(1, Math.round((row.duration ?? 180_000) / 1000)),
    }))
    .filter((row) => row.title);

  if (tracks.length === 0) {
    throw new Error(
      "Spotify didn't return a tracklist for that album. Double-check the link, or try a single track URL.",
    );
  }

  const title = entity.name || entity.title || "Untitled";

  return {
    title,
    date: dateFromEmbedEntity(entity),
    format: guessFormat(tracks.length, entity.type === "single" ? "single" : "album"),
    tracks,
    cover: coverFromEmbedEntity(entity),
    sourceName: title,
  };
}