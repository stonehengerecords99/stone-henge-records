import { Link, Navigate, useParams } from "react-router-dom";
import { SocialLink, SpotifyIcon } from "../components/SocialIcons";
import { useContent } from "../context/ContentContext";
import { formatDate, formatDuration, formatNames, releaseSpotifyUrl } from "../data";

export function Release() {
  const { id } = useParams();
  const { releaseById, artistBySlug } = useContent();
  const release = id ? releaseById(id) : undefined;
  const artist = release ? artistBySlug(release.artistSlug) : undefined;

  if (!release || !artist) {
    return <Navigate to="/shop" replace />;
  }

  const spotifyHref = releaseSpotifyUrl(release);

  return (
    <main className="page">
      <p className="page-kicker">
        <Link to="/shop">Shop</Link>
        {" · "}
        <Link to={`/artists/${artist.slug}`}>{artist.name}</Link>
      </p>
      <h1 className="page-title">{release.title}</h1>
      <section className="release-hero">
        <img src={release.cover} alt="" />
        <div>
          <p className="meta" style={{ marginTop: 0 }}>
            {artist.name} · {formatNames[release.format]} · {formatDate(release.date)}
          </p>
          <p className="about-lead shop-lead" style={{ marginTop: 24 }}>
            {release.tracks.length} {release.tracks.length === 1 ? "track" : "tracks"}.
          </p>
          <div className="release-actions">
            <a className="buy" href={release.buyUrl} target="_blank" rel="noreferrer">
              Buy vinyl
            </a>
            {spotifyHref ? (
              <SocialLink
                href={spotifyHref}
                label={`Listen to ${release.title} on Spotify`}
              >
                <SpotifyIcon />
              </SocialLink>
            ) : null}
          </div>
        </div>
      </section>

      <p className="page-kicker">Tracklist</p>
      <ol className="tracklist">
        {release.tracks.map((track, index) => (
          <li key={`${track.title}-${index}`}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <strong>{track.title}</strong>
            <em>{formatDuration(track.duration)}</em>
          </li>
        ))}
      </ol>
    </main>
  );
}
