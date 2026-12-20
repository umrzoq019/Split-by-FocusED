import type { Track } from "@/types/split";
import satMath from "./sat-math.json";

export { COMING_SOON_TRACKS } from "./coming-soon";

/**
 * Registry of all playable tracks.
 * To add a new subject, drop a `<slug>.json` file in this directory following
 * the `Track` schema, import it here, and append it to `TRACKS`.
 */
export const TRACKS: Track[] = [satMath as Track];

export const DEFAULT_TRACK_ID = TRACKS[0].id;

export function getTrackById(id: string): Track {
  return TRACKS.find((track) => track.id === id) ?? TRACKS[0];
}
