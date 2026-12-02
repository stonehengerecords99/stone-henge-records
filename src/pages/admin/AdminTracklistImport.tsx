import { useState } from "react";
import type { Track } from "../../data";
import { isSpotifyUrl, normalizeExternalUrl } from "../../data";
import { importReleaseFromLink } from "../../api/admin";

type Props = {
  releaseTitle: string;
  onTracks: (tracks: Track[]) => void;
  onSuggestTitle?: (title: string) => void;
  onSuggestDate?: (date: string) => void;
  /** When import used a Spotify URL, save it for the vinyl-page icon. */
  onImportedSpotifyLink?: (url: string) => void;
  onFullRelease?: (data: {
    title: string;
    date: string;
    format: "album" | "ep" | "single";
    tracks: Track[];
    cover: string;
    sourceUrl: string;
  }) => void;
};

export function AdminTracklistImport({
  releaseTitle,
  onTracks,
  onSuggestTitle,
  onSuggestDate,
  onImportedSpotifyLink,
  onFullRelease,
}: Props) {
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const runImport = async () => {
    setBusy(true);
    setError("");
    try {
      const pasted = link.trim();
      const result = await importReleaseFromLink(pasted);
      if (onImportedSpotifyLink && isSpotifyUrl(pasted)) {
        onImportedSpotifyLink(normalizeExternalUrl(pasted));
      }
      if (onFullRelease) {
        onFullRelease({
          title: result.title,
          date: result.date.length === 4 ? `${result.date}-01-01` : result.date,
          format: result.format,
          tracks: result.tracks,
          cover: result.cover,
          sourceUrl: pasted,
        });
      } else {
        onTracks(result.tracks);
        if (result.sourceName && onSuggestTitle && !releaseTitle.trim()) {
          onSuggestTitle(result.sourceName);
        }
        if (result.date && onSuggestDate) {
          const d =
            result.date.length === 4 ? `${result.date}-01-01` : result.date;
          onSuggestDate(d);
        }
      }
      setLink("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-tracklist-import">
      <p className="admin-tracks-hint">
        Paste a Spotify album/track URL or any release page that lists tracks — we pull names and
        artwork from the page (no API keys required for Spotify).
      </p>
      <div className="admin-tracks-import-row">
        <label className="admin-tracks-import-field">
          Release link
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://open.spotify.com/album/…"
          />
        </label>
        <button
          type="button"
          className="admin-btn admin-btn-ghost admin-tracks-import-btn"
          disabled={busy || !link.trim()}
          onClick={() => void runImport()}
        >
          {busy ? "Importing…" : "Import tracklist"}
        </button>
      </div>
      {error ? <p className="admin-error">{error}</p> : null}
    </div>
  );
}