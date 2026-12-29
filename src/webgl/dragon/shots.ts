import { Vector3 } from "three";
import type { Waypoint } from "./trail";

export const CAMERA_Z = 12;
export const CAMERA_FOV = 38;

/**
 * x, y, z. Within -1..1, x and y are fractions of the visible half-screen at that depth; past the edge every
 * extra 1 is 6 world units, so "off screen" clears the body on a phone as surely as on a desktop.
 */
type Point = [x: number, y: number, z: number, face?: "viewer"];

type Way = Point[] | ((halfW: number, halfH: number) => Waypoint[]);

export interface Route {
  way: Way;
  /** Cruise speed in world units per second; scrolling adds to it. */
  speed: number;
  /** Ends out of sight: the whole body follows the head off screen and the dragon is gone. */
  leaves?: boolean;
}

/** Every scene has two takes. Going back up is never the way down in reverse. */
interface Shot {
  down: Route;
  up: Route;
  /** Held without a flight in calm mode, where the page scrolls it away like a painting. */
  still?: Route;
}

export type ShotName = "hero" | "away" | "peek" | "wall" | "charge" | "rest";

/**
 * The pose of the reference painting, tail to head, traced on its own 735 x 1040 sheet: x and y in its pixels, z in
 * world units, then the way the back faces. The tail runs on past the painted one, along the foot of the sheet and up. The last three points swing the neck toward the viewer behind the mane,
 * which is how the head can look back across the body without the spine rolling over.
 */
const FIGURE: Array<[x: number, y: number, z: number, up: [number, number, number]]> = [
  [-130, 640, 0, [-1, 0, 0.3]],
  [-214, 750, 0, [-1, -0.1, 0.3]],
  [-170, 884, 0, [-0.7, -0.7, 0.3]],
  [-20, 954, 0, [0, -1, 0.4]],
  [170, 944, 0, [0.1, -1, 0.4]],
  [330, 892, 0, [0.2, -0.9, 0.5]],
  [462, 852, 0, [0.2, -0.8, 0.5]],
  [565, 826, 0, [0.6, -0.7, 0.4]],
  [592, 742, 0, [1, 0.2, 0.3]],
  [500, 672, 0, [0.2, 1, 0.3]],
  [385, 712, 0, [-0.4, 0.8, 0.6]],
  [262, 792, 0, [-0.3, -0.5, 0.8]],
  [128, 715, 0, [-0.9, -0.3, 0.35]],
  [134, 590, 0, [-0.5, 0, 0.85]],
  [290, 517, 0, [0.1, -0.9, 0.3]],
  [470, 497, 0, [0.2, -1, 0.15]],
  [604, 395, 0, [0.9, -0.5, 0.1]],
  [610, 235, 0, [1, 0.3, 0.1]],
  [505, 128, 0, [0.4, 1, 0.1]],
  [375, 110, -0.35, [-0.1, 1, 0.1]],
  [262, 140, -0.75, [-0.2, 1, 0.1]],
  [212, 200, -0.3, [-0.1, 1, 0.1]],
  [272, 252, 0.4, [0.45, 0.89, -0.14]],
];
const SHEET = { x: 378, y: 520 };
/** Arc length of the figure, in sheet pixels. */
const FIGURE_LENGTH = 3164;
const WIDE_SCALE = 0.0081;
const NARROW_SCALE = 0.0062;

/** Lays the figure on the page. Flipped, it is the same painting seen from the back of the sheet. */
function figure(scale: number, across: number, rise: number, flip: 1 | -1, entry: Array<[number, number, number]>) {
  return (halfW: number): Waypoint[] => {
    const at = (x: number, y: number, z: number) =>
      new Vector3(across * halfW + (x - SHEET.x) * scale * flip, rise + (SHEET.y - y) * scale, z);
    return [
      ...entry.map(([x, y, z]) => ({ at: at(x, y, z) })),
      // The flipped head sits further out, where leaning toward the camera would foreshorten it.
      ...FIGURE.map(([x, y, z, up]) => ({ at: at(x, y, flip > 0 ? z : z * 0.15), up: new Vector3(up[0] * flip, up[1], up[2]).normalize() })),
    ];
  };
}

/** In from the top of the page, between the words and the pose. */
const DIVE: Array<[number, number, number]> = [[120, -900, -3], [10, -120, -1.5], [-70, 360, -0.4]];
/** Up from under the page on the far side. */
const RISE: Array<[number, number, number]> = [[-700, 1500, -3], [-420, 900, -2], [-210, 520, -0.6]];

const WIDE: Record<ShotName, Shot> = {
  hero: {
    down: { speed: 13, way: figure(WIDE_SCALE, 0.45, -0.12, 1, DIVE) },
    up: { speed: 15, way: figure(WIDE_SCALE, 0.46, -0.12, -1, RISE) },
    still: { speed: 13, way: figure(WIDE_SCALE, 0.45, -0.12, 1, [[-60, 420, 0]]) },
  },
  away: {
    down: { speed: 17, leaves: true, way: [[0.5, -0.5, 3], [0.1, -1.5, 3], [-0.1, -2.6, 2]] },
    up: { speed: 17, leaves: true, way: [[0.55, 0.6, 2], [0.8, 1.5, 0.5], [0.9, 2.6, -2]] },
  },
  // Only the head and neck lean in; the rest never enters the frame.
  peek: {
    down: {
      speed: 11,
      way: [[2.4, 2, -2], [1.7, 1.4, 0], [1.24, 0.98, 1.8], [1.0, 0.7, 2.8], [0.74, 0.42, 3.2, "viewer"]],
    },
    up: {
      speed: 13,
      way: [[2.4, -1.6, -2], [1.8, -1.1, 0], [1.3, -0.5, 1.8], [1.04, -0.02, 2.6], [0.76, 0.14, 3, "viewer"]],
    },
  },
  // A close pass: a wall of scales slides by the edge of the page and is gone.
  wall: {
    down: {
      speed: 7,
      leaves: true,
      way: [[0.5, 2.6, 1], [0.7, 1.4, 3], [0.96, 0.5, 5], [0.84, -0.4, 5.6], [1.0, -1.5, 4.4], [1.2, -2.8, 2]],
    },
    up: {
      speed: 9,
      leaves: true,
      way: [[1.6, -2.6, -1], [1.0, -1.4, 2], [0.7, -0.5, 3.6], [0.95, 0.4, 4.4], [0.7, 1.4, 3.4], [0.3, 2.6, 1]],
    },
  },
  // Down: out of the distance and past the camera. Up: over the reader's shoulder and into the distance.
  charge: {
    down: {
      speed: 19,
      leaves: true,
      way: [
        [-0.1, 0.62, -58], [0.4, 0.36, -46], [-0.5, 0.2, -34], [0.52, 0.34, -23], [-0.5, 0.05, -13],
        [0.32, 0.22, -4], [0.1, 0, 3], [0.75, -0.45, 7], [1.7, -1.2, 9.5], [2.6, -1.8, 13],
      ],
    },
    up: {
      speed: 21,
      leaves: true,
      way: [
        [-2.4, 1.6, 12], [-1.3, 1.05, 8.6], [-0.6, 0.5, 5], [0.2, -0.05, -3], [0.55, 0.2, -14],
        [-0.4, 0.3, -26], [0.35, 0.42, -40], [0, 0.6, -58],
      ],
    },
  },
  rest: {
    down: {
      speed: 11,
      way: [[2.2, 1.6, -2], [1.6, 1.2, 0], [1.2, 0.9, 1.8], [1.02, 0.55, 2.6], [0.82, 0.18, 3, "viewer"]],
    },
    up: {
      speed: 11,
      way: [[2.2, -2, -1], [1.7, -1.3, 0.4], [1.3, -0.7, 1.8], [1.08, -0.16, 2.6], [0.82, 0.06, 3, "viewer"]],
    },
  },
};

/** A phone has no room for the whole figure beside the words, so the head hangs in above them. */
const NARROW: Partial<Record<ShotName, Shot>> = {
  hero: {
    down: { speed: 9, way: figure(NARROW_SCALE, 0.06, 1.12, 1, DIVE) },
    up: { speed: 10, way: figure(NARROW_SCALE, 0.02, 1.12, -1, RISE) },
    still: { speed: 9, way: figure(NARROW_SCALE, 0.06, 1.12, 1, [[-60, 420, 0]]) },
  },
  peek: {
    down: {
      speed: 9,
      way: [[2.4, 2.4, -4], [1.6, 1.7, -2], [1.15, 1.2, -0.4], [0.95, 0.94, 0.8], [0.55, 0.76, 1.2, "viewer"]],
    },
    up: {
      speed: 10,
      way: [[-2.4, 2, -4], [-1.6, 1.6, -2], [-1.15, 1.15, -0.4], [-0.95, 0.94, 0.8], [-0.55, 0.76, 1.2, "viewer"]],
    },
  },
  rest: {
    down: {
      speed: 9,
      way: [[2.4, 1.6, -4], [1.7, 1.2, -2], [1.2, 0.94, -0.4], [0.98, 0.72, 0.8], [0.6, 0.5, 1.2, "viewer"]],
    },
    up: {
      speed: 9,
      way: [[2.4, -0.4, -4], [1.7, 0.1, -2], [1.24, 0.42, -0.4], [1.0, 0.56, 0.8], [0.6, 0.5, 1.2, "viewer"]],
    },
  },
};

export const isNarrow = (halfW: number, halfH: number) => halfW / halfH < 0.9;

/** Skull to tail tip: exactly as long as the painted figure, so the tail lands where the painting ends. */
export const bodyLengthFor = (halfW: number, halfH: number) =>
  FIGURE_LENGTH * (isNarrow(halfW, halfH) ? NARROW_SCALE : WIDE_SCALE);

export function routeFor(name: ShotName, take: "down" | "up" | "still", halfW: number, halfH: number) {
  const shot = (isNarrow(halfW, halfH) && NARROW[name]) || WIDE[name];
  return stage(shot[take] ?? shot.down, halfW, halfH);
}

/**
 * Flights across the blacked-out screen: far enough back that the whole body shows, and side-on wherever it can be,
 * since antlers, jaw and claws only read against the dark in profile.
 */
const NIGHT: Route[] = [
  // Rises across the dark in one long wave, turns over at the far side and comes back underneath.
  {
    speed: 9.5,
    leaves: true,
    way: [
      [-1.8, -0.1, -8, "viewer"], [-0.8, 0.35, -8, "viewer"], [-0.25, -0.05, -7.5, "viewer"], [0.35, 0.45, -7, "viewer"],
      [0.85, 0.2, -6], [0.55, -0.45, -5], [-0.05, -0.4, -4.5, "viewer"], [-0.6, -0.15, -4.5, "viewer"],
      [-1.8, -0.5, -5, "viewer"],
    ],
  },
  // Out of the distance, straight at the glass.
  {
    speed: 14,
    leaves: true,
    way: [
      [0.02, 0.25, -54], [0.12, 0.12, -44], [-0.13, 0.08, -33], [0.2, 0.2, -22, "viewer"], [-0.35, -0.1, -12, "viewer"],
      [0.05, -0.1, -3, "viewer"], [0.7, 0.25, 2, "viewer"], [1.6, 0.8, 7], [2.6, 1.5, 11],
    ],
  },
  // Comes in low from the right and draws a ring before it goes.
  {
    speed: 9.5,
    leaves: true,
    way: [
      [1.8, -0.35, -6, "viewer"], [0.75, -0.5, -6, "viewer"], [-0.05, -0.45, -6.5, "viewer"], [-0.6, 0.05, -7],
      [-0.2, 0.6, -8, "viewer"], [0.45, 0.45, -9, "viewer"], [0.6, -0.1, -10], [0.1, -0.2, -10.5, "viewer"],
      [-0.7, 0.1, -10, "viewer"], [-1.8, 0.45, -9, "viewer"],
    ],
  },
];

export const nightRoute = (turn: number, halfW: number, halfH: number) => stage(NIGHT[turn % NIGHT.length], halfW, halfH);

export type Edge = "left" | "right" | "top" | "bottom";

/** Somewhere along the rim of the window for the head to look in from; at runs -1..1 along that edge. */
export interface Spot {
  edge: Edge;
  at: number;
}

/** Skull base to nose in world units, for a given body length. */
export const headLength = (bodyLength: number) => bodyLength * 0.08;

/** A short straight way in from beyond the edge. The dragon backs out along the same line. */
export function peepRoute({ edge, at }: Spot, halfW: number, halfH: number): Waypoint[] {
  const nose = headLength(bodyLengthFor(halfW, halfH));
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
  // It leans toward the glass, so what sits at the rim is a little nearer than the page.
  const near = (CAMERA_Z - 1) / CAMERA_Z;
  const w = halfW * near;
  const h = halfH * near;
  if (edge === "left" || edge === "right") {
    const s = edge === "right" ? 1 : -1;
    const y = at * h;
    const up = v(0, 0.97, 0.24);
    return [
      { at: v(s * (w + 6), y + nose * 0.9, -1), up },
      { at: v(s * (w + 2.4), y + nose * 0.45, 0), up },
      { at: v(s * (w - nose * 0.12), y, 1), up },
    ];
  }
  const s = edge === "top" ? 1 : -1;
  const x = at * w;
  // Seen from the side, with the crown toward the nearer margin.
  const side = at >= 0 ? 1 : -1;
  const up = v(side * 0.95, s * 0.2, 0.22);
  return [
    { at: v(x + side * nose * 0.9, s * (h + 6), -1), up },
    { at: v(x + side * nose * 0.5, s * (h + 2.4), 0), up },
    { at: v(x, s * (h - nose * 0.12), 1), up },
  ];
}

function stage(route: Route, halfW: number, halfH: number) {
  const place = (f: number, half: number, shrink: number) => {
    const beyond = Math.max(0, Math.abs(f) - 1);
    return Math.sign(f) * (Math.min(1, Math.abs(f)) * half * shrink + beyond * 6);
  };
  const way: Waypoint[] =
    typeof route.way === "function"
      ? route.way(halfW, halfH)
      : route.way.map(([x, y, z, face]) => {
          const shrink = Math.max(0.12, (CAMERA_Z - z) / CAMERA_Z);
          return {
            at: new Vector3(place(x, halfW, shrink), place(y, halfH, shrink), z),
            up: face ? new Vector3(0, 0.97, 0.24) : undefined,
          };
        });
  if (route.leaves) {
    const end = way[way.length - 1].at;
    const out = end.clone().sub(way[way.length - 2].at).normalize();
    way.push({ at: end.clone().addScaledVector(out, bodyLengthFor(halfW, halfH) + 4) });
  }
  return { way, speed: route.speed, leaves: !!route.leaves };
}
