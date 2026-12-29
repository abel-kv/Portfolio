export type Pt = [number, number];

const hash = (n: number) => {
  const s = Math.sin(n * 91.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Evenly spaced points along a smooth curve through the given ones. */
export function smooth(way: Pt[], step = 6): Pt[] {
  const dense: Pt[] = [];
  for (let i = 0; i < way.length - 1; i++) {
    const [a, b, c, d] = [way[Math.max(0, i - 1)], way[i], way[i + 1], way[Math.min(way.length - 1, i + 2)]];
    for (let j = 0; j < 40; j++) {
      const u = j / 40;
      const f = (k: 0 | 1) =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3);
      dense.push([f(0), f(1)]);
    }
  }
  dense.push(way[way.length - 1]);
  const out: Pt[] = [dense[0]];
  let left = step;
  for (let i = 1; i < dense.length; i++) {
    let [x, y] = dense[i - 1];
    let d = Math.hypot(dense[i][0] - x, dense[i][1] - y);
    while (d >= left) {
      const t = left / d;
      x += (dense[i][0] - x) * t;
      y += (dense[i][1] - y) * t;
      out.push([x, y]);
      d -= left;
      left = step;
    }
    left -= d;
  }
  return out;
}

const at = ([x, y]: Pt) => `${x.toFixed(1)} ${y.toFixed(1)}`;
export const line = (pts: Pt[]) => "M" + pts.map(at).join("L");

/** The outline of one loaded brush stroke: presses in, thins on the run, ends in split dry bristles. */
export function stroke(pts: Pt[], width: number, seed: number): string {
  const n = pts.length;
  const left: Pt[] = [];
  const right: Pt[] = [];
  const spine = (i: number, off: number): Pt => {
    const p = pts[Math.max(0, i - 1)];
    const q = pts[Math.min(n - 1, i + 1)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [pts[i][0] - ((q[1] - p[1]) / l) * off, pts[i][1] + ((q[0] - p[0]) / l) * off];
  };
  const load = (t: number) => {
    const press = Math.min(1, t / 0.035) ** 0.5;
    const lift = 1 - Math.max(0, (t - 0.86) / 0.14) ** 1.6 * 0.75;
    return press * lift * (0.62 + 0.38 * Math.sin(t * 9 + seed) * Math.cos(t * 4.3 + seed * 2));
  };
  for (let i = 0; i < n; i++) {
    const w = (width / 2) * load(i / (n - 1));
    left.push(spine(i, w + (hash(i * 0.9 + seed) - 0.5) * width * 0.16));
    right.push(spine(i, -w - (hash(i * 1.3 + seed + 50) - 0.5) * width * 0.16));
  }
  let d = `M${left.map(at).join("L")}L${right.reverse().map(at).join("L")}Z`;
  // Stray hairs running beside the stroke and past its end.
  for (let h = 0; h < 7; h++) {
    const off = (hash(h + seed * 3) - 0.5) * width * 1.5;
    const from = Math.floor(hash(h + seed + 9) * n * 0.7);
    const to = Math.min(n - 1, from + Math.floor(n * (0.12 + hash(h + seed + 20) * 0.3)));
    if (to - from < 3) continue;
    const a: Pt[] = [];
    const b: Pt[] = [];
    for (let i = from; i <= to; i++) {
      const w = 0.4 + Math.sin(((i - from) / (to - from)) * Math.PI) * width * 0.045;
      a.push(spine(i, off + w));
      b.push(spine(i, off - w));
    }
    d += `M${a.map(at).join("L")}L${b.reverse().map(at).join("L")}Z`;
  }
  return d;
}
