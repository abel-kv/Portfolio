import {
  Bone,
  BufferAttribute,
  DataTexture,
  FloatType,
  Matrix4,
  NearestFilter,
  Object3D,
  Quaternion,
  RGBAFormat,
  SkinnedMesh,
  Vector3,
} from "three";
import { Limbs } from "./limbs";
import type { BodyCurve } from "./trail";

// Rest pose of the model: a straight dragon along +Z, spine at x = 0, y = 346.
export const Z_TAIL = -2037;
export const Z_HEAD = 2635;
export const AXIS_Y = 346;
export const SPINE_SAMPLES = 128;

export const HEAD_BONE = "drgon_025";
export const JAW_BONE = "drgon_064";
const MUZZLE_BONE = "drgon_054";
const HEAD_SCALE = 1.2;

const pad = (n: number) => `drgon_0${n}`;
const SPINE_BONES = [
  ...Array.from({ length: 23 }, (_, i) => pad(i + 3)),
  ...Array.from({ length: 10 }, (_, i) => pad(i + 207)),
];

/** Measured half-thickness of the body mesh along the spine, tail tip to skull. */
const GIRTH: Array<[number, number]> = [
  [-2037, 8], [-1900, 24], [-1700, 32], [-1500, 45], [-1300, 60], [-1100, 73], [-900, 87],
  [-600, 101], [1200, 104], [1500, 101], [1700, 95], [1900, 84], [2100, 77], [2300, 71], [2635, 66],
];

/** Per-station thickness, to match the weight of the painted stroke: the stock body is shorter for its girth. */
const BULK: Array<[number, number]> = [
  [-2037, 0.8], [-1200, 0.78], [-300, 0.84], [1400, 0.87], [2100, 0.87], [2450, 0.95], [2635, HEAD_SCALE],
];

function ramp(table: Array<[number, number]>, z: number) {
  if (z <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    if (z <= table[i][0]) {
      const [z0, v0] = table[i - 1];
      const [z1, v1] = table[i];
      return v0 + ((v1 - v0) * (z - z0)) / (z1 - z0);
    }
  }
  return table[table.length - 1][1];
}

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface PoseInput {
  path: BodyCurve;
  headArc: number;
  dt: number;
  time: number;
  /** Lateral swim amplitude in world units. */
  sway: number;
  /** -1..1 pointer position, eased. */
  lookX: number;
  lookY: number;
  /** 0..1, how much the skull turns out of the flight line to face the reader. */
  gaze: number;
  /** 0 hanging still .. 1 flat out. */
  rush: number;
}

/**
 * Poses the rigged dragon along a flight path. Spine bones are written straight from the path and the
 * legs from Limbs; whiskers, brows and ears stay on the baked clip as children of those bones.
 */
export class SpineRig {
  readonly pos = Array.from({ length: SPINE_SAMPLES }, () => new Vector3());
  readonly tan = Array.from({ length: SPINE_SAMPLES }, () => new Vector3());
  readonly up = Array.from({ length: SPINE_SAMPLES }, () => new Vector3());
  readonly right = Array.from({ length: SPINE_SAMPLES }, () => new Vector3());
  readonly radius = new Float32Array(SPINE_SAMPLES);
  readonly head = new Matrix4();
  /** Rows: position + unit scale, tangent + body radius, dorsal. */
  readonly texture: DataTexture;

  private readonly data = new Float32Array(SPINE_SAMPLES * 3 * 4);
  private readonly spine: Array<{ bone: Bone; bind: Matrix4; z: number }> = [];
  private readonly jaw: { bone: Object3D; rest: Quaternion } | null;
  private readonly muzzle: { bone: Object3D; rest: Quaternion } | null;
  private readonly model: Object3D;
  private readonly limbs: Limbs;

  constructor(model: Object3D, body: SkinnedMesh) {
    this.model = model;
    const { bones, boneInverses } = body.skeleton;
    for (const name of SPINE_BONES) {
      const i = bones.findIndex((b) => b.name === name);
      if (i < 0) continue;
      const bind = boneInverses[i].clone().invert();
      bones[i].matrixAutoUpdate = false;
      this.spine.push({ bone: bones[i], bind, z: bind.elements[14] });
    }

    const grab = (name: string) => {
      const bone = bones.find((b) => b.name === name);
      return bone ? { bone, rest: bone.quaternion.clone() } : null;
    };
    this.jaw = grab(JAW_BONE);
    this.muzzle = grab(MUZZLE_BONE);

    this.texture = new DataTexture(this.data, SPINE_SAMPLES, 3, RGBAFormat, FloatType);
    this.texture.minFilter = this.texture.magFilter = NearestFilter;

    this.limbs = new Limbs(body);
    this.tagSpineVertices(body);
    this.setTeeth(body);
  }

  /** True for clip tracks that would fight the pose: spine, legs, mouth, and the root motion above them. */
  isDriven(trackName: string) {
    const node = trackName.split(".")[0];
    if (SPINE_BONES.includes(node) || node === JAW_BONE || node === MUZZLE_BONE || this.limbs.names.has(node)) return true;
    for (let n = this.spine[0].bone.parent; n; n = n.parent) if (n.name === node) return true;
    return false;
  }

  /** Vertices owned by the spine are bent along the curve in the shader, so tight coils stay round instead of kinking per bone. */
  private tagSpineVertices(body: SkinnedMesh) {
    const bones = body.skeleton.bones;
    const owned = new Set(
      SPINE_BONES.filter((n) => n !== HEAD_BONE).map((n) => bones.findIndex((b) => b.name === n)),
    );
    const idx = body.geometry.getAttribute("skinIndex");
    const wgt = body.geometry.getAttribute("skinWeight");
    const tag = new Float32Array(idx.count);
    for (let v = 0; v < idx.count; v++) {
      for (let c = 0; c < 4; c++) {
        if (owned.has(idx.getComponent(v, c))) tag[v] += wgt.getComponent(v, c);
      }
    }
    body.geometry.setAttribute("aSpine", new BufferAttribute(tag, 1));
  }

  /**
   * Every tooth is a separate little shell, but a few of their vertices are bound to the opposite jaw and smear
   * into strings when it opens. Bind each whole tooth to its dominant bone, and tag it (-1) so it stays unpainted.
   */
  private setTeeth(body: SkinnedMesh) {
    const geo = body.geometry;
    const p = geo.getAttribute("position");
    const idx = geo.getAttribute("skinIndex");
    const wgt = geo.getAttribute("skinWeight");
    const tag = geo.getAttribute("aSpine");
    const root = Int32Array.from({ length: p.count }, (_, i) => i);
    const find = (i: number) => {
      while (root[i] !== i) i = root[i] = root[root[i]];
      return i;
    };
    const tri = geo.index!;
    for (let i = 0; i < tri.count; i += 3) {
      const a = find(tri.getX(i));
      root[find(tri.getX(i + 1))] = a;
      root[find(tri.getX(i + 2))] = a;
    }
    const shells = new Map<number, number[]>();
    for (let i = 0; i < p.count; i++) {
      if (p.getZ(i) < 2650) continue;
      const r = find(i);
      const list = shells.get(r);
      if (list) list.push(i);
      else shells.set(r, [i]);
    }
    for (const verts of shells.values()) {
      if (verts.length > 140) continue;
      const load = new Map<number, number>();
      let top = 0;
      let low = Infinity;
      for (const i of verts) {
        low = Math.min(low, p.getY(i));
        top = Math.max(top, p.getY(i));
        for (let c = 0; c < 4; c++) {
          const b = idx.getComponent(i, c);
          load.set(b, (load.get(b) ?? 0) + wgt.getComponent(i, c));
        }
      }
      if (low < 285 || top > 350 || top - low > 40) continue;
      const owner = [...load].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
      for (const i of verts) {
        idx.setXYZW(i, owner, 0, 0, 0);
        wgt.setXYZW(i, 1, 0, 0, 0);
        tag.setX(i, -1);
      }
    }
    idx.needsUpdate = wgt.needsUpdate = tag.needsUpdate = true;
  }

  pose({ path, headArc, dt, time, sway, lookX, lookY, gaze, rush }: PoseInput) {
    const { pos, tan, up, right, radius, data } = this;
    const n = SPINE_SAMPLES;
    const unit = path.bodyLength / (Z_HEAD - Z_TAIL);

    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      const x = 1 - s;
      path.sample(headArc - x * path.bodyLength, pos[i], tan[i], up[i]);
      right[i].crossVectors(up[i], tan[i]).normalize();
      const env = smooth(0, 0.32, x) * (0.6 + 0.8 * x) * sway;
      const wave = x * 11 - time * 2.3;
      pos[i].addScaledVector(right[i], Math.sin(wave) * env);
      pos[i].addScaledVector(up[i], Math.sin(wave * 0.62 + 1.3) * env * 0.55);
    }
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      const z = Z_TAIL + s * (Z_HEAD - Z_TAIL);
      tan[i].subVectors(pos[Math.min(n - 1, i + 1)], pos[Math.max(0, i - 1)]).normalize();
      const roll = Math.sin((1 - s) * 8 - time * 1.4) * 0.09 * smooth(0, 0.3, 1 - s);
      up[i].addScaledVector(right[i], Math.tan(roll));
      up[i].addScaledVector(tan[i], -up[i].dot(tan[i])).normalize();
      right[i].crossVectors(up[i], tan[i]);

      const scale = unit * ramp(BULK, z);
      radius[i] = ramp(GIRTH, z) * scale;
      pos[i].toArray(data, i * 4);
      data[i * 4 + 3] = scale;
      tan[i].toArray(data, (n + i) * 4);
      data[(n + i) * 4 + 3] = radius[i];
      up[i].toArray(data, (2 * n + i) * 4);
    }
    this.texture.needsUpdate = true;

    for (const { bone, bind, z } of this.spine) {
      const isHead = bone.name === HEAD_BONE;
      if (isHead) {
        this.headFrame(unit * HEAD_SCALE, lookX * gaze, lookY * gaze, gaze, time);
        _m.copy(this.head);
      } else {
        this.frameAt(z, unit, _m);
      }
      _m.multiply(bind);
      bone.parent!.updateWorldMatrix(false, false);
      bone.matrix.copy(bone.parent!.matrixWorld).invert().multiply(_m);
      bone.matrixWorld.copy(_m);
    }

    this.limbs.pose(dt, time, rush, (z, out) => this.hangAt(z, unit, out));

    // The mouth stays closed; only the breath moves it.
    if (this.jaw) {
      this.jaw.bone.quaternion.copy(this.jaw.rest).multiply(_q.setFromAxisAngle(Y, -0.12 + Math.sin(time * 1.1) * 0.006));
    }
    if (this.muzzle) this.muzzle.bone.quaternion.copy(this.muzzle.rest);
    this.model.updateMatrixWorld(true);
  }

  private frameAt(z: number, unit: number, out: Matrix4) {
    const f = ((z - Z_TAIL) / (Z_HEAD - Z_TAIL)) * (SPINE_SAMPLES - 1);
    const i = Math.min(SPINE_SAMPLES - 2, Math.max(0, Math.floor(f)));
    const m = f - i;
    _p.lerpVectors(this.pos[i], this.pos[i + 1], m);
    _t.lerpVectors(this.tan[i], this.tan[i + 1], m).normalize();
    _u.lerpVectors(this.up[i], this.up[i + 1], m);
    frameMatrix(out, _p, _t, _u, unit * ramp(BULK, z), z);
  }

  /** Like frameAt, but with its feet toward the ground however the body is rolled. */
  private hangAt(z: number, unit: number, out: Matrix4) {
    this.frameAt(z, unit, out);
    frameMatrix(out, _p, _t, WORLD_UP, unit * ramp(BULK, z), z);
  }

  private headFrame(scale: number, lookX: number, lookY: number, gaze: number, time: number) {
    const e = SPINE_SAMPLES - 1;
    _p.copy(this.pos[e]);
    // Kept in profile, as it is painted, with a slow nod that follows the pointer a little.
    _t.copy(this.tan[e]);
    _t.z += 0.16 * gaze;
    _t.x += lookX * 0.12 + Math.sin(time * 0.8) * 0.03;
    _t.y += lookY * 0.16 + Math.sin(time * 0.6 + 0.6) * 0.05;
    _t.normalize();
    frameMatrix(this.head, _p, _t, this.up[e], scale, Z_HEAD);
  }

  dispose() {
    this.texture.dispose();
  }
}

const Y = new Vector3(0, 1, 0);
const WORLD_UP = new Vector3(0, 1, 0);
const _m = new Matrix4();
const _shift = new Matrix4();
const _p = new Vector3();
const _t = new Vector3();
const _u = new Vector3();
const _r = new Vector3();
const _v = new Vector3();
const _w = new Vector3();
const _q = new Quaternion();

/** Maps rest-pose space around spine station z onto a world frame. */
function frameMatrix(out: Matrix4, p: Vector3, t: Vector3, u: Vector3, scale: number, z: number) {
  _w.copy(u).addScaledVector(t, -u.dot(t)).normalize();
  _r.crossVectors(_w, t);
  out.makeBasis(_r, _w, t).scale(_v.setScalar(scale)).setPosition(p);
  out.multiply(_shift.makeTranslation(0, -AXIS_Y, -z));
}
