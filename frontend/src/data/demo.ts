import type { Activity, LatLng } from "../types";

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

const HOMES: LatLng[] = [
  [52.5163, 13.3777], // around the Tiergarten
  [52.4934, 13.4234], // Kreuzberg
  [52.5416, 13.4122], // Prenzlauer Berg
];

function makeLoop(rand: () => number, home: LatLng, km: number): LatLng[] {
  const stepM = 110;
  const steps = Math.round((km * 1000) / stepM);
  const mPerDegLat = 111_320;
  const mPerDegLng = mPerDegLat * Math.cos((home[0] * Math.PI) / 180);

  // Walk along a street grid (rotated a bit, like most cities): go straight,
  // turn 90° now and then, and head back towards home in the second half.
  const gridAngle = 0.35;
  let dir = Math.floor(rand() * 4);
  let x = 0; // metres east of home
  let y = 0; // metres north of home
  const points: LatLng[] = [[home[0], home[1]]];
  for (let i = 0; i < steps; i++) {
    if (i > 2 && rand() < 0.16) {
      const left = (dir + 1) % 4;
      const right = (dir + 3) % 4;
      if (i > steps / 2) {
        const dist = (d: number) => Math.hypot(x + Math.cos(gridAngle + (d * Math.PI) / 2) * stepM, y + Math.sin(gridAngle + (d * Math.PI) / 2) * stepM);
        dir = dist(left) < dist(right) ? left : right;
      } else {
        dir = rand() < 0.5 ? left : right;
      }
    }
    const a = gridAngle + (dir * Math.PI) / 2;
    x += Math.cos(a) * stepM + (rand() - 0.5) * 6;
    y += Math.sin(a) * stepM + (rand() - 0.5) * 6;
    points.push([home[0] + y / mPerDegLat, home[1] + x / mPerDegLng]);
  }
  return points;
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
      points: makeLoop(rand, HOMES[Math.floor(rand() * HOMES.length)], km),
    });
  }
  return activities;
}
