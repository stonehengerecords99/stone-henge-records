import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  Artist,
  Release,
  Show,
  SiteContent,
  SiteImages,
} from "../data";
import { releasesInShopOrder, sortShowsChronological } from "../shopOrder";

type ContentContextValue = {
  loading: boolean;
  error: string | null;
  content: SiteContent | null;
  artists: Artist[];
  releases: Release[];
  shows: Show[];
  tickerItems: string[];
  siteImages: SiteImages;
  shopUrl: string;
  artistBySlug: (slug: string) => Artist | undefined;
  releaseById: (id: string) => Release | undefined;
  releasesFor: (slug: string) => Release[];
  shopReleases: () => Release[];
  showsFor: (slug: string) => Show[];
  reload: () => Promise<void>;
};

const defaultImages: SiteImages = { aboutHero: "/images/about-hero.jpg?v=2" };

const ContentContext = createContext<ContentContextValue | null>(null);

async function fetchContent(): Promise<SiteContent> {
  const res = await fetch("/api/content");
  if (!res.ok) {
    throw new Error("Could not load site content");
  }
  return res.json() as Promise<SiteContent>;
}

export function ContentProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [content, setContent] = useState<SiteContent | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchContent();
      setContent(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
      setContent(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const artists = content?.artists ?? [];
  const releases = content?.releases ?? [];
  const shows = sortShowsChronological(content?.shows ?? []);
  const tickerItems = content?.tickerItems ?? [];
  const siteImages = content?.siteImages ?? defaultImages;
  const shopUrl = content?.settings?.shopUrl ?? "";

  const value = useMemo<ContentContextValue>(() => {
    const artistBySlug = (slug: string) =>
      artists.find((artist) => artist.slug === slug);

    const releaseById = (id: string) =>
      releases.find((release) => release.id === id);

    const releasesFor = (slug: string) =>
      releases
        .filter((release) => release.artistSlug === slug)
        .sort((a, b) => b.date.localeCompare(a.date));

    const shopReleases = () =>
      releasesInShopOrder(releases, content?.settings?.shopOrder);

    const showsFor = (slug: string) =>
      shows.filter((show) => show.artistSlug === slug);

    return {
      loading,
      error,
      content,
      artists,
      releases,
      shows,
      tickerItems,
      siteImages,
      shopUrl,
      artistBySlug,
      releaseById,
      releasesFor,
      shopReleases,
      showsFor,
      reload,
    };
  }, [
    artists,
    releases,
    shows,
    tickerItems,
    siteImages,
    shopUrl,
    loading,
    error,
    content,
    reload,
    content?.settings?.shopOrder,
  ]);

  return (
    <ContentContext.Provider value={value}>{children}</ContentContext.Provider>
  );
}

export function useContent() {
  const ctx = useContext(ContentContext);
  if (!ctx) {
    throw new Error("useContent must be used within ContentProvider");
  }
  return ctx;
}