import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, ShaderMaterial, Vector3 } from "three";
import { DRAWN_AT } from "./bristles";
import { asEmitter, DragonUniforms, GOLD_GLSL } from "./inkMaterials";
import { SPINE_SAMPLES, SpineRig } from "./spineRig";

const NODES = 30;

interface Strand {
  /** Rest-pose anchor on the skull, or a spine station + angle. */
  head?: Vector3;
  s?: number;
  angle?: number;
  /** Launch direction in the anchor's frame: right, dorsal, forward. */
  launch: Vector3;
  /** Where the air carries it, in the same frame. Without one it streams back along the body. */
  drift?: Vector3;
  /** Radians of wave along a whisker. */
  curl?: number;
  length: number;
  width: number;
  weight: number;
}

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

const STRANDS: Strand[] = [
  // The two whiskers: one curls up off the nose, one sweeps back under the whole head.
  { head: v(12, 344, 2926), launch: v(0.2, 0.5, 1), drift: v(0.05, 1, 0.1), curl: 7, length: 3, width: 0.034, weight: 1 },
  { head: v(-18, 334, 2900), launch: v(-0.5, -0.8, 0.1), drift: v(-0.1, -0.72, -1), curl: 5.5, length: 5.6, width: 0.03, weight: 1 },
  { s: 0.985, angle: 0.4, launch: v(0.2, 1, -0.6), length: 2.6, width: 0.06, weight: 0.9 },
  { s: 0.97, angle: -0.5, launch: v(-0.2, 1, -0.6), length: 3.0, width: 0.07, weight: 0.9 },
  { s: 0.86, angle: 0, launch: v(0, 1, -0.8), length: 2.2, width: 0.035, weight: 0.7 },
  { s: 0.7, angle: 0.2, launch: v(0.1, 1, -0.8), length: 2.4, width: 0.03, weight: 0.7 },
  { s: 0.52, angle: -0.2, launch: v(-0.1, 1, -0.8), length: 2.0, width: 0.03, weight: 0.6 },
  { s: 0.38, angle: 0.1, launch: v(0, 1, -0.8), length: 2.6, width: 0.03, weight: 0.6 },
  { s: 0.01, angle: 0, launch: v(0.1, 0.4, -1), length: 1.3, width: 0.02, weight: 0.5 },
  { s: 0.005, angle: 2.4, launch: v(-0.2, -0.4, -1), length: 1.0, width: 0.018, weight: 0.45 },
];

export interface Ribbons {
  mesh: Mesh;
  emitter: Mesh;
  update: (dt: number, time: number, fury: number, bodyLength: number) => void;
  reset: () => void;
  dispose: () => void;
}

/** Whiskers and loose brush strokes: verlet strands dragged by the body and blown back along it. */
export function createRibbons(rig: SpineRig, uniforms: DragonUniforms): Ribbons {
  const count = STRANDS.length * NODES;
  const now = new Float32Array(count * 3);
  const last = new Float32Array(count * 3);
  let fresh = true;

  const position = new Float32Array(count * 2 * 3);
  const coord = new Float32Array(count * 2 * 4);
  const index: number[] = [];
  STRANDS.forEach((strand, r) => {
    const seed = (r * 0.618) % 1;
    for (let i = 0; i < NODES; i++) {
      const k = (r * NODES + i) * 2;
      coord.set([i / (NODES - 1), 0, seed, strand.weight, i / (NODES - 1), 1, seed, strand.weight], k * 4);
      if (i < NODES - 1) index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  });
  const geo = new BufferGeometry();
  const posAttr = new BufferAttribute(position, 3).setUsage(DynamicDrawUsage);
  geo.setAttribute("position", posAttr);
  geo.setAttribute("aCoord", new BufferAttribute(coord, 4));
  geo.setIndex(index);

  const vertexShader = /* glsl */ `
    attribute vec4 aCoord;
    varying vec4 vCoord;
    void main() {
      vCoord = aCoord;
      gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
    }
  `;
  const mat = new ShaderMaterial({
    uniforms: { uNoise: uniforms.uNoise, uNight: uniforms.uNight },
    vertexShader,
    fragmentShader: /* glsl */ `
      ${GOLD_GLSL}
      uniform sampler2D uNoise;
      uniform float uNight;
      varying vec4 vCoord;
      void main() {
        float k = vCoord.x;
        float edge = 1.0 - abs(vCoord.y - 0.5) * 2.0;
        float hair = texture2D(uNoise, vec2(vCoord.y * 0.16 + vCoord.z * 9.0, k * 0.22 + vCoord.z)).b;
        float a = smoothstep(0.0, 0.4, edge);
        a *= 1.0 - smoothstep(0.25, 0.9, k) * smoothstep(0.38, 0.6, hair);
        a *= (1.0 - smoothstep(0.75, 1.0, k)) * vCoord.w;
        gl_FragColor = vec4(mix(vec3(0.03, 0.028, 0.036), gold(0.72 - k * 0.2), uNight), a * smoothstep(60.0, 20.0, 1.0 / gl_FragCoord.w));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: 2,
  });
  const emitMat = asEmitter(
    new ShaderMaterial({
      uniforms: { uNoise: uniforms.uNoise, uTime: uniforms.uTime },
      vertexShader,
      fragmentShader: /* glsl */ `
        uniform sampler2D uNoise;
        uniform float uTime;
        varying vec4 vCoord;
        void main() {
          float n = texture2D(uNoise, vec2(vCoord.x * 0.7 - uTime * 0.2, vCoord.z)).g;
          float e = smoothstep(0.45, 0.7, n) * smoothstep(0.1, 0.5, vCoord.x) * 0.4;
          e *= smoothstep(46.0, 20.0, 1.0 / gl_FragCoord.w);
          if (e < 0.03) discard;
          gl_FragColor = vec4(e, 0.0, 0.0, 1.0);
        }
      `,
    }),
  );
  emitMat.side = 2;

  const mesh = new Mesh(geo, mat);
  const emitter = new Mesh(geo, emitMat);
  mesh.frustumCulled = emitter.frustumCulled = false;
  mesh.renderOrder = 3;

  const root = new Vector3();
  const dir = new Vector3();
  const wind = new Vector3();
  const a = new Vector3();
  const b = new Vector3();
  const side = new Vector3();
  const eye = new Vector3(0, 0, 12);

  function anchor(strand: Strand) {
    const e = SPINE_SAMPLES - 1;
    if (strand.head) {
      root.copy(strand.head).applyMatrix4(rig.head);
      dir.copy(strand.launch).transformDirection(rig.head);
      if (strand.drift) wind.copy(strand.drift).transformDirection(rig.head);
      else wind.copy(rig.tan[e]).negate();
      return;
    }
    const i = Math.min(e, Math.round(strand.s! * e));
    const c = Math.cos(strand.angle!);
    const s = Math.sin(strand.angle!);
    root.copy(rig.pos[i]).addScaledVector(rig.up[i], c * rig.radius[i] * 0.8).addScaledVector(rig.right[i], s * rig.radius[i] * 0.8);
    dir.set(0, 0, 0)
      .addScaledVector(rig.right[i], strand.launch.x)
      .addScaledVector(rig.up[i], strand.launch.y)
      .addScaledVector(rig.tan[i], strand.launch.z)
      .normalize();
    wind.copy(rig.tan[i]).negate().addScaledVector(rig.up[i], strand.s! > 0.1 ? 0.55 : 0);
  }

  function update(dt: number, time: number, fury: number, bodyLength: number) {
    const size = bodyLength / DRAWN_AT;
    const h = Math.min(dt, 1 / 30);
    STRANDS.forEach((strand, r) => {
      anchor(strand);
      const base = r * NODES * 3;
      const rest = (strand.length * size) / (NODES - 1);
      if (fresh) {
        for (let i = 0; i < NODES; i++) {
          a.copy(root).addScaledVector(dir, rest * i * 0.4).addScaledVector(wind, rest * i * 0.6);
          a.toArray(now, base + i * 3);
          a.toArray(last, base + i * 3);
        }
      }
      for (let i = 0; i < NODES; i++) {
        const o = base + i * 3;
        const k = i / (NODES - 1);
        if (i < 2) {
          a.copy(root).addScaledVector(dir, rest * i).toArray(now, o);
          continue;
        }
        const phase = time * (1.5 + (r % 3) * 0.35) - k * 7 + r * 2.1;
        const force = 7 + fury * 10;
        const flap = (strand.drift ? 1.6 : 5.5) * (0.3 + k);
        const drag = 0.94;
        // A whisker holds a slow S of its own, as if drawn with one turn of the wrist.
        const curl = strand.drift ? Math.sin(k * strand.curl! + time * 0.35 + r) * (2 + 13 * k) : 0;
        for (let c = 0; c < 3; c++) {
          const x = now[o + c];
          const push =
            curl * rig.up[SPINE_SAMPLES - 1].getComponent(c) +
            wind.getComponent(c) * force +
            dir.getComponent(c) * 3.5 * (1 - k) +
            (c === 0 ? Math.sin(phase) : c === 1 ? Math.cos(phase * 0.83 + 1) : Math.sin(phase * 0.6 + 2) * 0.6) * flap;
          now[o + c] = x + (x - last[o + c]) * drag + push * h * h;
          last[o + c] = x;
        }
      }
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 1; i < NODES; i++) {
          const o = base + i * 3;
          a.fromArray(now, o - 3);
          b.fromArray(now, o).sub(a);
          const d = b.length() || 1e-4;
          b.multiplyScalar(rest / d).add(a).toArray(now, o);
        }
      }
      // Resist sharp folds, otherwise the ribbon flips over itself at a kink. Whiskers are springier still.
      for (let pass = strand.drift ? 2 : 1; pass > 0; pass--) for (let i = 2; i < NODES - 1; i++) {
        const o = base + i * 3;
        for (let c = 0; c < 3; c++) {
          const bend = ((now[o + c - 3] + now[o + c + 3]) * 0.5 - now[o + c]) * 0.35;
          now[o + c] += bend;
          last[o + c] += bend * 0.6;
        }
      }
      for (let i = 0; i < NODES; i++) {
        const o = base + i * 3;
        const k = i / (NODES - 1);
        a.fromArray(now, base + Math.max(0, i - 2) * 3);
        b.fromArray(now, base + Math.min(NODES - 1, i + 2) * 3).sub(a);
        a.fromArray(now, o);
        side.copy(eye).sub(a).cross(b).normalize();
        const press = Math.pow(Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.12)), 0.8) * (0.75 + 0.35 * Math.sin(k * 9 + r * 4));
        const w = strand.width * size * press;
        const q = (r * NODES + i) * 6;
        position[q] = a.x - side.x * w; position[q + 1] = a.y - side.y * w; position[q + 2] = a.z - side.z * w;
        position[q + 3] = a.x + side.x * w; position[q + 4] = a.y + side.y * w; position[q + 5] = a.z + side.z * w;
      }
    });
    fresh = false;
    posAttr.needsUpdate = true;
  }

  return {
    mesh,
    emitter,
    update,
    reset() {
      fresh = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      emitMat.dispose();
    },
  };
}
