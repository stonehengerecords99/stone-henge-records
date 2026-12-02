import { Link } from "react-router-dom";
import { ShowStatus } from "../components/ShowStatus";
import { useContent } from "../context/ContentContext";
import { formatDate } from "../data";

export function Shows() {
  const { shows, artistBySlug } = useContent();
  return (
    <main className="page">
      <p className="page-kicker">On the road</p>
      <h1 className="page-title">Shows</h1>
      {shows.length === 0 ? (
        <p className="about-lead">Dates to follow.</p>
      ) : (
        <div className="show-table">
          {shows.map((show) => {
            const artist = artistBySlug(show.artistSlug);
            return (
              <Link key={show.id} to={`/artists/${show.artistSlug}`}>
                <span className="show-date">{formatDate(show.date)}</span>
                <span className="show-artist">{artist?.name}</span>
                <span className="show-venue">{show.venue}</span>
                <span className="show-city">{show.city}</span>
                <ShowStatus status={show.status} />
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
