import axios from "axios";
import { decode } from "@googlemaps/polyline-codec";
import type { Activity } from "../types";

const PER_PAGE = 200;

/**
 * Fetches every activity: keeps asking for the next page until Strava returns an
 * empty one (a short page does not mean it was the last).
 */
export async function fetchStravaActivities(
  token: string,
  onProgress?: (loaded: number) => void
): Promise<Activity[]> {
  const activities: Activity[] = [];

  for (let page = 1; ; page++) {
    const res = await axios.get("https://www.strava.com/api/v3/athlete/activities", {
      headers: { Authorization: `Bearer ${token}` },
      params: { per_page: PER_PAGE, page },
    });
    const items: any[] = res.data;
    if (items.length === 0) break;

    for (const a of items) {
      if (a.type !== "Run" || !a.map?.summary_polyline) continue;
      activities.push({
        id: a.id,
        name: a.name,
        type: a.type,
        start: a.start_date_local,
        distance: a.distance,
        movingTime: a.moving_time,
        points: decode(a.map.summary_polyline),
      });
    }
    onProgress?.(activities.length);
  }

  return activities.sort((a, b) => a.start.localeCompare(b.start));
}

export function describeStravaError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.message;
    const status = err.response?.status;
    if (status === 401) return "Your Strava login has expired. Please connect again.";
    return `Strava said: ${msg ?? err.message}${status ? ` (${status})` : ""}`;
  }
  return String(err);
}
