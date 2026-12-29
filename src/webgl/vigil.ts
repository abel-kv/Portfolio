import type { Dragon3DHandle } from "./dragon/Dragon3D";
import { Edge, headLength, Spot } from "./dragon/shots";
import type { InkVeil } from "./ink/InkVeil";

/** Seconds of stillness before the first peep, between peeps, and from the last one to the dark. */
const FIRST_PEEP = 10;
const NEXT_PEEP = 5;
const DARK_AFTER = 7;
const PEEPS = 2;
/** Seconds for the ink to run over the whole page. */
const DUSK = 3.4;
/** Seconds for the page to come back out of the black. */
const DAWN = 0.95;
/** Seconds for ink to shrink back when somebody moves before the page is full. */
const EBB = 0.7;
/** Empty dark between two flights. */
const PAUSE = 1.1;

/** ebb: caught while the ink was still spreading, so it draws back the way it came. */
type Phase = "watch" | "peep" | "dusk" | "ebb" | "night" | "dawn";

export interface Vigil {
  readonly phase: Phase;
  /** True while the page is black or on its way back, when no section may call the dragon. */
  readonly held: boolean;
  /** dt is real time in seconds. */
  update: (dt: number, allowed: boolean) => void;
  dispose: () => void;
}

interface Options {
  /** The WebGL layer. It is lifted over the page while there is something to see beyond the text. */
  host: HTMLElement;
  /** Lies over the page while it is dark and takes the first touch. */
  curtain: HTMLElement;
  veil: InkVeil;
  dragon: Dragon3DHandle;
  /** Current window in world units, with the dragon's length. */
  frame: () => { halfW: number; halfH: number; bodyLength: number };
  setNight: (on: boolean) => void;
}

const SPOTS: Spot[] = [
  ...[0.45, 0, -0.45].flatMap((at) => (["right", "left"] as Edge[]).map((edge) => ({ edge, at }))),
  ...[0.7, 0.25, -0.35].flatMap((at) => (["top", "bottom"] as Edge[]).map((edge) => ({ edge, at }))),
];

/** How much of the page is in the way at a point: nothing on bare paper, 1 on a card or a picture. */
function coverAt(x: number, y: number) {
  let el = document.elementFromPoint(x, y);
  if (!el) return 0;
  if (/^(IMG|SVG|CANVAS|BUTTON|A)$/i.test(el.tagName)) return 1;
  const text = Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
  for (; el && el.tagName !== "SECTION" && el.tagName !== "MAIN"; el = el.parentElement) {
    const alpha = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)?.map(Number)[3] ?? 1;
    if (alpha > 0.3) return 1;
  }
  return text ? 0.6 : 0;
}

/**
 * Watches for a reader who has gone still while the dragon is away. It looks in from the edge a couple of times;
 * if nothing stirs, ink runs in from where it last looked, and it flies across the black in gold until somebody moves.
 */
export function createVigil({ host, curtain, veil, dragon, frame, setNight }: Options): Vigil {
  let phase: Phase = "watch";
  let clock = 0;
  let peeps = 0;
  let turn = Math.floor(Math.random() * 3);
  let stirred = false;
  let lastSpot: Spot | null = null;
  let poured = 0;
  let mouse = { x: -1, y: -1 };

  const stir = () => {
    stirred = true;
  };
  const onDown = (e: PointerEvent) => {
    mouse = { x: e.clientX, y: e.clientY };
    stirred = true;
  };
  const onMove = (e: PointerEvent) => {
    // Browsers repeat the last position when something moves under a resting mouse.
    const far = Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y);
    if (mouse.x >= 0 && far < 3) return;
    mouse = { x: e.clientX, y: e.clientY };
    stirred = true;
  };
  const onKey = (e: KeyboardEvent) => {
    stirred = true;
    // The key that wakes the page must not also press something nobody can see.
    if (phase === "night" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  };
  const quiet = ["wheel", "touchstart", "touchmove", "scroll", "resize", "focus"];
  quiet.forEach((name) => window.addEventListener(name, stir, { passive: true, capture: true }));
  window.addEventListener("pointerdown", onDown, { passive: true, capture: true });
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("keydown", onKey, true);
  document.addEventListener("visibilitychange", stir);

  function enter(next: Phase) {
    phase = next;
    clock = 0;
    host.dataset.vigil = curtain.dataset.vigil = next;
  }

  /** The emptiest place along the rim, and not the same side twice running. */
  function pickSpot() {
    const { halfW, halfH, bodyLength } = frame();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const px = h / (2 * halfH);
    const reach = Math.min(headLength(bodyLength) * 1.1 * px, w * 0.45);
    let best = SPOTS[0];
    let least = Infinity;
    for (const spot of SPOTS) {
      const across = spot.edge === "left" || spot.edge === "right";
      const cx = across ? 0 : ((spot.at + 1) / 2) * w;
      const cy = across ? ((1 - spot.at) / 2) * h : 0;
      let cost = Math.random() * 0.25 + (spot.edge === lastSpot?.edge ? 0.6 : 0);
      for (const deep of [0.2, 0.55, 0.9]) {
        for (const wide of [-0.35, 0.1, 0.4]) {
          const x = across ? (spot.edge === "left" ? deep * reach : w - deep * reach) : cx + wide * reach;
          const y = across ? cy + wide * reach : spot.edge === "top" ? deep * reach : h - deep * reach;
          cost += coverAt(Math.min(w - 1, Math.max(0, x)), Math.min(h - 1, Math.max(0, y))) / 3;
        }
      }
      // A window narrower than the head has no room for one coming in at the corner.
      if (!across && Math.abs(spot.at) * halfW + headLength(bodyLength) * 0.4 > halfW) cost += 0.5;
      if (cost < least) {
        least = cost;
        best = spot;
      }
    }
    lastSpot = best;
    return best;
  }

  /** The ink starts where the dragon last looked in, as if it had left a wet brush there. */
  function pour() {
    const { edge, at } = lastSpot!;
    const along = (at + 1) / 2;
    if (edge === "left" || edge === "right") veil.pour(edge === "left" ? 0 : 1, along);
    else veil.pour(along, edge === "bottom" ? 0 : 1);
  }

  /** The page comes back from under the reader's hand. */
  function part() {
    if (mouse.x < 0) veil.part(0.5, 0.5);
    else veil.part(mouse.x / window.innerWidth, 1 - mouse.y / window.innerHeight);
  }

  enter("watch");
  return {
    get phase() {
      return phase;
    },
    get held() {
      return phase === "night" || phase === "dawn";
    },
    update(dt, allowed) {
      const woken = stirred || !allowed;
      stirred = false;
      clock += dt;

      if (woken) {
        peeps = 0;
        if (phase === "watch") clock = 0;
        else if (phase === "peep") dragon.withdraw();
        else if (phase === "dusk") {
          poured = Math.min(1, clock / DUSK);
          enter("ebb");
        } else if (phase === "night") {
          part();
          enter("dawn");
        }
      }

      switch (phase) {
        case "watch": {
          if (!dragon.absent) {
            clock = peeps = 0;
            return;
          }
          if (clock < (peeps === 0 ? FIRST_PEEP : peeps < PEEPS ? NEXT_PEEP : DARK_AFTER)) return;
          if (peeps < PEEPS) {
            peeps++;
            enter("peep");
            dragon.peep(pickSpot());
          } else {
            pour();
            enter("dusk");
          }
          return;
        }
        case "peep":
          // Over when it has backed out, or when the page has called it to a scene.
          if (!dragon.peeping) enter("watch");
          return;
        case "dusk":
          veil.progress(clock / DUSK);
          if (clock < DUSK) return;
          veil.shut();
          setNight(true);
          enter("night");
          return;
        case "night":
          if (!dragon.absent) clock = 0;
          else if (clock > PAUSE) dragon.flyByNight(turn++);
          return;
        case "ebb":
          veil.progress(poured * (1 - clock / EBB));
          if (clock >= EBB) enter("watch");
          return;
        case "dawn":
          veil.progress(clock / DAWN);
          if (clock < DAWN) return;
          dragon.vanish();
          setNight(false);
          enter("watch");
      }
    },
    dispose() {
      enter("watch");
      quiet.forEach((name) => window.removeEventListener(name, stir, { capture: true }));
      window.removeEventListener("pointerdown", onDown, { capture: true });
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("visibilitychange", stir);
    },
  };
}
