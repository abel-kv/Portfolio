import { Bone, BufferAttribute, BufferGeometry, SkinnedMesh, Vector3 } from "three";
import { LEG_ROOTS, SHOWN_LEG } from "./limbs";
import { AXIS_Y, HEAD_BONE, JAW_BONE, smooth } from "./spineRig";

/** Values of the aSpine attribute that mark parts the shader paints differently. */
const TAG_ANTLER = -3;
const TAG_LEG = -4;

/** The skull starts here; everything further back is neck. */
const SKULL_Z = 2600;

/**
 * The stock head has a domed brow, a hollow below it and a ball of a nose. This planes all three into one line from
 * the brow to the nostrils, so the profile is a wedge.
 */
function carve(v: Vector3, inJaw: boolean) {
  const side = Math.sign(v.x);
  let x = Math.abs(v.x);
  let { y, z } = v;
  const out = smooth(2780, 2930, z);
  if (!inJaw && y > 340) {
    const bridge = smooth(2795, 2832, z) * (1 - smooth(2850, 2905, z));
    y += bridge * 26 * smooth(345, 380, y);
    const line = Math.max(446 - 0.45 * (z - 2730), 384 - 0.3 * (z - 2850));
    const over = y - (line - 8);
    // Eases into the line instead of shearing the top flat.
    if (over > 0) y = line - 8 + 8 * (1 - Math.exp(-over / 8));
  }
  x *= 1 - 0.2 * out;
  z += Math.max(0, z - 2770) * 0.12;
  v.set(side * x, y, z);
}

function shellsOf(geo: BufferGeometry) {
  const count = geo.getAttribute("position").count;
  const root = Int32Array.from({ length: count }, (_, i) => i);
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
  for (let i = 0; i < count; i++) {
    const r = find(i);
    const list = shells.get(r);
    if (list) list.push(i);
    else shells.set(r, [i]);
  }
  return [...shells.values()];
}

/** Smooth normals that ignore the duplicate vertices along texture seams. */
function weldedNormals(geo: BufferGeometry, weld: Int32Array) {
  const p = geo.getAttribute("position");
  const tri = geo.index!;
  const sum = new Float32Array(p.count * 3);
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  for (let i = 0; i < tri.count; i += 3) {
    const ids = [tri.getX(i), tri.getX(i + 1), tri.getX(i + 2)];
    a.fromBufferAttribute(p, ids[0]);
    b.fromBufferAttribute(p, ids[1]).sub(a);
    c.fromBufferAttribute(p, ids[2]).sub(a);
    b.cross(c);
    for (const id of ids) {
      const w = weld[id] * 3;
      sum[w] += b.x;
      sum[w + 1] += b.y;
      sum[w + 2] += b.z;
    }
  }
  return (i: number, out: Vector3) => out.fromArray(sum, weld[i] * 3).normalize();
}

/** One tine: a line of points it bends through, and how thick it is at the root. */
interface Tine {
  way: Array<[number, number, number]>;
  girth: number;
}

/** Long antlers laid back over the mane, with one short tine low down. Mirrored for the other side. */
const TINES: Tine[] = [
  { way: [[40, 418, 2740], [58, 462, 2700], [80, 518, 2615], [92, 566, 2510], [84, 634, 2410]], girth: 15 },
  { way: [[68, 486, 2664], [86, 524, 2640], [104, 556, 2600], [112, 578, 2550]], girth: 8 },
];

/** Half-thickness of the stock body where the legs join it. */
const BODY_R = 98;
const RINGS = 14;
const SIDES = 8;

/** Adds the antlers, and a second copy of the given vertices pressed flat onto the body. */
function grow(geo: BufferGeometry, headBone: number, hip: number[]) {
  const stock = geo.getAttribute("position").count;
  const start = stock + hip.length;
  const list = TINES.flatMap((t) => [1, -1].map((m) => ({ ...t, way: t.way.map(([x, y, z]) => new Vector3(x * m, y, z)) })));
  const per = RINGS * SIDES + 1;

  const grown = new Map<string, BufferAttribute>();
  for (const [name, attr] of Object.entries(geo.attributes)) {
    const size = attr.itemSize;
    const type = (attr as BufferAttribute).array.constructor as Float32ArrayConstructor;
    const next = new BufferAttribute(new type((start + list.length * per) * size), size, attr.normalized);
    for (let i = 0; i < start; i++) {
      const from = i < stock ? i : hip[i - stock];
      for (let c = 0; c < size; c++) next.setComponent(i, c, attr.getComponent(from, c));
    }
    grown.set(name, next);
  }
  const pos = grown.get("position")!;
  const nrm = grown.get("normal")!;
  const index = Array.from(geo.index!.array);

  const copyOf = new Map(hip.map((from, k) => [from, stock + k]));
  for (let i = 0; i < geo.index!.count; i += 3) {
    const tri = [index[i], index[i + 1], index[i + 2]].map((id) => copyOf.get(id));
    if (tri.every((id) => id !== undefined)) index.push(...(tri as number[]));
  }
  for (const id of copyOf.values()) pressFlat(pos, nrm, grown.get("aSpine")!, id);

  const at = new Vector3();
  const dir = new Vector3();
  const u = new Vector3();
  const w = new Vector3();
  const n = new Vector3();
  /** Point on the bent line through the tine's knots. */
  const along = (way: Vector3[], f: number, out: Vector3) => {
    const g = Math.min(0.9999, Math.max(0, f)) * (way.length - 1);
    const i = Math.floor(g);
    const m = g - i;
    const p1 = way[i];
    const p2 = way[i + 1];
    const p0 = way[i - 1] ?? p1;
    const p3 = way[i + 2] ?? p2;
    for (const c of ["x", "y", "z"] as const) {
      const t1 = (p2[c] - p0[c]) / 2;
      const t2 = (p3[c] - p1[c]) / 2;
      const d = p2[c] - p1[c];
      out[c] = p1[c] + m * (t1 + m * (3 * d - 2 * t1 - t2 + m * (t1 + t2 - 2 * d)));
    }
    return out;
  };
  list.forEach((tine, k) => {
    const base = start + k * per;
    for (let r = 0; r <= RINGS; r++) {
      const f = r / RINGS;
      along(tine.way, f, at);
      along(tine.way, f + 0.03, dir).sub(along(tine.way, f - 0.03, n)).normalize();
      u.set(1, 0, 0).addScaledVector(dir, -dir.x).normalize();
      w.crossVectors(dir, u);
      // Swollen at the burr, then a long even taper with a slight knuckle.
      const girth = tine.girth * (Math.pow(1 - f, 0.75) + 0.35 * Math.exp(-f * 16) + 0.08 * Math.sin(f * 21));
      for (let j = 0; j < (r < RINGS ? SIDES : 1); j++) {
        const a = (j / SIDES) * Math.PI * 2;
        const id = base + r * SIDES + j;
        n.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
        if (r === RINGS) n.copy(dir);
        pos.setXYZ(id, at.x + n.x * girth, at.y + n.y * girth, at.z + n.z * girth);
        nrm.setXYZ(id, n.x, n.y, n.z);
        grown.get("skinIndex")!.setXYZW(id, headBone, 0, 0, 0);
        grown.get("skinWeight")!.setXYZW(id, 1, 0, 0, 0);
        // The shader reads how far along the tine it is from here.
        grown.get("uv")!.setXY(id, j / SIDES, f);
        grown.get("aSpine")!.setX(id, TAG_ANTLER);
        if (r === RINGS) continue;
        const next = base + r * SIDES + ((j + 1) % SIDES);
        if (r === RINGS - 1) index.push(id, next, base + RINGS * SIDES);
        else index.push(id, next, id + SIDES, next, next + SIDES, id + SIDES);
      }
    }
  });
  grown.forEach((attr, name) => geo.setAttribute(name, attr));
  geo.setIndex(index);
}

/** Turns a corner of a thigh into skin: onto the surface of the body and bent by the spine like the rest of it. */
function pressFlat(pos: BufferAttribute, nrm: BufferAttribute, tag: BufferAttribute, i: number) {
  const x = pos.getX(i);
  const y = pos.getY(i) - AXIS_Y;
  const r = Math.hypot(x, y) || 1;
  if (r > BODY_R) {
    pos.setXYZ(i, (x / r) * BODY_R, AXIS_Y + (y / r) * BODY_R, pos.getZ(i));
    nrm.setXYZ(i, x / r, y / r, 0);
  }
  tag.setX(i, 1);
}

/**
 * Recuts the stock model in its rest pose: a lean muzzle, long antlers in place of the stubby horns, one leg instead
 * of four, no teeth since the mouth stays shut, and no modelled whiskers (those are brush strokes, see ribbons).
 * The rig must have tagged the teeth first.
 */
export function sculpt(body: SkinnedMesh) {
  const geo = body.geometry;
  const p = geo.getAttribute("position");
  const n = geo.getAttribute("normal");
  const tag = geo.getAttribute("aSpine");
  const idx = geo.getAttribute("skinIndex");
  const wgt = geo.getAttribute("skinWeight");
  const { bones } = body.skeleton;

  const family = (name: string) => {
    const out = new Set<number>();
    bones.find((b) => b.name === name)?.traverse((b) => out.add(bones.indexOf(b as Bone)));
    return out;
  };
  const jaw = family(JAW_BONE);
  const legs = LEG_ROOTS.map(family);
  const share = (i: number, set: Set<number>) => {
    let sum = 0;
    for (let c = 0; c < 4; c++) if (set.has(idx.getComponent(i, c))) sum += wgt.getComponent(i, c);
    return sum;
  };

  const seen = new Map<string, number>();
  const weld = Int32Array.from({ length: p.count }, (_, i) => {
    const key = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
    const first = seen.get(key);
    if (first !== undefined) return first;
    seen.set(key, i);
    return i;
  });
  const before = weldedNormals(geo, weld);
  const moved = new Map<number, Vector3>();
  const hip: number[] = [];
  const v = new Vector3();

  for (const verts of shellsOf(geo)) {
    const mid = new Vector3();
    let high = -Infinity;
    let back = Infinity;
    for (const i of verts) {
      mid.add(v.fromBufferAttribute(p, i));
      high = Math.max(high, v.y);
      back = Math.min(back, v.z);
    }
    mid.divideScalar(verts.length);

    const leg = legs.findIndex((set) => verts.reduce((sum, i) => sum + share(i, set), 0) > verts.length * 0.35);
    const whisker = Math.abs(mid.x) > 150 && mid.z > SKULL_Z;
    const horn = high > 500 && back < 2500 && mid.z > 2400;
    const tooth = tag.getX(verts[0]) < -0.5;
    // The thighs also close the holes in the body where the legs join.
    const thigh = leg >= 0 && high > AXIS_Y;
    if (thigh && leg !== SHOWN_LEG) {
      for (const i of verts) pressFlat(p as BufferAttribute, n as BufferAttribute, tag as BufferAttribute, i);
      continue;
    }
    if (whisker || horn || tooth || (leg >= 0 && leg !== SHOWN_LEG)) {
      // No weight at all puts every corner on the same point, whichever bones the piece hung from.
      for (const i of verts) wgt.setXYZW(i, 0, 0, 0, 0);
      continue;
    }
    if (leg >= 0) {
      if (thigh) hip.push(...verts);
      const root = bones.findIndex((b) => b.name === LEG_ROOTS[SHOWN_LEG]);
      for (const i of verts) {
        tag.setX(i, TAG_LEG);
        if (share(i, legs[leg]) > 0.99) continue;
        idx.setXYZW(i, root, 0, 0, 0);
        wgt.setXYZW(i, 1, 0, 0, 0);
      }
      continue;
    }
    for (const i of verts) {
      v.fromBufferAttribute(p, i);
      // Skin at the hips hung partly from the legs; without them it belongs to the spine alone.
      if (v.z < 2300) tag.setX(i, 1);
      if (v.z < SKULL_Z) continue;
      moved.set(i, before(i, new Vector3()));
      carve(v, share(i, jaw) > 0.5);
      p.setXYZ(i, v.x, v.y, v.z);
    }
  }

  const after = weldedNormals(geo, weld);
  const turn = new Vector3();
  moved.forEach((rest, i) => {
    after(i, turn).sub(rest);
    v.fromBufferAttribute(n, i).add(turn).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  });
  grow(geo, bones.findIndex((b) => b.name === HEAD_BONE), hip);
}
