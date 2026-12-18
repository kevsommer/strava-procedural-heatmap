import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { Activity } from "../../types";
import { formatDate, formatDay, formatDuration, formatKm, formatPace } from "../../format";
import RouteLayer, { type RouteStyle } from "./RouteLayer";
import { ArrowLeftIcon, CalendarIcon, PauseIcon, PlayIcon, SkipBackIcon, SkipForwardIcon, SlidersIcon } from "./icons";
import "./Player.css";

const SPEEDS = [1, 2, 5, 10, 25, 50, 100]; // runs per second

const COLOURS = [
  { name: "Red", value: "#ef4444" },
  { name: "Orange", value: "#f97316" },
  { name: "Amber", value: "#fbbf24" },
  { name: "Green", value: "#22c55e" },
  { name: "Sky", value: "#38bdf8" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Purple", value: "#a855f7" },
  { name: "Black", value: "#18181b" },
  { name: "White", value: "#fafafa" },
];

const DEFAULT_LOOK: RouteStyle = { color: "#ef4444", weight: 2, opacity: 0.45 };
const DEFAULT_NEWEST = "#a855f7";

// OpenStreetMap tiles need no key; the dark look comes from a CSS filter.
const OSM = {
  url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};
const MAP_STYLES = {
  osm: { label: "Streets", ...OSM, className: "" },
  light: { label: "Light", ...OSM, className: "tiles--light" },
  dark: { label: "Dark", ...OSM, className: "tiles--dark" },
} as const;
type MapStyleKey = keyof typeof MAP_STYLES;

const Segmented = <T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) => (
  <div className="player__segmented" role="group" aria-label={label}>
    {options.map((o) => (
      <button key={String(o.value)} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
        {o.label}
      </button>
    ))}
  </div>
);

const Swatches = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) => (
  <div className="player__swatches" role="group" aria-label={label}>
    {COLOURS.map((c) => (
      <button
        key={c.value}
        title={c.name}
        aria-label={c.name}
        aria-pressed={value.toLowerCase() === c.value}
        style={{ background: c.value }}
        onClick={() => onChange(c.value)}
      />
    ))}
  </div>
);

const Player = ({ activities, onExit }: { activities: Activity[]; onExit?: () => void }) => {
  const total = activities.length;
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [mapStyle, setMapStyle] = useState<MapStyleKey>("osm");
  const [follow, setFollow] = useState(true);
  const [look, setLook] = useState<RouteStyle>(DEFAULT_LOOK);
  const [newest, setNewest] = useState(DEFAULT_NEWEST);
  const [showSettings, setShowSettings] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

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
      const target = e.target as HTMLInputElement;
      if (target.tagName === "INPUT" && target.type !== "range") return;
      if (e.code === "Escape") setShowSettings(false);
      else if (e.code === "Space" && target.tagName !== "BUTTON") { e.preventDefault(); togglePlay(); }
      else if (e.key === "ArrowRight" && target.type !== "range") step(e.shiftKey ? 10 : 1);
      else if (e.key === "ArrowLeft" && target.type !== "range") step(e.shiftKey ? -10 : -1);
      else if (e.key === "+" || e.key === "=") setSpeedIndex((i) => Math.min(SPEEDS.length - 1, i + 1));
      else if (e.key === "-") setSpeedIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    if (!showSettings) return;
    const onDown = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) setShowSettings(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [showSettings]);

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
  const progress = (value: number, min: number, max: number) => ({ "--p": `${((value - min) / (max - min)) * 100}%` }) as CSSProperties;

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
        <RouteLayer activities={activities} count={count} style={look} follow={follow} highlight={newest} />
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
            <div className="player__card-date">Ready</div>
            <div className="player__card-name">{total} runs</div>
            <div className="player__card-total">
              {formatDay(first.start)} to {formatDay(last.start)}
            </div>
          </>
        )}
      </div>

      <div className="player__top-right" ref={settingsRef}>
        <div className="player__pill">
          {onExit && (
            <button className="player__ghost" onClick={onExit}>
              <ArrowLeftIcon /> Exit
            </button>
          )}
          <button
            className="player__ghost player__icon-btn"
            onClick={() => setShowSettings((s) => !s)}
            aria-expanded={showSettings}
            aria-label="Customise"
            title="Customise"
          >
            <SlidersIcon />
          </button>
        </div>

        {showSettings && (
          <div className="player__settings" role="dialog" aria-label="Customise">
            <div className="player__setting">
              <span>Map</span>
              <Segmented
                label="Map style"
                value={mapStyle}
                onChange={setMapStyle}
                options={Object.entries(MAP_STYLES).map(([value, s]) => ({ value: value as MapStyleKey, label: s.label }))}
              />
            </div>
            <div className="player__setting player__setting--stack">
              <span>Routes</span>
              <Swatches label="Route colour" value={look.color} onChange={(color) => setLook({ ...look, color })} />
            </div>
            <div className="player__setting player__setting--stack">
              <span>Newest run</span>
              <Swatches label="Newest run colour" value={newest} onChange={setNewest} />
            </div>
            <div className="player__setting player__setting--stack">
              <span>Line width <em>{look.weight}px</em></span>
              <input className="player__range" type="range" min={1} max={6} step={0.5} value={look.weight}
                style={progress(look.weight, 1, 6)} onChange={(e) => setLook({ ...look, weight: +e.target.value })} />
            </div>
            <div className="player__setting player__setting--stack">
              <span>Line strength <em>{Math.round(look.opacity * 100)}%</em></span>
              <input className="player__range" type="range" min={0.1} max={1} step={0.05} value={look.opacity}
                style={progress(look.opacity, 0.1, 1)} onChange={(e) => setLook({ ...look, opacity: +e.target.value })} />
            </div>
            <div className="player__setting">
              <span>Follow newest run</span>
              <button className="player__switch" role="switch" aria-checked={follow} onClick={() => setFollow(!follow)} aria-label="Follow newest run" />
            </div>
            <button
              className="player__reset"
              onClick={() => { setLook(DEFAULT_LOOK); setNewest(DEFAULT_NEWEST); setMapStyle("osm"); setFollow(true); }}
            >
              Reset to defaults
            </button>
          </div>
        )}
      </div>

      <div className="player__bar">
        <div className="player__timeline">
          <span className="player__timeline-label">{current ? formatDay(current.start) : "Start"}</span>
          <input
            className="player__range player__scrubber"
            type="range"
            min={0}
            max={total}
            value={count}
            style={progress(count, 0, total)}
            aria-label="Position in time"
            onChange={(e) => { setPlaying(false); setCount(+e.target.value); }}
          />
          <span className="player__timeline-label">{count} / {total}</span>
        </div>

        <div className="player__controls">
          <div className="player__transport">
            <button className="player__ghost player__icon-btn" onClick={() => step(-1)} aria-label="Previous run" title="Previous run (←)">
              <SkipBackIcon />
            </button>
            <button className="player__play" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"} title="Play / pause (space)">
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button className="player__ghost player__icon-btn" onClick={() => step(1)} aria-label="Next run" title="Next run (→)">
              <SkipForwardIcon />
            </button>
          </div>

          <div className="player__speed">
            <span>Speed</span>
            <Segmented
              label="Speed in runs per second"
              value={speedIndex}
              onChange={setSpeedIndex}
              options={SPEEDS.map((s, i) => ({ value: i, label: `${s}×` }))}
            />
          </div>

          <label className="player__date">
            <CalendarIcon />
            <span>Jump to</span>
            <input
              type="date"
              min={first.start.slice(0, 10)}
              max={last.start.slice(0, 10)}
              value={current ? current.start.slice(0, 10) : first.start.slice(0, 10)}
              onChange={(e) => jumpToDate(e.target.value)}
            />
          </label>
        </div>
      </div>
    </div>
  );
};

export default Player;
