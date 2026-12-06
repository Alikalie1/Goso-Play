import type { LocalTrack } from '@/lib/library';

let localTracks: LocalTrack[] = [];

export function setLocalTracks(tracks: LocalTrack[]): void {
  const updatedTracks = new Map(localTracks.map((track) => [track.track_key, track]));
  for (const track of tracks) updatedTracks.set(track.track_key, track);
  localTracks = Array.from(updatedTracks.values());
}

export function findLocal(trackKey: string): LocalTrack | undefined {
  return localTracks.find((track) => track.track_key === trackKey);
}
