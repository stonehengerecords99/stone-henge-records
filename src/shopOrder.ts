import type { Release, Show } from "./data";
import { isShopRelease } from "./data";

export function ensureShopOrder(
  releases: Release[],
  order: string[] | undefined,
): string[] {
  const shopReleases = releases.filter(isShopRelease);
  const ids = new Set(shopReleases.map((release) => release.id));
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const id of order ?? []) {
    if (ids.has(id) && !seen.has(id)) {
      normalized.push(id);
      seen.add(id);
    }
  }

  const rest = shopReleases
    .filter((release) => !seen.has(release.id))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((release) => release.id);

  return [...normalized, ...rest];
}

export function releasesInShopOrder(releases: Release[], order: string[] | undefined) {
  const shopReleases = releases.filter(isShopRelease);
  const normalized = ensureShopOrder(shopReleases, order);
  const byId = new Map(shopReleases.map((release) => [release.id, release]));
  return normalized
    .map((id) => byId.get(id))
    .filter((release): release is Release => release !== undefined);
}

export function sortShowsChronological(shows: Show[]) {
  return [...shows].sort((a, b) => a.date.localeCompare(b.date));
}