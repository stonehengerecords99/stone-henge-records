import type { ParsedTrack } from "./parseTracklist.js";

const USER_AGENT =
  process.env.MUSICBRAINZ_USER_AGENT ??
  "StoneHengeRecords/1.0 (https://stonehengerecords.co.uk)";

type MbReleaseSearch = {
  releases: { id: string; title: string; date?: string }[];
};

type MbReleaseDetail = {
  title: string;
  date?: string;
  media: {
    track_count: number;
    tracks: { title: string; length?: number | null; recording?: { title: string } }[];
  }[];
};

async function mbFetch<T>(path: string) {
  const res = await fetch(`https://musicbrainz.org/ws/2${path}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": USER_AGENT,
    },
  });
  if (!res.ok) {
    throw new Error(`MusicBrainz ${res.status}`);
  }
  return res.json() as Promise<T>;
}

function escapeLucene(value: string) {
  return value.replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, "\\$&");
}

export async function fetchMusicBrainzTracklist(
  title: string,
  artist: string,
): Promise<{ tracks: ParsedTrack[]; sourceName?: string; date?: string }> {
  const releaseTitle = title.trim();
  const artistName = artist.trim();
  if (!releaseTitle) {
    throw new Error("Enter a release title first.");
  }

  const query = artistName
    ? `release:${escapeLucene(releaseTitle)} AND artist:${escapeLucene(artistName)}`
    : `release:${escapeLucene(releaseTitle)}`;

  const search = await mbFetch<MbReleaseSearch>(
    `/release?query=${encodeURIComponent(query)}&limit=5&fmt=json`,
  );

  const hit = search.releases[0];
  if (!hit) {
    throw new Error("No match on MusicBrainz — try paste tracklist instead.");
  }

  const detail = await mbFetch<MbReleaseDetail>(
    `/release/${hit.id}?inc=recordings&fmt=json`,
  );

  const tracks: ParsedTrack[] = [];
  for (const medium of detail.media) {
    for (const track of medium.tracks) {
      const name = track.title || track.recording?.title || "";
      if (!name) continue;
      const ms = track.length ?? 0;
      tracks.push({
        title: name,
        duration: ms > 0 ? Math.max(1, Math.round(ms / 1000)) : 180,
      });
    }
  }

  if (tracks.length === 0) {
    throw new Error("MusicBrainz had no tracks for that release.");
  }

  return {
    tracks,
    sourceName: detail.title || hit.title,
    date: detail.date || hit.date,
  };
}