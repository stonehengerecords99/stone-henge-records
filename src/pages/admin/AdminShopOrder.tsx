import type { Release } from "../../data";
import { ensureShopOrder, releasesInShopOrder } from "../../shopOrder";

type Props = {
  releases: Release[];
  shopOrder: string[] | undefined;
  artistName: (slug: string) => string;
  onMove: (id: string, direction: -1 | 1) => void;
};

export function AdminShopOrder({
  releases,
  shopOrder,
  artistName,
  onMove,
}: Props) {
  const ordered = releasesInShopOrder(releases, shopOrder);
  const orderIds = ensureShopOrder(releases, shopOrder);

  return (
    <div className="admin-shop-order">
      <p className="admin-hint">
        Order shown on the shop page and home vinyl row. Save changes when you are done.
      </p>
      <ol className="admin-order-list">
        {ordered.map((release) => {
          const index = orderIds.indexOf(release.id);
          return (
            <li key={release.id} className="admin-order-row">
              <span className="admin-order-pos">{index + 1}</span>
              {release.cover ? (
                <img src={release.cover} alt="" className="admin-order-thumb" />
              ) : (
                <span className="admin-order-thumb admin-order-thumb-empty" />
              )}
              <span className="admin-order-label">
                <strong>{release.title || "Untitled"}</strong>
                <span>{artistName(release.artistSlug)}</span>
              </span>
              <span className="admin-order-actions">
                <button
                  type="button"
                  className="admin-order-btn"
                  disabled={index <= 0}
                  aria-label={`Move ${release.title} up`}
                  onClick={() => onMove(release.id, -1)}
                >
                  Up
                </button>
                <button
                  type="button"
                  className="admin-order-btn"
                  disabled={index >= orderIds.length - 1}
                  aria-label={`Move ${release.title} down`}
                  onClick={() => onMove(release.id, 1)}
                >
                  Down
                </button>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}