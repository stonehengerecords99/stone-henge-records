import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { VinylCard } from "../components/VinylCard";
import { useContent } from "../context/ContentContext";
import { formatNames } from "../data";

export function Shop() {
  const [params, setParams] = useSearchParams();
  const { artists, artistBySlug, shopReleases } = useContent();
  const records = shopReleases();
  const roster = useMemo(() => {
    const slugs = new Set(records.map((release) => release.artistSlug));
    return artists.filter((artist) => slugs.has(artist.slug));
  }, [records, artists]);

  const selected = roster.some((artist) => artist.slug === params.get("artist"))
    ? params.get("artist")
    : "";

  const visible = selected
    ? records.filter((release) => release.artistSlug === selected)
    : records;

  const setArtist = (slug: string) => {
    const next = new URLSearchParams(params);
    if (slug) next.set("artist", slug);
    else next.delete("artist");
    setParams(next, { replace: true });
  };

  return (
    <main className="page">
      <p className="page-kicker">Vinyl</p>
      <h1 className="page-title">Shop</h1>
      <div className="shop-filter" role="group" aria-label="Filter by artist">
        <button type="button" className={selected ? undefined : "is-on"} onClick={() => setArtist("")}>
          All
        </button>
        {roster.map((artist) => (
          <button
            key={artist.slug}
            type="button"
            className={selected === artist.slug ? "is-on" : undefined}
            onClick={() => setArtist(artist.slug)}
          >
            {artist.name}
          </button>
        ))}
      </div>
      <select
        className="shop-filter-select"
        aria-label="Filter by artist"
        value={selected ?? ""}
        onChange={(event) => setArtist(event.target.value)}
      >
        <option value="">All artists</option>
        {roster.map((artist) => (
          <option key={artist.slug} value={artist.slug}>
            {artist.name}
          </option>
        ))}
      </select>
      <div className="vinyl-grid vinyl-grid-page">
        {visible.map((release) => {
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
