import type { Activity, LatLng } from "../types";
import { createNetwork, walkRoute } from "./routes";

// Small seeded random generator, so the demo looks the same on every visit.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BASE: LatLng = [52.5163, 13.3777]; // somewhere in central Berlin
const NETWORK = createNetwork(115, 3, 0.4);
// start streets, as offsets on the street network
const HOMES: [number, number][] = [[0, 0], [13, -9], [-9, 11], [22, 8], [-20, -6]];

function makeRoute(rand: () => number, home: [number, number], km: number): LatLng[] {
  const mPerDegLat = 111_320;
  const mPerDegLng = mPerDegLat * Math.cos((BASE[0] * Math.PI) / 180);
  return walkRoute(NETWORK, rand, home, km * 1000).map(([x, y]) => [
    BASE[0] + (y + (rand() - 0.5) * 3) / mPerDegLat, // a little GPS noise
    BASE[1] + (x + (rand() - 0.5) * 3) / mPerDegLng,
  ]);
}

/** Roughly three years of made-up runs, about 3 a week. */
export function makeDemoActivities(): Activity[] {
  const rand = mulberry32(42);
  const activities: Activity[] = [];
  const day = new Date(2023, 0, 2, 7, 0);

  for (let n = 0; day < new Date(2025, 11, 31); day.setDate(day.getDate() + 1)) {
    if (rand() > 0.43) continue;

    const long = day.getDay() === 0 || rand() < 0.1;
    const km = long ? 12 + rand() * 12 : 4.5 + rand() * 6;
    const hour = long ? 8 + Math.floor(rand() * 3) : rand() < 0.5 ? 7 : 18 + Math.floor(rand() * 2);
    const when = new Date(day);
    when.setHours(hour, Math.floor(rand() * 60));

    const label = long ? "Long Run" : hour < 12 ? "Morning Run" : "Evening Run";
    const pace = 5.2 + rand() * 1.1; // min/km
    const iso = new Date(when.getTime() - when.getTimezoneOffset() * 60000).toISOString().slice(0, 19) + "Z";

    activities.push({
      id: `demo-${n++}`,
      name: label,
      type: "Run",
      start: iso,
      distance: Math.round(km * 1000),
      movingTime: Math.round(km * pace * 60),
      points: makeRoute(rand, HOMES[Math.floor(rand() * HOMES.length)], km),
    });
  }
  return activities;
}
