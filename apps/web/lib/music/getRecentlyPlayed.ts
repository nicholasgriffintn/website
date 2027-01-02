import { getRecentlyPlayed as getAppleMusicRecentlyPlayed } from "@/lib/apple-music/getRecentlyPlayed";
import { createWidgetStyles } from "@/lib/apple-music/artwork";
import { getRecentlyPlayed as getListenBrainzRecentlyPlayed } from "@/lib/listenbrainz/getRecentlyPlayed";
import { getMusicWidgetProvider } from "@/lib/music/provider";
import type { CacheRequestContext } from "@/lib/cache";
import type { RecentTracks as AppleMusicRecentTracks } from "@/types/apple-music";
import type { ListenBrainzListen, ListenBrainzRecentListens } from "@/types/listenbrainz";
import type { MusicWidgetData, MusicWidgetTrack } from "@/types/music";

function getAppleMusicArtworkUrl(track: AppleMusicRecentTracks[number]) {
  const artworkUrl = track.attributes.artwork.url;

  return artworkUrl ? artworkUrl.replace("{w}", "700").replace("{h}", "245") : null;
}

function normaliseAppleMusicTracks(tracks: AppleMusicRecentTracks | null): MusicWidgetData | null {
  if (!tracks?.length) {
    return null;
  }

  return {
    provider: "apple-music",
    tracks: tracks.map((track) => ({
      id: track.id,
      name: track.attributes.name,
      artistName: track.attributes.artistName,
      albumName: track.attributes.albumName,
      url: track.attributes.url,
      artworkUrl: getAppleMusicArtworkUrl(track),
      previewUrl: track.attributes.previews[0]?.url ?? null,
      isNowPlaying: false,
    })),
    style: createWidgetStyles(tracks[0]?.attributes.artwork),
  };
}

function getListenBrainzArtworkUrl({ track_metadata: { mbid_mapping } }: ListenBrainzListen) {
  return mbid_mapping?.caa_id && mbid_mapping.caa_release_mbid
    ? `https://coverartarchive.org/release/${mbid_mapping.caa_release_mbid}/${mbid_mapping.caa_id}-500.jpg`
    : null;
}

function getListenBrainzTrackUrl({
  track_metadata: { additional_info, mbid_mapping },
}: ListenBrainzListen) {
  const link = additional_info?.spotify_id || additional_info?.origin_url;

  if (link?.startsWith("https://")) {
    return link;
  }

  const recording = mbid_mapping?.recording_mbid ?? additional_info?.recording_mbid;

  return recording ? `https://musicbrainz.org/recording/${recording}` : null;
}

function normaliseListenBrainzTrack(
  listen: ListenBrainzListen,
  isNowPlaying: boolean,
): MusicWidgetTrack {
  const { artist_name, track_name, release_name } = listen.track_metadata;

  return {
    id: `${artist_name}-${track_name}-${isNowPlaying ? "now" : listen.listened_at}`,
    name: track_name,
    artistName: artist_name,
    albumName: release_name ?? "",
    url: getListenBrainzTrackUrl(listen),
    artworkUrl: getListenBrainzArtworkUrl(listen),
    previewUrl: null,
    isNowPlaying,
  };
}

function normaliseListenBrainzTracks(
  data: ListenBrainzRecentListens | null,
  limit: number,
): MusicWidgetData | null {
  const tracks = [
    ...(data?.nowPlaying ? [normaliseListenBrainzTrack(data.nowPlaying, true)] : []),
    ...(data?.listens ?? []).map((listen) => normaliseListenBrainzTrack(listen, false)),
  ].slice(0, limit);

  return tracks.length > 0 ? { provider: "listenbrainz", tracks } : null;
}

export async function getRecentlyPlayedMusic(
  limit = 10,
  cacheContext?: CacheRequestContext,
): Promise<MusicWidgetData | null> {
  const provider = getMusicWidgetProvider();

  if (provider === "listenbrainz") {
    const musicData = await getListenBrainzRecentlyPlayed(limit, cacheContext);
    return normaliseListenBrainzTracks(musicData, limit);
  }

  const musicData = await getAppleMusicRecentlyPlayed(limit, cacheContext);
  return normaliseAppleMusicTracks(musicData);
}
