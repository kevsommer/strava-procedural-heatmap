import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { Activity } from "../../types";
import { formatDate, formatDuration, formatKm, formatPace } from "../../format";
import RouteLayer, { type RouteStyle } from "./RouteLayer";
import "./Player.css";

const SPEEDS = [1, 2, 5, 10, 25, 50, 100]; // runs per second

// OpenStreetMap tiles need no key; the dark and light looks come from CSS filters.
const OSM = {
  url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};
const COLOURS = [
  { name: "Sky", value: "#38bdf8" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Emerald", value: "#34d399" },
  { name: "Amber", value: "#fbbf24" },
  { name: "Rose", value: "#fb7185" },
  { name: "White", value: "#fafafa" },
];

const MAP_STYLES = {
  dark: { label: "Dark", ...OSM, className: "tiles--dark" },
  light: { label: "Light", ...OSM, className: "tiles--light" },
  osm: { label: "Streets", ...OSM, className: "" },
} as const;
type MapStyleKey = keyof typeof MAP_STYLES;

const Player = ({ activities, onExit }: { activities: Activity[]; onExit?: () => void }) => {
  const total = activities.length;
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [mapStyle, setMapStyle] = useState<MapStyleKey>("dark");
  const [follow, setFollow] = useState(true);
  const [look, setLook] = useState<RouteStyle>({ color: "#38bdf8", weight: 2, opacity: 0.4 });
  const [showSettings, setShowSettings] = useState(false);

  const speed = SPEEDS[speedIndex];

  // running totals, so the card can show "so far"
  const cumulativeKm = useMemo(() => {
    let sum = 0;
    return activities.map((a) => (sum += a.distance / 1000));
  }, [activities]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setCount((c) => {
        if (c >= total) {
          setPlaying(false);
          return c;
        }
        return c + 1;
      });
    }, 1000 / speed);
    return () => clearInterval(timer);
  }, [playing, speed, total]);

  const step = (delta: number) => {
    setPlaying(false);
    setCount((c) => Math.min(total, Math.max(0, c + delta)));
  };
  const togglePlay = () => {
    if (count >= total) setCount(0);
    setPlaying((p) => !p);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT" && (e.target as HTMLInputElement).type !== "range") return;
      if (e.code === "Space") { e.preventDefault(); togglePlay(); }
      else if (e.key === "ArrowRight") step(e.shiftKey ? 10 : 1);
      else if (e.key === "ArrowLeft") step(e.shiftKey ? -10 : -1);
      else if (e.key === "+" || e.key === "=") setSpeedIndex((i) => Math.min(SPEEDS.length - 1, i + 1));
      else if (e.key === "-") setSpeedIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const jumpToDate = (value: string) => {
    if (!value) return;
    const index = activities.findIndex((a) => a.start.slice(0, 10) > value);
    setPlaying(false);
    setCount(index === -1 ? total : index);
  };

  const current = count > 0 ? activities[count - 1] : undefined;
  const first = activities[0];
  const last = activities[total - 1];
  const tiles = MAP_STYLES[mapStyle];

  return (
    <div className={`player player--${mapStyle}`}>
      <MapContainer
        center={first.points[0]}
        zoom={12}
        zoomControl={false}
        preferCanvas
        doubleClickZoom={false}
        className="player__map"
      >
        <TileLayer key={mapStyle} url={tiles.url} attribution={tiles.attribution} className={tiles.className} />
        <RouteLayer activities={activities} count={count} style={look} follow={follow} highlight={mapStyle === "dark" ? "#ffffff" : "#09090b"} />
      </MapContainer>

      <div className="player__card">
        {current ? (
          <>
            <div className="player__card-date">{formatDate(current.start)}</div>
            <div className="player__card-name">{current.name}</div>
            <div className="player__card-stats">
              <div><strong>{formatKm(current.distance)}</strong><span>km</span></div>
              <div><strong>{formatDuration(current.movingTime)}</strong><span>time</span></div>
              <div><strong>{formatPace(current.distance, current.movingTime)}</strong><span>pace</span></div>
            </div>
            <div className="player__card-total">
              Run {count} of {total} · {Math.round(cumulativeKm[count - 1]).toLocaleString("en-GB")} km so far
            </div>
          </>
        ) : (
          <>
            <div className="player__card-name">{total} runs</div>
            <div className="player__card-total">
              {formatDate(first.start).slice(5, 17)} – {formatDate(last.start).slice(5, 17)}
            </div>
          </>
        )}
      </div>

      <div className="player__top-right">
        {onExit && <button onClick={onExit}>Exit</button>}
        <button onClick={() => setShowSettings((s) => !s)} aria-expanded={showSettings}>Customise</button>
      </div>

      {showSettings && (
        <div className="player__settings">
          <label>Map
            <select value={mapStyle} onChange={(e) => setMapStyle(e.target.value as MapStyleKey)}>
              {Object.entries(MAP_STYLES).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
            </select>
          </label>
          <label>Line colour
            <span className="player__swatches">
              {COLOURS.map((c) => (
                <button
                  key={c.value}
                  title={c.name}
                  aria-label={c.name}
                  aria-pressed={look.color === c.value}
                  style={{ background: c.value }}
                  onClick={() => setLook({ ...look, color: c.value })}
                />
              ))}
              <input type="color" value={look.color} aria-label="Custom colour" onChange={(e) => setLook({ ...look, color: e.target.value })} />
            </span>
          </label>
          <label>Line width
            <input type="range" min={1} max={6} step={0.5} value={look.weight} onChange={(e) => setLook({ ...look, weight: +e.target.value })} />
          </label>
          <label>Line strength
            <input type="range" min={0.1} max={1} step={0.05} value={look.opacity} onChange={(e) => setLook({ ...look, opacity: +e.target.value })} />
          </label>
          <label className="player__settings-check">
            <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /> Follow the newest run
          </label>
        </div>
      )}

      <div className="player__bar">
        <div className="player__buttons">
          <button onClick={() => step(-1)} aria-label="Previous run" title="Previous (←)">⏮</button>
          <button className="player__play" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"} title="Play / pause (space)">
            {playing ? "⏸" : "▶"}
          </button>
          <button onClick={() => step(1)} aria-label="Next run" title="Next (→)">⏭</button>
        </div>

        <input
          className="player__scrubber"
          type="range"
          min={0}
          max={total}
          value={count}
          aria-label="Position in time"
          onChange={(e) => { setPlaying(false); setCount(+e.target.value); }}
        />

        <label className="player__field">
          Jump to
          <input
            type="date"
            min={first.start.slice(0, 10)}
            max={last.start.slice(0, 10)}
            value={current ? current.start.slice(0, 10) : first.start.slice(0, 10)}
            onChange={(e) => jumpToDate(e.target.value)}
          />
        </label>

        <label className="player__field">
          Speed
          <select value={speedIndex} onChange={(e) => setSpeedIndex(+e.target.value)}>
            {SPEEDS.map((s, i) => <option key={s} value={i}>{s} runs/s</option>)}
          </select>
        </label>
      </div>
    </div>
  );
};

export default Player;
