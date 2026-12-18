export const formatDate = (iso: string) =>
  new Date(iso.replace("Z", "")).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const formatKm = (metres: number) => (metres / 1000).toFixed(1);

export function formatDuration(seconds: number) {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(h ? 2 : 1, "0");
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatPace(metres: number, seconds: number) {
  if (!metres) return "–";
  const perKm = Math.round(seconds / (metres / 1000));
  return `${Math.floor(perKm / 60)}:${String(perKm % 60).padStart(2, "0")} /km`;
}

export const formatDay = (iso: string) =>
  new Date(iso.replace("Z", "")).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
