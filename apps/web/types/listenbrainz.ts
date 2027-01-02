export type ListenBrainzListen = {
  listened_at?: number;
  recording_msid?: string;
  track_metadata: {
    artist_name: string;
    track_name: string;
    release_name?: string | null;
    additional_info?: {
      origin_url?: string | null;
      spotify_id?: string | null;
      recording_mbid?: string | null;
    };
    mbid_mapping?: {
      caa_id?: number | null;
      caa_release_mbid?: string | null;
      recording_mbid?: string | null;
    } | null;
  };
};

export type ListenBrainzListens = {
  payload: {
    listens: ListenBrainzListen[];
  };
};

export type ListenBrainzRecentListens = {
  nowPlaying: ListenBrainzListen | null;
  listens: ListenBrainzListen[];
};
