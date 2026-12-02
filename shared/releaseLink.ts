import {
  fetchSpotifyReleaseFromEmbed,
  fetchSpotifyReleaseImport,
  parseSpotifyUrl,
} from "./spotify.js";
import type { SpotifyReleaseImport } from "./spotify.js";
import { fetchReleaseFromPage } from "./pageReleaseScrape.js";

function spotifyCredentials() {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return null;
  }
  return { clientId, clientSecret };
}

function normalizeUrl(input: string) {
  const trimmed = input.trim();
  return trimmed.includes("://") ? trimmed : `https://${trimmed}`;
}

export async function importReleaseFromLink(link: string): Promise<SpotifyReleaseImport> {
  const url = link.trim();
  if (!url) {
    throw new Error("Paste a release link first.");
  }

  if (parseSpotifyUrl(url)) {
    try {
      return await fetchSpotifyReleaseFromEmbed(url);
    } catch (embedError) {
      const creds = spotifyCredentials();
      if (creds) {
        return fetchSpotifyReleaseImport(url, creds.clientId, creds.clientSecret);
      }
      throw embedError;
    }
  }

  return fetchReleaseFromPage(normalizeUrl(url));
}