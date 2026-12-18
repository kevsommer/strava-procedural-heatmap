// Procedural "city": a bent, jittered street network that runners walk along.
// Every run shares the same network, so favourite streets get run over again, as in real life.

export type XY = [number, number];
type Node = [number, number];

function hash(a: number, b: number, c: number) {
  let h = Math.imul(a + 1013, 374761393) ^ Math.imul(b + 7919, 668265263) ^ Math.imul(c + 104729, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function createNetwork(spacing: number, seed = 1, rotation = 0.35) {
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const wave = spacing * 15;
  const bend = spacing * 0.4;

  const pos = (i: number, j: number): XY => {
    let x = i * spacing + (hash(i, j, seed) - 0.5) * spacing * 0.3;
    let y = j * spacing + (hash(i, j, seed + 1) - 0.5) * spacing * 0.3;
    // gentle waves, so streets are not straight lines
    const wx = x + bend * Math.sin(y / wave);
    const wy = y + bend * Math.sin(x / wave + 1.3);
    x = wx;
    y = wy;
    return [x * cos - y * sin, x * sin + y * cos];
  };

  const hasEdge = (a: Node, b: Node) => {
    const [lo, hi] = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a];
    const diagonal = a[0] !== b[0] && a[1] !== b[1];
    return hash(lo[0] * 31 + hi[0], lo[1] * 31 + hi[1], seed + 2) < (diagonal ? 0.05 : 0.9);
  };

  const neighbours = (i: number, j: number): Node[] => {
    const out: Node[] = [];
    for (let di = -1; di <= 1; di++)
      for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        if (hasEdge([i, j], [i + di, j + dj])) out.push([i + di, j + dj]);
      }
    return out;
  };

  return { pos, neighbours, spacing };
}
export type Network = ReturnType<typeof createNetwork>;

/** Chaikin corner cutting: turns a jagged polyline into a smooth one. */
export function smooth(points: XY[], rounds = 2): XY[] {
  let pts = points;
  for (let r = 0; r < rounds; r++) {
    const next: XY[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      next.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
  }
  return pts;
}

/**
 * A run starting at `start` that follows streets for roughly `targetLength`
 * (same unit as the network spacing), usually heading home in the second half.
 */
export function walkRoute(net: Network, rand: () => number, start: Node, targetLength: number): XY[] {
  const home = net.pos(start[0], start[1]);
  const visited = new Set<string>([start.join(",")]);
  const nodes: Node[] = [start];
  let prev: Node | null = null;
  let cur: Node = start;
  let travelled = 0;
  const key = (n: Node) => n.join(",");

  for (let guard = 0; guard < 4000; guard++) {
    const p = net.pos(cur[0], cur[1]);
    let options = net.neighbours(cur[0], cur[1]);
    const forward = options.filter((n) => !prev || n[0] !== prev[0] || n[1] !== prev[1]);
    if (forward.length) options = forward;
    if (!options.length) break;

    const heading = prev ? Math.atan2(p[1] - net.pos(prev[0], prev[1])[1], p[0] - net.pos(prev[0], prev[1])[0]) : rand() * Math.PI * 2;
    const homePull = 3.2 * Math.max(0, (travelled / targetLength - 0.4) / 0.6);

    const weights = options.map((n) => {
      const q = net.pos(n[0], n[1]);
      const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
      let w = Math.exp(3.2 * Math.cos(angle - heading)); // keep going roughly straight
      if (visited.has(key(n))) w *= 0.12; // prefer new streets
      const toHome = Math.atan2(home[1] - p[1], home[0] - p[0]);
      w *= Math.exp(homePull * Math.cos(angle - toHome));
      return w;
    });
    let r = rand() * weights.reduce((a, b) => a + b, 0);
    let chosen = options[options.length - 1];
    for (let i = 0; i < options.length; i++) {
      r -= weights[i];
      if (r <= 0) { chosen = options[i]; break; }
    }

    const q = net.pos(chosen[0], chosen[1]);
    travelled += Math.hypot(q[0] - p[0], q[1] - p[1]);
    prev = cur;
    cur = chosen;
    visited.add(key(cur));
    nodes.push(cur);

    const toHomeDist = Math.hypot(q[0] - home[0], q[1] - home[1]);
    if (travelled >= targetLength && toHomeDist < net.spacing * 2.5) break;
    if (travelled >= targetLength * 1.3) break;
  }

  return smooth(nodes.map((n) => net.pos(n[0], n[1])));
}
