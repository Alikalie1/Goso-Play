import * as MediaLibrary from 'expo-media-library/legacy';

export const MEDIA_PAGE_SIZE = 500;
const VIDEO_PAGE_SIZE = 60;

export type LocalTrack = {
  track_key: string;
  uri: string;
  filename: string;
  title: string;
  durationMs: number;
};

export type LocalVideo = {
  video_key: string;
  asset_id: string;
  uri: string;
  filename: string;
  title: string;
  durationMs: number;
};

export type MediaPage<T> = {
  items: T[];
  cursor: string | null;
  hasNextPage: boolean;
};

function titleFromFilename(filename: string): string {
  return filename.replace(/\.[^.]+$/, '') || filename;
}

function durationInMilliseconds(durationSeconds: number): number {
  return Math.max(0, Math.round(durationSeconds * 1000));
}

export async function getAudioPage(cursor?: string): Promise<MediaPage<LocalTrack>> {
  const page = await MediaLibrary.getAssetsAsync({
    first: MEDIA_PAGE_SIZE,
    after: cursor,
    mediaType: MediaLibrary.MediaType.audio,
  });

  const tracks = page.assets.map((asset) => {
    const durationMs = durationInMilliseconds(asset.duration);
    return {
      track_key: `${asset.filename.toLowerCase()}|${durationMs}`,
      uri: asset.uri,
      filename: asset.filename,
      title: titleFromFilename(asset.filename),
      durationMs,
    };
  });

  return {
    items: tracks,
    cursor: page.hasNextPage ? page.endCursor : null,
    hasNextPage: page.hasNextPage,
  };
}

export async function getVideoPage(cursor?: string): Promise<MediaPage<LocalVideo>> {
  const page = await MediaLibrary.getAssetsAsync({
    first: VIDEO_PAGE_SIZE,
    after: cursor,
    mediaType: MediaLibrary.MediaType.video,
  });

  const videos = page.assets.map((asset) => {
    const durationMs = durationInMilliseconds(asset.duration);
    return {
      video_key: `${asset.filename.toLowerCase()}|${durationMs}`,
      asset_id: asset.id,
      uri: asset.uri,
      filename: asset.filename,
      title: titleFromFilename(asset.filename),
      durationMs,
    };
  });

  return {
    items: videos,
    cursor: page.hasNextPage ? page.endCursor : null,
    hasNextPage: page.hasNextPage,
  };
}
