import { CacheManager } from "@/lib/cache";
import type { CacheRequestContext } from "@/lib/cache";
import { getEnvValue } from "@/lib/env";
import { parsePositiveIntegerInRange } from "@/lib/numbers";
import type { ListenBrainzListens, ListenBrainzRecentListens } from "@/types/listenbrainz";

const LISTENBRAINZ_API_URL = "https://api.listenbrainz.org/1/user";

const listenBrainzCache = new CacheManager<ListenBrainzRecentListens | null>({
  duration: 5 * 60 * 1000,
  maxEntries: 20,
  namespace: "listenbrainz-api",
});

async function fetchListens(path: string): Promise<ListenBrainzListens | null> {
  const response = await fetch(`${LISTENBRAINZ_API_URL}/${path}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "NGWeb",
    },
  });

  if (!response.ok) {
    console.error("ListenBrainz API error", response.status, response.statusText);
    return null;
  }

  if (!response.headers.get("content-type")?.includes("application/json")) {
    console.error("ListenBrainz API did not answer with JSON");
    return null;
  }

  return (await response.json()) as ListenBrainzListens;
}

export async function getRecentlyPlayed(
  limit = 10,
  cacheContext?: CacheRequestContext,
): Promise<ListenBrainzRecentListens | null> {
  const username = getEnvValue("LISTENBRAINZ_USERNAME")?.trim();

  if (!username) {
    console.error("Missing ListenBrainz username in environment variables");
    return null;
  }

  const safeLimit = parsePositiveIntegerInRange(limit, {
    min: 1,
    max: 100,
    fallback: 10,
  });
  const user = encodeURIComponent(username);

  return listenBrainzCache.upsert(
    `recent_listens_${user}_${safeLimit}`,
    async () => {
      const [recent, playing] = await Promise.all([
        fetchListens(`${user}/listens?count=${safeLimit}`),
        fetchListens(`${user}/playing-now`).catch(() => null),
      ]);

      if (!recent) {
        return null;
      }

      return {
        nowPlaying: playing?.payload.listens[0] ?? null,
        listens: recent.payload.listens,
      };
    },
    cacheContext,
  );
}
