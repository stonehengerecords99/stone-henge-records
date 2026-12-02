import { Link, Navigate, useParams } from "react-router-dom";
import { ShowStatus } from "../components/ShowStatus";
import {
  InstagramIcon,
  SocialLink,
  SpotifyIcon,
} from "../components/SocialIcons";
import { useContent } from "../context/ContentContext";
import {
  formatDate,
  formatDuration,
  formatNames,
  formatDateShort,
} from "../data";

export function Artist() {
  const { slug } = useParams();
  const { artistBySlug, releasesFor, showsFor } = useContent();
  const artist = slug ? artistBySlug(slug) : undefined;

  if (!artist) {
    return <Navigate to="/artists" replace />;
  }

  const discography = releasesFor(artist.slug);
  const dates = showsFor(artist.slug);

  return (
    <main className={`page artist-page${artist.hero ? " has-hero" : ""}`}>
      <div className="artist-masthead">
        {artist.hero ? (
          <div className="artist-masthead-bg" aria-hidden="true">
            <img src={artist.hero} alt="" />
          </div>
        ) : null}
        <p className="page-kicker">
          <Link to="/artists">Artists</Link>
        </p>
        <h1 className="page-title">{artist.name}</h1>
        <section className="artist-hero">
          <img src={artist.photo} alt={artist.name} />
          <div>
            <p>{artist.bio}</p>
            {artist.city ? <p className="meta">{artist.city}</p> : null}
            <div className="artist-socials">
              <SocialLink href={artist.spotifyUrl} label={`${artist.name} on Spotify`}>
                <SpotifyIcon />
              </SocialLink>
              {artist.instagramUrl ? (
                <SocialLink href={artist.instagramUrl} label={`${artist.name} on Instagram`}>
                  <InstagramIcon />
                </SocialLink>
              ) : null}
            </div>
          </div>
        </section>
      </div>

      {discography.length > 0 && (
        <>
          <p className="page-kicker">Records</p>
          <div className="catalog">
            {discography.map((release) => {
              const showTracks = release.tracks.length > 1;
              const singleLength =
                !showTracks && release.tracks[0]
                  ? formatDuration(release.tracks[0].duration)
                  : null;

              return (
                <article key={release.id} className="catalog-item">
                  <Link to={`/shop/${release.id}`} className="catalog-head">
                    <span className="catalog-cover">
                      <img src={release.cover} alt="" />
                    </span>
                    <div>
                      <h2>{release.title}</h2>
                      <p className="meta">
                        {formatNames[release.format]}
                        {" · "}
                        {formatDate(release.date)}
                        {singleLength ? ` · ${singleLength}` : null}
                      </p>
                    </div>
                  </Link>
                  {showTracks ? (
                    <ol className="catalog-tracks">
                      {release.tracks.map((track, index) => (
                        <li key={`${release.id}-${track.title}-${index}`}>
                          <span>{String(index + 1).padStart(2, "0")}</span>
                          <strong>{track.title}</strong>
                          <em>{formatDuration(track.duration)}</em>
                        </li>
                      ))}
                    </ol>
                  ) : null}
                </article>
              );
            })}
          </div>
        </>
      )}

      {dates.length > 0 && (
        <>
          <p className="page-kicker" style={{ marginTop: 48 }}>
            Shows
          </p>
          <div className="show-table">
            {dates.map((show) => (
              <div key={show.id} className="show-row-artist">
                <span className="show-date">{formatDateShort(show.date)}</span>
                <span className="show-venue">{show.venue}</span>
                <span className="show-city">{show.city}</span>
                <ShowStatus status={show.status} />
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
