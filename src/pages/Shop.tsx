import { VinylCard } from "../components/VinylCard";
import { artistBySlug, formatNames, shopReleases } from "../data";

export function Shop() {
  return (
    <main className="page">
      <p className="page-kicker">Vinyl</p>
      <h1 className="page-title">Shop</h1>
      <div className="vinyl-grid vinyl-grid-page">
        {shopReleases().map((release) => {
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
    </main>
  );
}
