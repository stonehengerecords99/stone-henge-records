import { useState } from "react";
import { Link } from "react-router-dom";
import { useContent } from "../context/ContentContext";
import { slugify } from "../data";

function ArtistRowGhost({ photo }: { photo: string }) {
  const [hidden, setHidden] = useState(false);
  if (!photo || hidden) return null;
  return (
    <div className="artist-ghost">
      <img src={photo} alt="" onError={() => setHidden(true)} />
    </div>
  );
}

export function Artists() {
  const { artists, releasesFor } = useContent();
  return (
    <main className="page">
      <p className="page-kicker">Roster</p>
      <h1 className="page-title">Artists</h1>
      <div className="artist-list">
        {artists.map((artist, index) => {
          const slug =
            artist.slug || slugify(artist.name) || `artist-${index + 1}`;
          const count = releasesFor(slug).length;
          const label = artist.name.trim() || "Untitled artist";
          return (
            <Link
              key={`${slug}-${index}`}
              to={`/artists/${slug}`}
              className="artist-row"
            >
              <h2>{label}</h2>
              <span>
                {count} {count === 1 ? "record" : "records"}
              </span>
              <ArtistRowGhost photo={artist.photo} />
            </Link>
          );
        })}
      </div>
    </main>
  );
}