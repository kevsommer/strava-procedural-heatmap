import { gunzipSync, unzip } from "fflate";
import FitParser from "fit-file-parser";
import type { Activity, LatLng } from "../types";

/** Everything parsed from one route file. */
interface Track {
  name?: string;
  points: LatLng[];
  startMs?: number;
  endMs?: number;
}

const MAX_POINTS = 400;

// ---------------------------------------------------------------- file formats

const num = (s: string | undefined) => (s === undefined ? NaN : parseFloat(s));
const attr = (tag: string, name: string) => tag.match(new RegExp(`${name}="([^"]+)"`))?.[1];
const text = (xml: string, tag: string) => xml.match(new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`))?.[1]?.trim();

export function parseGpx(xml: string): Track {
  const points: LatLng[] = [];
  const times: number[] = [];
  for (const m of xml.matchAll(/<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/g)) {
    const lat = num(attr(m[1], "lat"));
    const lon = num(attr(m[1], "lon"));
    if (Number.isNaN(lat) || Number.isNaN(lon)) continue;
    points.push([lat, lon]);
    const t = Date.parse(text(m[2], "time") ?? "");
    if (!Number.isNaN(t)) times.push(t);
  }
  const trk = xml.match(/<trk>([\s\S]*?)<trkseg/)?.[1] ?? "";
  return { name: text(trk, "name"), points, startMs: times[0], endMs: times[times.length - 1] };
}

export function parseTcx(xml: string): Track {
  const points: LatLng[] = [];
  const times: number[] = [];
  for (const m of xml.matchAll(/<Trackpoint>([\s\S]*?)<\/Trackpoint>/g)) {
    const lat = num(text(m[1], "LatitudeDegrees"));
    const lon = num(text(m[1], "LongitudeDegrees"));
    if (Number.isNaN(lat) || Number.isNaN(lon)) continue;
    points.push([lat, lon]);
    const t = Date.parse(text(m[1], "Time") ?? "");
    if (!Number.isNaN(t)) times.push(t);
  }
  return { points, startMs: times[0], endMs: times[times.length - 1] };
}

export async function parseFit(bytes: Uint8Array): Promise<Track> {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const data = await new FitParser({ force: true }).parseAsync(buffer);
  const points: LatLng[] = [];
  const times: number[] = [];
  for (const r of data.records ?? []) {
    const lat = (r as any).position_lat;
    const lon = (r as any).position_long;
    if (typeof lat !== "number" || typeof lon !== "number") continue;
    points.push([lat, lon]);
    const t = r.timestamp ? new Date(r.timestamp as any).getTime() : NaN;
    if (!Number.isNaN(t)) times.push(t);
  }
  return { points, startMs: times[0], endMs: times[times.length - 1] };
}

// ------------------------------------------------------------------ small helpers

/** Minimal CSV reader (handles quotes and newlines inside quotes). */
export function parseCsv(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (quoted) {
      if (c === '"' && csv[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && csv[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const toRad = (d: number) => (d * Math.PI) / 180;
function distanceMetres(points: LatLng[]) {
  let sum = 0;
  for (let i = 1; i < points.length; i++) {
    const [la1, lo1] = points[i - 1];
    const [la2, lo2] = points[i];
    const a = Math.sin(toRad(la2 - la1) / 2) ** 2 + Math.cos(toRad(la1)) * Math.cos(toRad(la2)) * Math.sin(toRad(lo2 - lo1) / 2) ** 2;
    sum += 6371000 * 2 * Math.asin(Math.sqrt(a));
  }
  return sum;
}

function thin(points: LatLng[]): LatLng[] {
  if (points.length <= MAX_POINTS) return points;
  const stride = points.length / MAX_POINTS;
  const out: LatLng[] = [];
  for (let i = 0; i < MAX_POINTS; i++) out.push(points[Math.floor(i * stride)]);
  out.push(points[points.length - 1]);
  return out;
}

/** "2024-05-03T07:12:00Z"-style string holding the *local* clock time. */
export function toLocalIso(ms: number) {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}Z`;
}

const tick = () => new Promise<void>((r) => setTimeout(r));

const unzipFiles = (data: Uint8Array) =>
  new Promise<Record<string, Uint8Array>>((resolve, reject) =>
    unzip(data, { filter: (f) => !f.name.endsWith("/") && /^(.*\/)?(activities\.csv|activities\/.+)$/.test(f.name) }, (err, files) =>
      err ? reject(err) : resolve(files)
    )
  );

async function readTrack(name: string, bytes: Uint8Array): Promise<Track | null> {
  let n = name.toLowerCase();
  if (n.endsWith(".gz")) {
    bytes = gunzipSync(bytes);
    n = n.slice(0, -3);
  }
  if (n.endsWith(".gpx")) return parseGpx(new TextDecoder().decode(bytes));
  if (n.endsWith(".tcx")) return parseTcx(new TextDecoder().decode(bytes));
  if (n.endsWith(".fit")) return parseFit(bytes);
  return null;
}

// -------------------------------------------------------------------- the import

export interface ImportResult {
  activities: Activity[];
  skipped: number;
}

/** Reads a Strava export (.zip) or loose GPX / TCX / FIT files. */
export async function importFiles(
  files: File[],
  onProgress?: (done: number, total: number) => void
): Promise<ImportResult> {
  const entries = new Map<string, Uint8Array>(); // path -> bytes
  let csv: string[][] | undefined;

  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (file.name.toLowerCase().endsWith(".zip")) {
      for (const [path, data] of Object.entries(await unzipFiles(bytes))) {
        if (path.toLowerCase().endsWith("activities.csv")) csv = parseCsv(new TextDecoder().decode(data));
        else entries.set(path.replace(/^.*?activities\//, "activities/"), data);
      }
    } else if (file.name.toLowerCase() === "activities.csv") {
      csv = parseCsv(new TextDecoder().decode(bytes));
    } else {
      entries.set(file.name, bytes);
    }
  }

  // what the spreadsheet knows about each file
  const info = new Map<string, { id: string; name: string; type: string; dateMs: number; movingTime: number }>();
  if (csv && csv.length > 1) {
    const head = csv[0];
    const col = (label: string) => head.indexOf(label);
    const iId = col("Activity ID"), iName = col("Activity Name"), iType = col("Activity Type");
    const iDate = col("Activity Date"), iFile = col("Filename"), iMoving = head.lastIndexOf("Moving Time");
    for (const r of csv.slice(1)) {
      if (!r[iFile]) continue;
      info.set(r[iFile], {
        id: r[iId], name: r[iName], type: r[iType],
        dateMs: Date.parse(r[iDate]), movingTime: iMoving >= 0 ? parseFloat(r[iMoving]) : NaN,
      });
    }
  }

  const todo = [...entries.keys()].filter((path) => {
    const meta = info.get(path);
    return meta ? /run/i.test(meta.type) : /\.(gpx|tcx|fit)(\.gz)?$/i.test(path);
  });

  const activities: Activity[] = [];
  let skipped = 0;
  for (let i = 0; i < todo.length; i++) {
    const path = todo[i];
    const meta = info.get(path);
    try {
      const track = await readTrack(path, entries.get(path)!);
      const startMs = track?.startMs ?? meta?.dateMs;
      if (!track || track.points.length < 2 || startMs === undefined || Number.isNaN(startMs)) { skipped++; continue; }
      const elapsed = track.startMs && track.endMs ? (track.endMs - track.startMs) / 1000 : 0;
      activities.push({
        id: meta?.id || path,
        name: meta?.name || track.name || path.split("/").pop()!.replace(/\.(gpx|tcx|fit)(\.gz)?$/i, ""),
        type: "Run",
        start: toLocalIso(startMs),
        distance: distanceMetres(track.points),
        movingTime: meta && !Number.isNaN(meta.movingTime) ? meta.movingTime : elapsed,
        points: thin(track.points),
      });
    } catch {
      skipped++;
    }
    onProgress?.(i + 1, todo.length);
    if (i % 10 === 0) await tick();
  }

  activities.sort((a, b) => a.start.localeCompare(b.start));
  return { activities, skipped };
}
