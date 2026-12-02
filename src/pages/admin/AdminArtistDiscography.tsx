import { useState } from "react";
import type { Release } from "../../data";
import {
  findArtistReleaseDuplicate,
  formatDate,
  formatNames,
  isShopRelease,
  slugify,
} from "../../data";
import { AdminTracklistImport } from "./AdminTracklistImport";

type Props = {
  artistName: string;
  artistSlug: string;
  releases: Release[];
  onAddRelease: (release: Release) => void;
};

export function AdminArtistDiscography({
  artistSlug,
  releases,
  onAddRelease,
}: Props) {
  const [importOk, setImportOk] = useState("");
  const [importError, setImportError] = useState("");

  const roster = releases.filter(
    (release) => release.artistSlug === artistSlug && release.inShop === false,
  );

  return (
    <section className="admin-tracks admin-artist-discography">
      <p className="admin-tracks-kicker">Profile discography</p>
      <AdminTracklistImport
        releaseTitle=""
        onTracks={() => {}}
        onFullRelease={(data) => {
          setImportError("");
          setImportOk("");
          const title = data.title.trim();
          const dupe = findArtistReleaseDuplicate(releases, artistSlug, title);
          if (dupe) {
            if (isShopRelease(dupe)) {
              setImportError(
                `“${title}” is already in the shop for this artist — not added again.`,
              );
              return;
            }
            setImportError(`“${title}” is already on this artist’s profile.`);
            return;
          }
          const baseId = slugify(title) || `release-${Date.now()}`;
          onAddRelease({
            id: baseId,
            title,
            artistSlug,
            date: data.date,
            cover: data.cover,
            format: data.format,
            status: "out",
            price: "",
            buyUrl: "",
            tracks: data.tracks,
            inShop: false,
          });
          setImportOk(`Added “${title}” to the profile only. Save changes to publish.`);
        }}
      />
      {importError ? <p className="admin-error">{importError}</p> : null}
      {importOk ? <p className="admin-success">{importOk}</p> : null}

      {roster.length > 0 ? (
        <ul className="admin-discography-list">
          {roster.map((release) => (
            <li key={release.id}>
              <strong>{release.title || release.id}</strong>
              <span>
                {formatNames[release.format]} · {formatDate(release.date)} ·{" "}
                {release.tracks.filter((t) => t.title.trim()).length} tracks
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="admin-hint">No profile-only releases yet.</p>
      )}
    </section>
  );
}