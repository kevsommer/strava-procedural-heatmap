export type LatLng = [number, number];

export interface Activity {
  id: string | number;
  name: string;
  type: string;
  /** ISO timestamp, local time of the athlete */
  start: string;
  /** metres */
  distance: number;
  /** seconds */
  movingTime: number;
  points: LatLng[];
}
