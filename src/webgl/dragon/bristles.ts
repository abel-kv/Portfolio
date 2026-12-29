import {
  BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three";
import { asEmitter, DragonUniforms, GOLD_GLSL, SPINE_GLSL } from "./inkMaterials";

const SEGMENTS = 12;
/** Body length the stroke sizes below were judged at; they shrink with a smaller dragon. */
export const DRAWN_AT = 27.8;

interface Blade {
  /** Spine station 0..1, or -1 when rooted on the skull. */
  s: number;
  angle: number;
  length: number;
  width: number;
  lift: number;
  /** 0 pale wash .. 1 solid black. */
  weight: number;
  root: Vector3;
  dir: Vector3;
}

const NONE = new Vector3();

function gauss() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.PI * 2 * Math.random());
}
const between = (a: number, b: number) => a + Math.random() * (b - a);

function plantBlades(): Blade[] {
  const out: Blade[] = [];
  const grow = (n: number, make: () => Blade) => {
    for (let i = 0; i < n; i++) out.push(make());
  };

  const along = (s: number) => 0.3 + 0.7 * Math.min(1, s * 2.2);

  // The crest: separate flame-shaped strokes leaning back, in uneven clumps with gaps between them.
  grow(300, () => {
    const s = between(0.24, 0.98);
    const clump = 0.45 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(s * 74 + Math.sin(s * 23) * 2), 2);
    return {
      s, angle: gauss() * 0.16, length: between(0.4, 0.95) * clump * along(s), width: between(0.09, 0.2) * along(s),
      lift: between(0.6, 1.25), weight: between(0.88, 1), root: NONE, dir: NONE,
    };
  });
  // Dry-brush fringe where the black of the back breaks up.
  grow(1100, () => {
    const s = between(0.12, 0.98);
    return {
      s, angle: gauss() * 0.55, length: between(0.14, 0.4) * along(s), width: between(0.02, 0.06) * along(s),
      lift: between(0.15, 0.6), weight: between(0.5, 1), root: NONE, dir: NONE,
    };
  });
  // Single hairs flicked wide of the outline.
  grow(110, () => {
    const s = between(0.1, 0.97);
    return {
      s, angle: gauss() * 0.5, length: between(0.9, 2.1) * along(s), width: between(0.01, 0.024),
      lift: between(0.25, 0.75), weight: between(0.45, 0.9), root: NONE, dir: NONE,
    };
  });
  // The mane: long black locks thrown back off the neck.
  grow(250, () => {
    const s = 1 - Math.pow(Math.random(), 1.3) * 0.09;
    return {
      s, angle: gauss() * 0.6, length: between(0.8, 2), width: between(0.03, 0.16),
      lift: between(0.3, 0.95), weight: between(0.8, 1), root: NONE, dir: NONE,
    };
  });
  // The tail ends in a few split strokes.
  grow(46, () => ({
    s: between(0, 0.035), angle: between(-Math.PI, Math.PI), length: between(0.4, 1.1), width: between(0.01, 0.026),
    lift: between(0.05, 0.6), weight: between(0.25, 0.6), root: NONE, dir: NONE,
  }));
  // Skull, in the model's rest pose: crown and cheek ruff, radiating from the brow like flames.
  grow(400, () => {
    const side = Math.random() < 0.5 ? -1 : 1;
    const around = between(-0.7, 1.55);
    const z = between(2590, 2770);
    const r = between(56, 74);
    return {
      s: -1, angle: side, length: between(0.45, 1.7), width: between(0.025, 0.14), lift: between(0.15, 0.6),
      weight: between(0.75, 1),
      root: new Vector3(side * Math.cos(around) * r, 362 + Math.sin(around) * r, z),
      dir: new Vector3(side * Math.cos(around) * 0.5, Math.sin(around) * 0.85, -1).normalize(),
    };
  });
  // Paler, finer hair under the jaw.
  grow(150, () => {
    const side = (Math.random() < 0.5 ? -1 : 1) * between(0.3, 1.8);
    return {
      s: -1, angle: side, length: between(0.35, 1.1), width: between(0.015, 0.05), lift: between(0.1, 0.4),
      weight: between(0.35, 0.8),
      root: new Vector3(side * 32, 302, between(2620, 2790)),
      dir: new Vector3(side * 0.2, -0.75, -0.9).normalize(),
    };
  });
  // The tuft on the chin, one loaded dab of the brush.
  grow(80, () => {
    const side = between(-1, 1);
    return {
      s: -1, angle: side, length: between(0.25, 0.72), width: between(0.03, 0.085), lift: between(0.1, 0.4),
      weight: between(0.85, 1),
      root: new Vector3(side * 13, 304, between(2890, 2945)),
      dir: new Vector3(side * 0.35, -1, between(-0.35, 0.3)).normalize(),
    };
  });
  // Shuffled so that drawing only the first n still samples every region evenly.
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const bladeVertex = /* glsl */ `
  ${SPINE_GLSL}
  uniform float uTime;
  uniform float uFury;
  uniform float uBodyLength;
  uniform float uSize;
  uniform mat4 uHead;
  uniform sampler2D uNoise;
  attribute vec4 aShape;  // station, angle, length, width
  attribute vec3 aTrait;  // lift, weight, seed
  attribute vec3 aRoot;
  attribute vec3 aDir;
  varying vec2 vBlade;
  varying vec2 vTrait;
  varying float vStation;

  vec3 along(float k) {
    float len = aShape.z * uSize * (1.0 + uFury * 0.25);
    float lift = aTrait.x * (1.0 + uFury * 0.5);
    float seed = aTrait.z;
    float gust = texture2D(uNoise, vec2(seed * 7.13, uTime * 0.09 + seed * 3.0)).r - 0.5;
    float whip = sin(uTime * (2.6 + seed * 1.7) - k * 4.2 + seed * 40.0);
    vec3 p, t, u, r; float unit, girth;

    if (aShape.x < 0.0) {
      vec3 root = (uHead * vec4(aRoot, 1.0)).xyz;
      vec3 dir = normalize(mat3(uHead) * aDir);
      spineFrame(1.0 - k * len * 0.5 / uBodyLength, p, t, u, r, unit, girth);
      vec3 back = -t;
      vec3 drift = mix(dir, back, k * 0.3);
      return root + drift * len * k + (u * whip * 0.09 + r * gust * 0.7 + dir * lift * 0.25) * len * k * k;
    }

    // Trail back along the body's own curve so hair hugs the coils, then peel away toward the tip.
    spineFrame(aShape.x - k * len * 0.92 / uBodyLength, p, t, u, r, unit, girth);
    float ang = aShape.y + gust * 0.5 * k;
    vec3 radial = u * cos(ang) + r * sin(ang);
    float overshoot = max(0.0, k * len * 0.92 / uBodyLength - aShape.x) * uBodyLength;
    vec3 c = p - t * overshoot + radial * (girth * 0.86 + lift * len * pow(k, 0.85) * 0.62);
    return c + (r * whip * 0.10 + u * gust * 0.35) * len * k * k;
  }

  void main() {
    float k = position.y;
    vec3 here = along(k);
    vec3 next = along(k + 0.06);
    vec3 dir = normalize(next - here);
    vec3 side = normalize(cross(dir, normalize(cameraPosition - here)));
    float taper = smoothstep(-0.05, 0.16, k) * pow(1.0 - k, 0.75);
    vec3 world = here + side * position.x * aShape.w * uSize * taper * 2.0;
    vBlade = vec2(position.x + 0.5, k);
    vTrait = aTrait.yz;
    vStation = aShape.x;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

function buildGeometry(blades: Blade[]) {
  const geo = new InstancedBufferGeometry();
  const verts = new Float32Array((SEGMENTS + 1) * 2 * 3);
  const index: number[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    verts.set([-0.5, i / SEGMENTS, 0, 0.5, i / SEGMENTS, 0], i * 6);
    if (i < SEGMENTS) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  geo.setAttribute("position", new BufferAttribute(verts, 3));
  geo.setIndex(index);

  const shape = new Float32Array(blades.length * 4);
  const trait = new Float32Array(blades.length * 3);
  const root = new Float32Array(blades.length * 3);
  const dir = new Float32Array(blades.length * 3);
  blades.forEach((b, i) => {
    shape.set([b.s, b.angle, b.length, b.width], i * 4);
    trait.set([b.lift, b.weight, Math.random()], i * 3);
    b.root.toArray(root, i * 3);
    b.dir.toArray(dir, i * 3);
  });
  geo.setAttribute("aShape", new InstancedBufferAttribute(shape, 4));
  geo.setAttribute("aTrait", new InstancedBufferAttribute(trait, 3));
  geo.setAttribute("aRoot", new InstancedBufferAttribute(root, 3));
  geo.setAttribute("aDir", new InstancedBufferAttribute(dir, 3));
  return geo;
}

export interface Bristles {
  mesh: Mesh;
  emitter: Mesh;
  setBodyLength: (l: number) => void;
  setHead: (m: Matrix4) => void;
  /** 0..1 share of blades to draw. */
  setDensity: (d: number) => void;
  dispose: () => void;
}

export function createBristles(uniforms: DragonUniforms): Bristles {
  const blades = plantBlades();
  const geo = buildGeometry(blades);
  const own = { uBodyLength: { value: 1 }, uSize: { value: 1 }, uHead: { value: new Matrix4() } };
  const shared = { ...uniforms, ...own };

  const mat = new ShaderMaterial({
    uniforms: shared,
    vertexShader: bladeVertex,
    fragmentShader: /* glsl */ `
      ${GOLD_GLSL}
      uniform sampler2D uNoise;
      uniform float uNight;
      varying vec2 vBlade;
      varying vec2 vTrait;
      varying float vStation;
      void main() {
        float edge = 1.0 - abs(vBlade.x - 0.5) * 2.0;
        float hair = texture2D(uNoise, vec2(vBlade.x * 0.22 + vTrait.y * 5.0, vBlade.y * 0.05 + vTrait.y)).b;
        float a = smoothstep(0.0, 0.35, edge);
        a *= 1.0 - smoothstep(0.35, 0.95, vBlade.y) * smoothstep(0.35, 0.62, hair);
        a *= 1.0 - smoothstep(0.82, 1.0, vBlade.y);
        a *= smoothstep(0.0, 0.1, vBlade.y) * vTrait.x;
        vec3 col = mix(vec3(0.03, 0.028, 0.036), vec3(0.2, 0.19, 0.2), smoothstep(0.55, 0.85, hair) * 0.6);
        // Gold hair with black locks through it, every stroke dipped in ink at the root.
        float lock = step(0.72, fract(vTrait.y * 17.3));
        vec3 gilt = gold(0.2 + 0.5 * smoothstep(0.3, 0.7, hair) + 0.25 * fract(vTrait.y * 7.7));
        col = mix(col, gilt * smoothstep(0.04, 0.42, vBlade.y) * (1.0 - lock * 0.94), uNight);
        gl_FragColor = vec4(col, a * smoothstep(60.0, mix(20.0, 40.0, uNight), 1.0 / gl_FragCoord.w));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: 2,
  });

  const emitMat = asEmitter(
    new ShaderMaterial({
      uniforms: shared,
      vertexShader: bladeVertex,
      fragmentShader: /* glsl */ `
        uniform float uFury;
        uniform float uTime;
        varying vec2 vBlade;
        varying vec2 vTrait;
        varying float vStation;
        void main() {
          float gate = step(0.93 - uFury * 0.55, fract(vTrait.y * 13.7 + uTime * 0.13));
          float e = gate * smoothstep(0.35, 0.9, vBlade.y) * (vStation < 0.0 || vStation > 0.86 ? 0.95 : 0.8);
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
  mesh.renderOrder = 2;

  return {
    mesh,
    emitter,
    setBodyLength(l) {
      own.uBodyLength.value = l;
      own.uSize.value = l / DRAWN_AT;
    },
    setHead(m) {
      own.uHead.value.copy(m);
    },
    setDensity(d) {
      geo.instanceCount = Math.round(blades.length * d);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      emitMat.dispose();
    },
  };
}
