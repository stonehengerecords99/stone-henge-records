import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { logout, saveContent, uploadImage } from "../../api/admin";
import { useContent } from "../../context/ContentContext";
import type { Artist, Release, Show, SiteContent } from "../../data";
import {
  dropRedundantProfileReleases,
  isShopRelease,
  normalizeArtistsForPublish,
  remapToNormalizedArtistSlug,
  slugify,
  uniqueArtistSlug,
} from "../../data";
import {
  ensureShopOrder,
  releasesInShopOrder,
  sortShowsChronological,
} from "../../shopOrder";
import { AdminSplitPanel } from "./AdminSplitPanel";
import { AdminAccount } from "./AdminAccount";
import { AdminShopOrder } from "./AdminShopOrder";
import { ImageField } from "./ImageField";
import { AdminReleaseTracks } from "./AdminReleaseTracks";
import { AdminArtistDiscography } from "./AdminArtistDiscography";
import { formatDate, formatNames } from "../../data";

type Props = {
  onLogout: () => void;
};

type Tab = "images" | "artists" | "shop" | "shows" | "ticker" | "account";

const emptyArtist = (): Artist => ({
  slug: "",
  name: "",
  photo: "",
  hero: "",
  city: "",
  bio: "",
  spotifyUrl: "",
});

const emptyRelease = (shopUrl: string, artistSlug: string): Release => ({
  id: "",
  title: "",
  artistSlug,
  date: new Date().toISOString().slice(0, 10),
  cover: "",
  format: "single",
  status: "out",
  price: "Buy",
  buyUrl: shopUrl,
  spotifyUrl: "",
  tracks: [{ title: "", duration: 180 }],
});

function artistKey(index: number) {
  return `artist-${index}`;
}

const emptyShow = (artistSlug: string): Show => ({
  id: "",
  artistSlug,
  venue: "",
  city: "Glasgow",
  date: new Date().toISOString().slice(0, 10),
  status: "tickets",
});

export function AdminDashboard({ onLogout }: Props) {
  const { content, reload } = useContent();
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [tab, setTab] = useState<Tab>("shop");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [shopArtistFilter, setShopArtistFilter] = useState("");
  const [selectedReleaseId, setSelectedReleaseId] = useState<string | null>(null);
  const [selectedArtistKey, setSelectedArtistKey] = useState<string | null>(null);
  const [selectedShowId, setSelectedShowId] = useState<string | null>(null);

  useEffect(() => {
    if (content) {
      setDraft(structuredClone(content));
    }
  }, [content]);

  const rosterArtists = useMemo(
    () => normalizeArtistsForPublish(draft?.artists ?? []),
    [draft?.artists],
  );

  if (!draft) {
    return (
      <main className="page admin-page">
        <p className="page-kicker">Owner</p>
        <p className="admin-lead">Loading dashboard…</p>
      </main>
    );
  }

  const preferredArtistSlug = () => {
    if (selectedArtistIndex >= 0 && rosterArtists[selectedArtistIndex]?.slug) {
      return rosterArtists[selectedArtistIndex].slug;
    }
    return rosterArtists[rosterArtists.length - 1]?.slug ?? "";
  };

  const shopCatalog = draft.releases.filter(isShopRelease);
  const orderedReleases = releasesInShopOrder(
    shopCatalog,
    draft.settings.shopOrder,
  );

  const releaseArtistSlug = (artistSlug: string) =>
    remapToNormalizedArtistSlug(artistSlug, draft.artists, rosterArtists);

  const visibleReleases =
    shopArtistFilter === ""
      ? orderedReleases
      : orderedReleases.filter(
          (release) => releaseArtistSlug(release.artistSlug) === shopArtistFilter,
        );

  const artistName = (slug: string) => {
    const roster = rosterArtists.find((artist) => artist.slug === slug);
    if (roster) return roster.name;
    const draftIndex = draft.artists.findIndex(
      (artist, index) =>
        artist.slug === slug ||
        rosterArtists[index]?.slug === slug,
    );
    if (draftIndex >= 0) {
      return draft.artists[draftIndex].name || rosterArtists[draftIndex]?.name || slug;
    }
    return slug;
  };

  const setShopFilter = (slug: string) => {
    setShopArtistFilter(slug);
    const ordered = releasesInShopOrder(draft.releases, draft.settings.shopOrder);
    const next =
      slug === ""
        ? ordered
        : ordered.filter((release) => releaseArtistSlug(release.artistSlug) === slug);
    setSelectedReleaseId(next[0]?.id ?? null);
  };

  const selectedRelease =
    selectedReleaseId === null
      ? undefined
      : draft.releases.find((release) => release.id === selectedReleaseId);

  const selectedArtistIndex =
    selectedArtistKey === null
      ? -1
      : draft.artists.findIndex((_artist, index) => artistKey(index) === selectedArtistKey);

  const selectedArtist =
    selectedArtistIndex >= 0 ? draft.artists[selectedArtistIndex] : undefined;

  const selectedShowIndex =
    selectedShowId === null
      ? -1
      : draft.shows.findIndex((show) => show.id === selectedShowId);

  const selectedShow = selectedShowIndex >= 0 ? draft.shows[selectedShowIndex] : undefined;

  const persist = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const artists = normalizeArtistsForPublish(draft.artists);
      const releases = dropRedundantProfileReleases(
        draft.releases.map((release) => ({
          ...release,
          artistSlug: remapToNormalizedArtistSlug(
            release.artistSlug,
            draft.artists,
            artists,
          ),
        })),
      );
      const shows = sortShowsChronological(
        draft.shows.map((show) => ({
          ...show,
          artistSlug: remapToNormalizedArtistSlug(
            show.artistSlug,
            draft.artists,
            artists,
          ),
        })),
      );
      const payload: SiteContent = {
        ...draft,
        artists,
        releases,
        shows,
        settings: {
          ...draft.settings,
          shopOrder: ensureShopOrder(releases, draft.settings.shopOrder),
        },
      };
      const result = await saveContent(payload);
      setDraft(payload);
      if (result.rebuildQueued) {
        setMessage(
          "Saved to GitHub. Netlify is rebuilding the live site — changes usually show in 1–3 minutes.",
        );
      } else {
        await reload();
        setMessage("Saved. Visitors will see these updates on refresh.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const signOut = async () => {
    await logout();
    onLogout();
  };

  const updateArtist = (index: number, patch: Partial<Artist>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const artists = [...prev.artists];
      const current = artists[index];
      const oldSlug = current.slug;
      let next = { ...current, ...patch };
      if (
        patch.name !== undefined &&
        (!current.slug.trim() || /^new-artist-\d+$/.test(current.slug))
      ) {
        next = {
          ...next,
          slug: uniqueArtistSlug(patch.name || current.slug, artists, index),
        };
      }
      artists[index] = next;
      const newSlug = artists[index].slug;
      const slugChanged = Boolean(oldSlug && newSlug && oldSlug !== newSlug);
      const releases = slugChanged
        ? prev.releases.map((release) =>
            release.artistSlug === oldSlug
              ? { ...release, artistSlug: newSlug }
              : release,
          )
        : prev.releases;
      const shows = slugChanged
        ? prev.shows.map((show) =>
            show.artistSlug === oldSlug
              ? { ...show, artistSlug: newSlug }
              : show,
          )
        : prev.shows;
      return { ...prev, artists, releases, shows };
    });
  };

  const updateReleaseById = (id: string, patch: Partial<Release>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const index = prev.releases.findIndex((release) => release.id === id);
      if (index < 0) return prev;
      const releases = [...prev.releases];
      releases[index] = { ...releases[index], ...patch };
      return { ...prev, releases };
    });
  };

  const addReleaseForArtist = (release: Release) => {
    setDraft((prev) => {
      if (!prev) return prev;
      let id = slugify(release.id || release.title) || `release-${Date.now()}`;
      const used = new Set(prev.releases.map((item) => item.id));
      if (used.has(id)) {
        let n = 2;
        while (used.has(`${id}-${n}`)) n += 1;
        id = `${id}-${n}`;
      }
      const artistSlug = releaseArtistSlug(release.artistSlug);
      const inShop = release.inShop !== false;
      const next: Release = {
        ...release,
        id,
        artistSlug,
        inShop,
        buyUrl: inShop ? release.buyUrl || prev.settings.shopUrl : "",
        price: inShop ? release.price || "Buy" : "",
      };
      const shopReleases = [...prev.releases, next].filter(isShopRelease);
      return {
        ...prev,
        releases: [...prev.releases, next],
        settings: {
          ...prev.settings,
          shopOrder: inShop
            ? [...ensureShopOrder(shopReleases, prev.settings.shopOrder), id]
            : prev.settings.shopOrder,
        },
      };
    });
  };

  const removeReleaseById = (id: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const releases = prev.releases.filter((release) => release.id !== id);
      return {
        ...prev,
        releases,
        settings: {
          ...prev.settings,
          shopOrder: ensureShopOrder(
            releases,
            prev.settings.shopOrder?.filter((releaseId) => releaseId !== id),
          ),
        },
      };
    });
    if (selectedReleaseId === id) {
      setSelectedReleaseId(null);
    }
  };

  const moveShopRelease = (id: string, direction: -1 | 1) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const order = ensureShopOrder(prev.releases, prev.settings.shopOrder);
      const index = order.indexOf(id);
      if (index < 0) return prev;
      const target = index + direction;
      if (target < 0 || target >= order.length) return prev;
      const nextOrder = [...order];
      [nextOrder[index], nextOrder[target]] = [nextOrder[target], nextOrder[index]];
      return {
        ...prev,
        settings: { ...prev.settings, shopOrder: nextOrder },
      };
    });
  };

  const syncShopOrderId = (oldId: string, newId: string) => {
    if (!newId || oldId === newId) return;
    setDraft((prev) => {
      if (!prev) return prev;
      const order = ensureShopOrder(prev.releases, prev.settings.shopOrder).map(
        (releaseId) => (releaseId === oldId ? newId : releaseId),
      );
      return { ...prev, settings: { ...prev.settings, shopOrder: order } };
    });
    if (selectedReleaseId === oldId) {
      setSelectedReleaseId(newId);
    }
  };

  const updateShow = (index: number, patch: Partial<Show>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const shows = [...prev.shows];
      shows[index] = { ...shows[index], ...patch };
      return { ...prev, shows };
    });
  };

  const addArtist = () => {
    const nextIndex = draft.artists.length;
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            artists: [
              ...prev.artists,
              {
                ...emptyArtist(),
                slug: uniqueArtistSlug(
                  `new-artist-${nextIndex + 1}`,
                  prev.artists,
                  nextIndex,
                ),
              },
            ],
          }
        : prev,
    );
    setTab("artists");
    setSelectedArtistKey(artistKey(nextIndex));
  };

  const addRelease = () => {
    const id = `new-${Date.now()}`;
    setDraft((prev) => {
      if (!prev) return prev;
      const releases = [
        ...prev.releases,
        {
          ...emptyRelease(
            prev.settings.shopUrl,
            remapToNormalizedArtistSlug(
              preferredArtistSlug(),
              prev.artists,
              normalizeArtistsForPublish(prev.artists),
            ),
          ),
          id,
        },
      ];
      return {
        ...prev,
        releases,
        settings: {
          ...prev.settings,
          shopOrder: [...ensureShopOrder(prev.releases, prev.settings.shopOrder), id],
        },
      };
    });
    setTab("shop");
    setSelectedReleaseId(id);
  };

  const addShow = () => {
    const id = `show-${Date.now()}`;
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            shows: [
              ...prev.shows,
              {
                ...emptyShow(
                  remapToNormalizedArtistSlug(
                    preferredArtistSlug(),
                    prev.artists,
                    normalizeArtistsForPublish(prev.artists),
                  ),
                ),
                id,
              },
            ],
          }
        : prev,
    );
    setTab("shows");
    setSelectedShowId(id);
  };

  const removeAt = <T,>(list: T[], index: number) =>
    list.filter((_, i) => i !== index);

  return (
    <main className="page admin-page admin-page-dashboard">
      <header className="admin-top admin-toolbar">
        <div>
          <p className="page-kicker">Owner</p>
          <h1 className="page-title">Site</h1>
        </div>
        <div className="admin-top-actions">
          <Link className="admin-link" to="/">
            View site
          </Link>
          <button type="button" className="admin-btn admin-btn-ghost" onClick={() => void signOut()}>
            Sign out
          </button>
          <button
            type="button"
            className="admin-btn"
            disabled={saving}
            onClick={() => void persist()}
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </header>

      {message ? <p className="admin-success">{message}</p> : null}
      {error ? <p className="admin-error">{error}</p> : null}

      <nav className="shop-filter admin-nav" aria-label="Sections">
        {(
          [
            ["images", "Images"],
            ["artists", "Artists"],
            ["shop", "Shop"],
            ["shows", "Shows"],
            ["ticker", "Ticker"],
            ["account", "Account"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? "is-on" : undefined}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "images" ? (
        <section className="admin-panel">
          <h2>Page images</h2>
          <ImageField
            label="About page hero"
            value={draft.siteImages.aboutHero}
            onChange={(url) =>
              setDraft((prev) =>
                prev
                  ? { ...prev, siteImages: { ...prev.siteImages, aboutHero: url } }
                  : prev,
              )
            }
            onUpload={uploadImage}
          />
          <p className="admin-hint">
            Artist photos and record covers are edited under Artists and Shop.
          </p>
        </section>
      ) : null}

      {tab === "artists" ? (
        <section className="admin-panel admin-panel-fill">
          <div className="admin-panel-head">
            <h2>Artists</h2>
            <button type="button" className="admin-btn admin-btn-ghost" onClick={addArtist}>
              Add artist
            </button>
          </div>
          <AdminSplitPanel
            listLabel="Artists"
            items={draft.artists.map((artist, index) => ({
              id: artistKey(index),
              title: artist.name || "New artist",
              subtitle: artist.slug ? `/${artist.slug}` : "No slug yet",
              thumb: artist.photo,
            }))}
            selectedId={selectedArtistKey}
            onSelect={setSelectedArtistKey}
            detail={
              selectedArtist && selectedArtistIndex >= 0 ? (
                <article className="admin-block admin-block-flat">
                  <div className="admin-block-head">
                    <h3>{selectedArtist.name || "New artist"}</h3>
                    <button
                      type="button"
                      className="admin-link-button"
                      onClick={() => {
                        setDraft((prev) =>
                          prev
                            ? { ...prev, artists: removeAt(prev.artists, selectedArtistIndex) }
                            : prev,
                        );
                        setSelectedArtistKey(null);
                      }}
                    >
                      Remove
                    </button>
                  </div>
                  <div className="admin-grid admin-grid-wide">
                    <label>
                      Display name
                      <input
                        value={selectedArtist.name}
                        onChange={(e) =>
                          updateArtist(selectedArtistIndex, { name: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      URL slug
                      <input
                        value={selectedArtist.slug}
                        onChange={(e) =>
                          updateArtist(selectedArtistIndex, { slug: slugify(e.target.value) })
                        }
                        placeholder="e.g. funkhouzer"
                      />
                    </label>
                    <label className="admin-span-2">
                      Bio
                      <textarea
                        rows={3}
                        value={selectedArtist.bio}
                        onChange={(e) =>
                          updateArtist(selectedArtistIndex, { bio: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Spotify URL
                      <input
                        value={selectedArtist.spotifyUrl}
                        onChange={(e) =>
                          updateArtist(selectedArtistIndex, { spotifyUrl: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Instagram URL (optional)
                      <input
                        value={selectedArtist.instagramUrl ?? ""}
                        onChange={(e) =>
                          updateArtist(selectedArtistIndex, {
                            instagramUrl: e.target.value || undefined,
                          })
                        }
                      />
                    </label>
                  </div>
                  <ImageField
                    label="Card photo"
                    value={selectedArtist.photo}
                    onChange={(url) => updateArtist(selectedArtistIndex, { photo: url })}
                    onUpload={uploadImage}
                  />
                  <ImageField
                    label="Hero image (optional)"
                    value={selectedArtist.hero ?? ""}
                    onChange={(url) =>
                      updateArtist(selectedArtistIndex, { hero: url || undefined })
                    }
                    onUpload={uploadImage}
                  />
                  <AdminArtistDiscography
                    artistName={selectedArtist.name}
                    artistSlug={rosterArtists[selectedArtistIndex]?.slug ?? selectedArtist.slug}
                    releases={draft.releases}
                    onAddRelease={addReleaseForArtist}
                  />
                </article>
              ) : null
            }
          />
        </section>
      ) : null}

      {tab === "shop" ? (
        <section className="admin-panel admin-panel-fill">
          <div className="admin-panel-head">
            <h2>Shop / vinyl</h2>
            <button type="button" className="admin-btn admin-btn-ghost" onClick={addRelease}>
              Add record
            </button>
          </div>
          <div className="admin-shop-tools">
            <label className="admin-settings admin-settings-inline">
              Default shop link
              <input
                value={draft.settings.shopUrl}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev ? { ...prev, settings: { shopUrl: e.target.value } } : prev,
                  )
                }
              />
            </label>
            <div
              className="shop-filter admin-shop-filter"
              role="group"
              aria-label="Filter by artist"
            >
              <button
                type="button"
                className={shopArtistFilter === "" ? "is-on" : undefined}
                onClick={() => setShopFilter("")}
              >
                All
              </button>
              {rosterArtists.map((artist) => (
                <button
                  key={artist.slug}
                  type="button"
                  className={shopArtistFilter === artist.slug ? "is-on" : undefined}
                  onClick={() => setShopFilter(artist.slug)}
                >
                  {artist.name || artist.slug}
                </button>
              ))}
            </div>
            <select
              className="shop-filter-select admin-shop-filter-select"
              aria-label="Filter by artist"
              value={shopArtistFilter}
              onChange={(event) => setShopFilter(event.target.value)}
            >
              <option value="">All artists</option>
              {rosterArtists.map((artist) => (
                <option key={artist.slug} value={artist.slug}>
                  {artist.name || artist.slug}
                </option>
              ))}
            </select>
          </div>
          <AdminShopOrder
            releases={draft.releases}
            shopOrder={draft.settings.shopOrder}
            artistName={artistName}
            onMove={moveShopRelease}
          />
          <AdminSplitPanel
            listLabel="Shop records"
            emptyList={<p className="admin-hint">No records for this artist yet.</p>}
            items={visibleReleases.map((release) => ({
              id: release.id,
              title: release.title || "New record",
              subtitle: artistName(release.artistSlug),
              meta: `${formatNames[release.format]} · ${formatDate(release.date)}`,
              thumb: release.cover,
            }))}
            selectedId={selectedReleaseId}
            onSelect={setSelectedReleaseId}
            detail={
              selectedRelease ? (
                <article className="admin-block admin-block-flat">
                  <div className="admin-block-head">
                    <h3>{selectedRelease.title || "New record"}</h3>
                    <button
                      type="button"
                      className="admin-link-button"
                      onClick={() => removeReleaseById(selectedRelease.id)}
                    >
                      Remove
                    </button>
                  </div>
                  <div className="admin-grid admin-grid-wide">
                    <label>
                      Title
                      <input
                        value={selectedRelease.title}
                        onChange={(e) => {
                          const title = e.target.value;
                          const patch: Partial<Release> = { title };
                          const currentId = selectedRelease.id;
                          if (!currentId || currentId.startsWith("new-")) {
                            const nextId = slugify(title) || currentId;
                            patch.id = nextId;
                            updateReleaseById(currentId, patch);
                            syncShopOrderId(currentId, nextId);
                          } else {
                            updateReleaseById(currentId, patch);
                          }
                        }}
                      />
                    </label>
                    <label>
                      ID (URL: /shop/…)
                      <input
                        value={selectedRelease.id}
                        onChange={(e) => {
                          const nextId = slugify(e.target.value);
                          const currentId = selectedRelease.id;
                          updateReleaseById(currentId, { id: nextId });
                          syncShopOrderId(currentId, nextId);
                        }}
                      />
                    </label>
                    <label>
                      Artist
                      <select
                        value={releaseArtistSlug(selectedRelease.artistSlug)}
                        onChange={(e) =>
                          updateReleaseById(selectedRelease.id, {
                            artistSlug: e.target.value,
                          })
                        }
                      >
                        {rosterArtists.map((artist) => (
                          <option key={artist.slug} value={artist.slug}>
                            {artist.name || artist.slug}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Release date
                      <input
                        type="date"
                        value={selectedRelease.date}
                        onChange={(e) =>
                          updateReleaseById(selectedRelease.id, { date: e.target.value })
                        }
                      />
                    </label>
                    <label className="admin-span-2">
                      Buy link
                      <input
                        value={selectedRelease.buyUrl}
                        onChange={(e) =>
                          updateReleaseById(selectedRelease.id, { buyUrl: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Button label
                      <input
                        value={selectedRelease.price}
                        onChange={(e) =>
                          updateReleaseById(selectedRelease.id, { price: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Format
                      <select
                        value={selectedRelease.format}
                        onChange={(e) =>
                          updateReleaseById(selectedRelease.id, {
                            format: e.target.value as Release["format"],
                          })
                        }
                      >
                        <option value="single">Single</option>
                        <option value="ep">EP</option>
                        <option value="album">Album</option>
                      </select>
                    </label>
                    <label>
                      Status
                      <select
                        value={selectedRelease.status}
                        onChange={(e) =>
                          updateReleaseById(selectedRelease.id, {
                            status: e.target.value as Release["status"],
                          })
                        }
                      >
                        <option value="out">Out now</option>
                        <option value="soon">Coming soon</option>
                      </select>
                    </label>
                  </div>
                  <ImageField
                    label="Cover art"
                    value={selectedRelease.cover}
                    onChange={(url) => updateReleaseById(selectedRelease.id, { cover: url })}
                    onUpload={uploadImage}
                  />
                  <AdminReleaseTracks
                    release={selectedRelease}
                    onChange={(tracks) =>
                      updateReleaseById(selectedRelease.id, { tracks })
                    }
                    onPatch={(patch) =>
                      updateReleaseById(selectedRelease.id, patch)
                    }
                    onSuggestTitle={(title) => {
                      if (!selectedRelease.title.trim()) {
                        updateReleaseById(selectedRelease.id, { title });
                      }
                    }}
                    onSuggestDate={(date) =>
                      updateReleaseById(selectedRelease.id, { date })
                    }
                  />
                </article>
              ) : null
            }
          />
        </section>
      ) : null}

      {tab === "shows" ? (
        <section className="admin-panel admin-panel-fill">
          <div className="admin-panel-head">
            <h2>Shows</h2>
            <button type="button" className="admin-btn admin-btn-ghost" onClick={addShow}>
              Add show
            </button>
          </div>
          <AdminSplitPanel
            listLabel="Shows"
            items={sortShowsChronological(draft.shows).map((show) => ({
              id: show.id,
              title: show.venue || "New show",
              subtitle: artistName(show.artistSlug),
              meta: `${formatDate(show.date)} · ${show.city}`,
            }))}
            selectedId={selectedShowId}
            onSelect={setSelectedShowId}
            detail={
              selectedShow && selectedShowIndex >= 0 ? (
                <article className="admin-block admin-block-flat">
                  <div className="admin-block-head">
                    <h3>{selectedShow.venue || "New show"}</h3>
                    <button
                      type="button"
                      className="admin-link-button"
                      onClick={() => {
                        setDraft((prev) =>
                          prev
                            ? { ...prev, shows: removeAt(prev.shows, selectedShowIndex) }
                            : prev,
                        );
                        setSelectedShowId(null);
                      }}
                    >
                      Remove
                    </button>
                  </div>
                  <div className="admin-grid admin-grid-wide">
                    <label>
                      Artist
                      <select
                        value={releaseArtistSlug(selectedShow.artistSlug)}
                        onChange={(e) =>
                          updateShow(selectedShowIndex, { artistSlug: e.target.value })
                        }
                      >
                        {rosterArtists.map((artist) => (
                          <option key={artist.slug} value={artist.slug}>
                            {artist.name || artist.slug}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Date
                      <input
                        type="date"
                        value={selectedShow.date}
                        onChange={(e) =>
                          updateShow(selectedShowIndex, { date: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Venue
                      <input
                        value={selectedShow.venue}
                        onChange={(e) =>
                          updateShow(selectedShowIndex, { venue: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      City
                      <input
                        value={selectedShow.city}
                        onChange={(e) =>
                          updateShow(selectedShowIndex, { city: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Status
                      <select
                        value={selectedShow.status}
                        onChange={(e) =>
                          updateShow(selectedShowIndex, {
                            status: e.target.value as Show["status"],
                          })
                        }
                      >
                        <option value="tickets">Tickets</option>
                        <option value="soon">Soon</option>
                        <option value="sold">Sold out</option>
                      </select>
                    </label>
                  </div>
                </article>
              ) : null
            }
          />
        </section>
      ) : null}

      {tab === "account" ? <AdminAccount /> : null}

      {tab === "ticker" ? (
        <section className="admin-panel">
          <h2>Home page ticker</h2>
          <p className="admin-hint">One line per announcement on the home hero.</p>
          <textarea
            className="admin-ticker"
            rows={8}
            value={draft.tickerItems.join("\n")}
            onChange={(e) =>
              setDraft((prev) =>
                prev
                  ? {
                      ...prev,
                      tickerItems: e.target.value
                        .split("\n")
                        .map((line) => line.trim())
                        .filter(Boolean),
                    }
                  : prev,
              )
            }
          />
        </section>
      ) : null}
    </main>
  );
}
