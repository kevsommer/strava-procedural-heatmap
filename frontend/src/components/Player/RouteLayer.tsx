import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import type { Activity } from "../../types";

export interface RouteStyle {
  color: string;
  weight: number;
  opacity: number;
}

interface Props {
  activities: Activity[];
  /** how many activities are drawn (the first `count`) */
  count: number;
  style: RouteStyle;
  follow: boolean;
  /** colour of the newest run */
  highlight: string;
}

/**
 * Draws the routes straight onto Leaflet instead of through React components,
 * so stepping through thousands of runs only adds or removes a few lines.
 */
const RouteLayer = ({ activities, count, style, follow, highlight }: Props) => {
  const map = useMap();
  const lines = useRef<L.Polyline[]>([]);
  const group = useRef<L.LayerGroup>();
  const renderer = useRef<L.Canvas>();
  const shown = useRef(0);

  useEffect(() => {
    renderer.current = L.canvas({ padding: 0.5 });
    group.current = L.layerGroup().addTo(map);
    return () => {
      group.current?.remove();
      lines.current = [];
      shown.current = 0;
    };
  }, [map]);

  // Start from scratch when the data changes.
  useEffect(() => {
    group.current?.clearLayers();
    lines.current = [];
    shown.current = 0;
  }, [activities]);

  useEffect(() => {
    const layer = group.current;
    if (!layer) return;
    const previous = shown.current;

    // add or remove lines until `count` lines are on the map
    while (lines.current.length > count) layer.removeLayer(lines.current.pop()!);
    for (let i = lines.current.length; i < count; i++) {
      const line = L.polyline(activities[i].points, { renderer: renderer.current, ...past(style) });
      line.addTo(layer);
      lines.current.push(line);
    }

    // the newest run stands out
    if (previous > 0 && previous <= lines.current.length) lines.current[previous - 1].setStyle(past(style));
    const latest = lines.current[count - 1];
    if (latest) {
      latest.setStyle({ color: highlight, weight: style.weight + 2, opacity: 1 });
      latest.bringToFront();
      if (follow) {
        const bounds = latest.getBounds();
        if (!map.getBounds().intersects(bounds)) {
          if (Math.abs(count - previous) > 1) map.setView(bounds.getCenter(), map.getZoom(), { animate: false });
          else map.panTo(bounds.getCenter());
        }
      }
    }
    shown.current = count;
  }, [activities, count, map, follow, highlight]); // eslint-disable-line react-hooks/exhaustive-deps

  // restyle everything when the look changes
  useEffect(() => {
    lines.current.forEach((line, i) => {
      line.setStyle(i === lines.current.length - 1 ? { color: highlight, weight: style.weight + 2, opacity: 1 } : past(style));
    });
  }, [style, highlight]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
};

const past = (s: RouteStyle) => ({ color: s.color, weight: s.weight, opacity: s.opacity });

export default RouteLayer;
