import { Link } from "react-router-dom";
import { ShowStatus } from "./ShowStatus";
import { VinylCard } from "./VinylCard";
import { EarthVinyl } from "./EarthVinyl";
import { useContent } from "../context/ContentContext";
import { formatDateShort, formatNames } from "../data";

export function Billboard() {
  const { artistBySlug, shopReleases, shows } = useContent();
  const records = shopReleases();
  const upcoming = [...shows].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section className="billboard">
      <div className="billboard-head">
        <h2>Shop vinyl</h2>
        <Link to="/shop">All vinyl</Link>
      </div>
      <div className="vinyl-grid">
        {records.map((release) => {
          const artist = artistBySlug(release.artistSlug);
          return (
            <VinylCard
              key={release.id}
              cover={release.cover}
              title={release.title}
              artist={artist?.name ?? ""}
              format={formatNames[release.format]}
              to={`/shop/${release.id}`}
            />
          );
        })}
      </div>

      <div className="live-plate is-earth">
        <EarthVinyl />
        <div className="billboard-head">
          <h2>Live</h2>
          <Link to="/shows">All dates</Link>
        </div>
        <p className="live-title">DIG DEEPER.</p>
        <div className="live-split">
          <div className="live-dates">
            {upcoming.length > 0 ? (
              upcoming.map((show) => {
                const artist = artistBySlug(show.artistSlug);
                return (
                  <Link key={show.id} to={`/artists/${show.artistSlug}`}>
                    <span>{formatDateShort(show.date)}</span>
                    <strong>{artist?.name}</strong>
                    <em>
                      {show.venue} · {show.city}
                    </em>
                    <ShowStatus status={show.status} />
                  </Link>
                );
              })
            ) : (
              <p className="live-dates-empty">Dates to follow.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
