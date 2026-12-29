import {
  BufferAttribute,
  BufferGeometry,
  NormalBlending,
  Points,
  Scene,
  ShaderMaterial,
} from "three";

export interface InkFieldHandle {
  points: Points;
  /** Position in world units of the flat camera, velocity in NDC. */
  pushCursor: (x: number, y: number, vx: number, vy: number) => void;
  update: (dt: number, t: number) => void;
  dispose: () => void;
}

/**
 * Cursor-reactive ink particle field.
 * Each move stamps a cluster of black ink drops with a bit of initial velocity
 * matching the stroke direction. Particles age out over ~2.5s with soft fade +
 * tiny jitter so they read as wet ink settling, not sparkles.
 *
 * Normal (multiply-ish) alpha blending — the canvas sits over the washi paper
 * background so black alpha darkens the page naturally.
 */
export function createInkField(scene: Scene, max = 1200): InkFieldHandle {
  const geo = new BufferGeometry();
  const pos = new Float32Array(max * 3);
  const vel = new Float32Array(max * 3);
  const age = new Float32Array(max);
  const maxAge = new Float32Array(max);
  const size = new Float32Array(max);
  const seed = new Float32Array(max);

  for (let i = 0; i < max; i++) {
    age[i] = 999; // dead by default
    maxAge[i] = 1.6;
    size[i] = 0;
    seed[i] = Math.random() * 1000;
  }

  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("aAge", new BufferAttribute(age, 1));
  geo.setAttribute("aMaxAge", new BufferAttribute(maxAge, 1));
  geo.setAttribute("aSize", new BufferAttribute(size, 1));
  geo.setAttribute("aSeed", new BufferAttribute(seed, 1));

  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uDPR: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aAge;
      attribute float aMaxAge;
      attribute float aSize;
      attribute float aSeed;
      uniform float uDPR;
      varying float vLife;
      varying float vSeed;
      void main() {
        vLife = 1.0 - clamp(aAge / aMaxAge, 0.0, 1.0);
        vSeed = aSeed;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float grow = mix(0.35, 1.0, smoothstep(0.0, 0.25, 1.0 - vLife));
        gl_PointSize = aSize * uDPR * grow * (0.6 + vLife * 0.9);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vLife;
      varying float vSeed;
      // cheap hash + fbm for ink edge noise
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i=floor(p); vec2 f=fract(p);
        float a=hash(i); float b=hash(i+vec2(1.0,0.0));
        float c=hash(i+vec2(0.0,1.0)); float d=hash(i+vec2(1.0,1.0));
        vec2 u=f*f*(3.0-2.0*f);
        return mix(a,b,u.x)+(c-a)*u.y*(1.0-u.x)+(d-b)*u.x*u.y;
      }
      float fbm(vec2 p){
        float v=0.0; float a=0.5;
        for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.0; a*=0.5; }
        return v;
      }
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float r = length(c);
        // base disc
        float disc = 1.0 - smoothstep(0.30, 0.50, r);
        // ragged ink edge
        float n = fbm(gl_PointCoord * 4.0 + vSeed);
        float edge = smoothstep(0.42, 0.18, r + (n - 0.5) * 0.35);
        float a = max(disc * 0.7, edge) * vLife;
        // core is darker, edges lighter — wet ink pool
        float core = smoothstep(0.35, 0.0, r);
        vec3 ink = mix(vec3(0.06, 0.05, 0.06), vec3(0.02, 0.02, 0.03), core);
        gl_FragColor = vec4(ink, a * 0.78);
      }
    `,
  });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 3;
  scene.add(points);

  let cursor = 0;
  function spawnAt(x: number, y: number, baseVx: number, baseVy: number, nDrops: number) {
    for (let k = 0; k < nDrops; k++) {
      const i = cursor % max;
      cursor++;
      const ix = i * 3;
      const spread = 0.35;
      pos[ix + 0] = x + (Math.random() - 0.5) * spread;
      pos[ix + 1] = y + (Math.random() - 0.5) * spread;
      pos[ix + 2] = 0;
      const jitter = 0.15;
      vel[ix + 0] = baseVx * 0.6 + (Math.random() - 0.5) * jitter;
      vel[ix + 1] = baseVy * 0.6 + (Math.random() - 0.5) * jitter;
      vel[ix + 2] = 0;
      age[i] = 0;
      maxAge[i] = 1.3 + Math.random() * 1.8;
      size[i] = 5 + Math.pow(Math.random(), 3) * 40;
      seed[i] = Math.random() * 1000;
    }
    (geo.attributes.position as BufferAttribute).needsUpdate = true;
    (geo.attributes.aAge as BufferAttribute).needsUpdate = true;
    (geo.attributes.aMaxAge as BufferAttribute).needsUpdate = true;
    (geo.attributes.aSize as BufferAttribute).needsUpdate = true;
    (geo.attributes.aSeed as BufferAttribute).needsUpdate = true;
  }

  return {
    points,
    pushCursor(x, y, vx, vy) {
      const speed = Math.hypot(vx, vy);
      if (speed < 0.004) return;
      spawnAt(x, y, vx * 6, vy * 6, Math.min(5, 1 + Math.floor(speed * 40)));
    },
    update(dt) {
      const posArr = pos;
      for (let i = 0; i < max; i++) {
        if (age[i] > maxAge[i]) continue;
        const ix = i * 3;
        posArr[ix] += vel[ix] * dt;
        posArr[ix + 1] += vel[ix + 1] * dt;
        // drag — ink settles
        vel[ix] *= 0.88;
        vel[ix + 1] *= 0.88;
        // gravity-ish downward drip
        vel[ix + 1] -= 0.04 * dt;
        age[i] += dt;
      }
      (geo.attributes.position as BufferAttribute).needsUpdate = true;
      (geo.attributes.aAge as BufferAttribute).needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      scene.remove(points);
    },
  };
}
