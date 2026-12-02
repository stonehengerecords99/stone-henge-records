import { useState } from "react";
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
  isShopRelease,
} from "../data";

export function Artist() {
  const { slug } = useParams();
  const { artistBySlug, releasesFor, showsFor } = useContent();
  const artist = slug ? artistBySlug(slug) : undefined;
  const [photoFailed, setPhotoFailed] = useState(false);
  const [heroFailed, setHeroFailed] = useState(false);

  if (!artist) {
    return <Navigate to="/artists" replace />;
  }

  const discography = releasesFor(artist.slug);
  const dates = showsFor(artist.slug);
  const showPhoto = Boolean(artist.photo) && !photoFailed;
  const showHero = Boolean(artist.hero) && !heroFailed;

  return (
    <main className={`page artist-page${showHero ? " has-hero" : ""}`}>
      <div className="artist-masthead">
        {showHero ? (
          <div className="artist-masthead-bg" aria-hidden="true">
            <img
              src={artist.hero}
              alt=""
              onError={() => setHeroFailed(true)}
            />
          </div>
        ) : null}
        <p className="page-kicker">
          <Link to="/artists">Artists</Link>
        </p>
        <h1 className="page-title">{artist.name.trim() || "Untitled artist"}</h1>
        <section className="artist-hero">
          {showPhoto ? (
            <img
              src={artist.photo}
              alt={artist.name}
              onError={() => setPhotoFailed(true)}
            />
          ) : (
            <div className="artist-photo-placeholder" aria-hidden="true" />
          )}
          <div>
            {artist.bio ? <p>{artist.bio}</p> : null}
            {artist.city ? <p className="meta">{artist.city}</p> : null}
            <div className="artist-socials">
              {artist.spotifyUrl ? (
                <SocialLink
                  href={artist.spotifyUrl}
                  label={`${artist.name} on Spotify`}
                >
                  <SpotifyIcon />
                </SocialLink>
              ) : null}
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
              const trackList = release.tracks.filter((track) => track.title.trim());

              const head = (
                <>
                  <span className="catalog-cover">
                    <img src={release.cover} alt="" />
                  </span>
                  <div>
                    <h2>{release.title}</h2>
                    <p className="meta">
                      {formatNames[release.format]}
                      {" · "}
                      {formatDate(release.date)}
                      {trackList.length === 1
                        ? ` · ${formatDuration(trackList[0].duration)}`
                        : null}
                      {!isShopRelease(release) ? " · Profile only" : null}
                    </p>
                  </div>
                </>
              );

              return (
                <article key={release.id} className="catalog-item">
                  {isShopRelease(release) ? (
                    <Link to={`/shop/${release.id}`} className="catalog-head">
                      {head}
                    </Link>
                  ) : (
                    <div className="catalog-head catalog-head-static">{head}</div>
                  )}
                  {trackList.length > 0 ? (
                    <ol className="catalog-tracks">
                      {trackList.map((track, index) => (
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
