import type { Release, Track } from "../../data";
import { isSpotifyUrl, normalizeExternalUrl } from "../../data";
import { AdminTracklistImport } from "./AdminTracklistImport";

type Props = {
  release: Release;
  onChange: (tracks: Track[]) => void;
  onPatch?: (patch: Partial<Release>) => void;
  onSuggestTitle?: (title: string) => void;
  onSuggestDate?: (date: string) => void;
};

function formatDurationInput(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function parseDurationInput(raw: string) {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  if (trimmed.includes(":")) {
    const [m, s] = trimmed.split(":");
    const mins = Number(m);
    const secs = Number(s);
    if (Number.isFinite(mins) && Number.isFinite(secs)) {
      return Math.max(1, mins * 60 + secs);
    }
  }
  const n = Number(trimmed);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

export function AdminReleaseTracks({
  release,
  onChange,
  onPatch,
  onSuggestTitle,
  onSuggestDate,
}: Props) {
  return (
    <section className="admin-tracks">
      <p className="admin-tracks-kicker">Tracklist</p>
      {onPatch ? (
        <label className="admin-tracks-import-field admin-span-2">
          Spotify link (vinyl page icon)
          <input
            type="url"
            value={release.spotifyUrl ?? ""}
            placeholder="https://open.spotify.com/album/… or track/…"
            onChange={(e) => onPatch({ spotifyUrl: e.target.value })}
            onBlur={(e) => {
              const normalized = normalizeExternalUrl(e.target.value);
              if (normalized !== e.target.value.trim()) {
                onPatch({ spotifyUrl: normalized });
              }
            }}
          />
          <span className="admin-tracks-hint">
            Filled automatically when you import a Spotify link below; change anytime for a custom
            album or track URL.
          </span>
        </label>
      ) : null}
      <AdminTracklistImport
        releaseTitle={release.title}
        onTracks={onChange}
        onSuggestTitle={onSuggestTitle}
        onSuggestDate={onSuggestDate}
        onImportedSpotifyLink={
          onPatch ? (url) => onPatch({ spotifyUrl: url }) : undefined
        }
        onFullRelease={
          onPatch
            ? (data) => {
                onPatch({
                  tracks: data.tracks,
                  cover: data.cover || release.cover,
                  title: release.title.trim() ? release.title : data.title,
                  date: data.date,
                  format: data.format,
                  ...(isSpotifyUrl(data.sourceUrl)
                    ? { spotifyUrl: normalizeExternalUrl(data.sourceUrl) }
                    : {}),
                });
                onChange(data.tracks);
              }
            : undefined
        }
      />

      <ul className="admin-track-list">
        {release.tracks.map((track, index) => (
          <li key={`${release.id}-track-${index}`} className="admin-track-row">
            <span className="admin-track-num">{String(index + 1).padStart(2, "0")}</span>
            <label>
              <span className="sr-only">Title</span>
              <input
                value={track.title}
                onChange={(e) =>
                  onChange(
                    release.tracks.map((t, i) =>
                      i === index ? { ...t, title: e.target.value } : t,
                    ),
                  )
                }
                placeholder="Track title"
              />
            </label>
            <label>
              <span className="sr-only">Length</span>
              <input
                value={formatDurationInput(track.duration)}
                onChange={(e) => {
                  const duration = parseDurationInput(e.target.value);
                  if (duration > 0) {
                    onChange(
                      release.tracks.map((t, i) =>
                        i === index ? { ...t, duration } : t,
                      ),
                    );
                  }
                }}
                placeholder="m:ss"
                className="admin-track-duration"
              />
            </label>
            <button
              type="button"
              className="admin-link-button"
              onClick={() => {
                const next = release.tracks.filter((_, i) => i !== index);
                onChange(next.length > 0 ? next : [{ title: "", duration: 180 }]);
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="admin-btn admin-btn-ghost"
        onClick={() => onChange([...release.tracks, { title: "", duration: 180 }])}
      >
        Add track
      </button>
    </section>
  );
}