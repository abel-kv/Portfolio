import { CatmullRomCurve3, Vector3 } from "three";

export interface Waypoint {
  at: Vector3;
  /** Which way the back should face here; without it the back turns to the outside of the bend. */
  up?: Vector3;
}

/** What the rig needs to lay a body along a curve. */
export interface BodyCurve {
  bodyLength: number;
  sample(arc: number, pos: Vector3, tan: Vector3, up: Vector3): void;
}

const STEP = 0.06;
/** Radians the body may roll per world unit of travel. Low values keep the limbs from being flung around. */
const ROLL_RATE = 1.3;

/**
 * The line the head has flown and is about to fly. The body is laid on the part already flown, so however the
 * dragon is redirected it always moves head first and its shape is wherever it has just been.
 */
export class Trail implements BodyCurve {
  bodyLength = 1;
  /** Distance along the line that the head has reached. */
  head = 0;

  private pos: Vector3[] = [new Vector3(), new Vector3(0, 0, STEP)];
  private tan: Vector3[] = [new Vector3(0, 0, 1), new Vector3(0, 0, 1)];
  private up: Vector3[] = [new Vector3(0, 1, 0), new Vector3(0, 1, 0)];

  get remaining() {
    return (this.pos.length - 1) * STEP - this.head;
  }

  /** Drops everything flown so far and starts at the first waypoint. Only for when the dragon is out of sight. */
  start(route: Waypoint[]) {
    this.pos = [];
    this.up = [];
    this.head = 0;
    this.lay(route, 0);
  }

  /** Turns the head toward a new route from wherever it is, keeping its heading. */
  redirect(route: Waypoint[]) {
    const now = Math.min(this.pos.length - 1, Math.max(1, Math.round(this.head / STEP)));
    const first = Math.max(0, now - Math.ceil((this.bodyLength + 3) / STEP));
    this.pos = this.pos.slice(first, now + 1);
    this.up = this.up.slice(first, now + 1);
    const heading = this.tan[now].clone();
    const at = this.pos[this.pos.length - 1];
    const behind = this.pos[Math.max(0, this.pos.length - 1 - Math.round(1.5 / STEP))];
    this.head = (this.pos.length - 1) * STEP;

    const away = route[0].at.distanceTo(at);
    const ahead = at.clone().addScaledVector(heading, Math.min(3.2, 0.8 + away * 0.25));
    this.lay([{ at: behind.clone() }, { at: at.clone() }, { at: ahead }, ...route], 1);
  }

  /** Samples a smooth curve through the waypoints at even spacing and appends the part after waypoint `from`. */
  private lay(way: Waypoint[], from: number) {
    const curve = new CatmullRomCurve3(way.map((w) => w.at), false, "centripetal");
    const spans = way.length - 1;
    const fine = 48;
    const kept = this.pos.length;
    if (kept === 0) this.pos.push(way[from].at.clone());

    // Arc distance of every waypoint, measured from the first appended sample.
    const marks: number[] = [];
    const a = curve.getPoint(from / spans);
    const b = new Vector3();
    let walked = 0;
    let due = STEP;
    for (let i = from; i < spans; i++) {
      marks[i] = walked;
      for (let j = 1; j <= fine; j++) {
        curve.getPoint((i + j / fine) / spans, b);
        const d = a.distanceTo(b);
        while (due <= walked + d) {
          this.pos.push(new Vector3().lerpVectors(a, b, (due - walked) / d));
          due += STEP;
        }
        walked += d;
        a.copy(b);
      }
    }
    marks[spans] = walked;

    const n = this.pos.length;
    this.tan = this.pos.map((_, i) =>
      this.pos[Math.min(n - 1, i + 1)].clone().sub(this.pos[Math.max(0, i - 1)]).normalize(),
    );

    // Dorsal faces the outside of each bend, so the pale belly lines the inside, with a bias toward the viewer.
    const reach = Math.round(0.9 / STEP);
    const base = Math.max(0, kept - 1);
    const aim = (i: number, out: Vector3) => {
      const bend = this.tan[Math.min(n - 1, i + reach)].clone().sub(this.tan[Math.max(0, i - reach)]);
      out.copy(bend).multiplyScalar(-1.5).add(BIAS).normalize();
      const arc = (i - base) * STEP;
      let k = from;
      while (k < spans - 1 && arc > marks[k + 1]) k++;
      const f = Math.min(1, Math.max(0, (arc - marks[k]) / Math.max(1e-3, marks[k + 1] - marks[k])));
      const e = f * f * (3 - 2 * f);
      const wa = way[k].up ? 1 - e : 0;
      const wb = way[k + 1].up ? e : 0;
      out.multiplyScalar(1 - wa - wb);
      if (way[k].up) out.addScaledVector(way[k].up!, wa);
      if (way[k + 1].up) out.addScaledVector(way[k + 1].up!, wb);
      return out;
    };

    const want = new Vector3();
    const settle = (v: Vector3, i: number) => v.addScaledVector(this.tan[i], -v.dot(this.tan[i])).normalize();
    if (kept === 0) this.up.push(settle(aim(0, new Vector3()), 0));
    const look = Math.round(1 / STEP);
    for (let i = this.up.length; i < n; i++) {
      const u = settle(this.up[i - 1].clone(), i);
      settle(aim(Math.min(n - 1, i + look), want), i);
      const angle = u.angleTo(want);
      if (angle > 1e-4) {
        u.lerp(want, Math.min(1, Math.min(ROLL_RATE * STEP, angle * 0.09) / angle));
        settle(u, i);
      }
      this.up.push(u);
    }
  }

  sample(arc: number, outPos: Vector3, outTan: Vector3, outUp: Vector3) {
    const last = this.pos.length - 1;
    const f = arc / STEP;
    if (f <= 0 || f >= last) {
      const end = f <= 0 ? 0 : last;
      outTan.copy(this.tan[end]);
      outUp.copy(this.up[end]);
      outPos.copy(this.pos[end]).addScaledVector(this.tan[end], arc - end * STEP);
      return;
    }
    const i = Math.floor(f);
    const m = f - i;
    outPos.lerpVectors(this.pos[i], this.pos[i + 1], m);
    outTan.lerpVectors(this.tan[i], this.tan[i + 1], m).normalize();
    outUp.lerpVectors(this.up[i], this.up[i + 1], m).normalize();
  }
}

const BIAS = new Vector3(0, 0.18, 0.5);
