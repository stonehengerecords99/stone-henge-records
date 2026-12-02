import { Link } from "react-router-dom";
import { useContent } from "../context/ContentContext";

export function Artists() {
  const { artists, releasesFor } = useContent();
  return (
    <main className="page">
      <p className="page-kicker">Roster</p>
      <h1 className="page-title">Artists</h1>
      <div className="artist-list">
        {artists.map((artist) => {
          const count = releasesFor(artist.slug).length;
          return (
            <Link key={artist.slug} to={`/artists/${artist.slug}`} className="artist-row">
              <h2>{artist.name}</h2>
              <span>
                {count} {count === 1 ? "record" : "records"}
              </span>
              <div className="artist-ghost">
                <img src={artist.photo} alt="" />
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
