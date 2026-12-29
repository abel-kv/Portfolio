import {
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
} from "three";
import { CAMERA_Z } from "../dragon/shots";

const MAX = 110;

export interface Drift {
  /** rush is how fast the page is moving, in screen heights per second, always positive. */
  update: (dt: number, time: number, upward: boolean, rush: number, halfW: number, halfH: number) => void;
  dispose: () => void;
}

/** Going down the page, black feathers fall past. Going back up, red leaves are swept off the ground and rise. */
export function createDrift(scene: Scene): Drift {
  const pos = new Float32Array(MAX * 3);
  const look = new Float32Array(MAX * 4); // size, alpha, seed, kind (0 feather, 1 leaf)
  const vel = new Float32Array(MAX * 3);
  const life = new Float32Array(MAX);
  let cursor = 0;
  let owed = 0;

  const plane = new PlaneGeometry(1, 1, 2, 10);
  const geo = new InstancedBufferGeometry();
  geo.index = plane.index;
  geo.setAttribute("position", plane.getAttribute("position"));
  geo.setAttribute("uv", plane.getAttribute("uv"));
  const posAttr = new InstancedBufferAttribute(pos, 3).setUsage(DynamicDrawUsage);
  const lookAttr = new InstancedBufferAttribute(look, 4).setUsage(DynamicDrawUsage);
  geo.setAttribute("aPos", posAttr);
  geo.setAttribute("aLook", lookAttr);
  geo.instanceCount = MAX;

  const uTime = { value: 0 };
  const mat = new ShaderMaterial({
    uniforms: { uTime },
    vertexShader: /* glsl */ `
      attribute vec3 aPos;
      attribute vec4 aLook;
      uniform float uTime;
      varying vec2 vUv;
      varying vec4 vLook;
      varying float vLit;
      mat3 turn(vec3 a) {
        vec3 s = sin(a), c = cos(a);
        return mat3(c.y * c.z, c.y * s.z, -s.y,
                    s.x * s.y * c.z - c.x * s.z, s.x * s.y * s.z + c.x * c.z, s.x * c.y,
                    c.x * s.y * c.z + s.x * s.z, c.x * s.y * s.z - s.x * c.z, c.x * c.y);
      }
      void main() {
        vUv = uv;
        vLook = aLook;
        float seed = aLook.z * 6.283;
        float pace = mix(0.8, 1.9, aLook.w);
        vec3 p = position;
        p.x *= mix(0.2, 0.52, aLook.w);
        float curl = p.y * p.y * mix(0.55, 0.9, aLook.w);
        p.z += curl * (0.6 + 0.5 * sin(uTime * 1.7 + seed)) + p.x * p.x * 1.6 * aLook.w;
        // Feathers rock like a cradle; leaves tumble right over.
        vec3 rock = vec3(1.1 + sin(uTime * 1.3 + seed) * 0.5, sin(uTime * 0.9 + seed * 2.0) * 0.7, seed + sin(uTime * 0.7 + seed) * 0.6);
        vec3 tumble = vec3(uTime * pace + seed, uTime * pace * 0.7 + seed * 3.0, seed * 2.0 + uTime * 0.6);
        mat3 m = turn(mix(rock, tumble, aLook.w));
        vLit = 0.72 + 0.28 * abs((m * vec3(0.0, 0.0, 1.0)).z);
        gl_Position = projectionMatrix * viewMatrix * vec4(aPos + m * p * aLook.x, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec4 vLook;
      varying float vLit;
      void main() {
        if (vLook.y < 0.01) discard;
        float x = (vUv.x - 0.5) * 2.0;
        float y = vUv.y;
        vec3 col;
        float shape;
        if (vLook.w > 0.5) {
          // Leaf: pointed oval, dark rim and veins, like the ones on the card.
          float w = pow(sin(3.1416 * pow(y, 0.82)), 0.8) * (0.93 + 0.07 * sin(y * 38.0 + vLook.z * 20.0));
          shape = w - abs(x);
          float vein = smoothstep(0.05, 0.0, abs(x)) + smoothstep(0.12, 0.0, abs(fract(y * 6.0 - abs(x) * 1.4) - 0.5) - 0.02) * 0.4;
          col = mix(vec3(0.6, 0.14, 0.12), vec3(0.8, 0.29, 0.25), fract(vLook.z * 7.3)) * vLit;
          col = mix(col, vec3(0.13, 0.03, 0.04), clamp(vein * 0.7, 0.0, 1.0));
          col = mix(vec3(0.07, 0.03, 0.035), col, smoothstep(0.02, 0.14, shape));
        } else {
          // Feather: a vane of slanted barbs, split here and there, on a pale quill.
          float w = (0.16 + 0.84 * smoothstep(0.08, 0.4, y)) * pow(1.0 - y, 0.42);
          float barb = fract((y - abs(x) * 0.22) * 34.0);
          float split = step(0.9, fract(sin(floor((y - abs(x) * 0.22) * 11.0) * 12.9 + vLook.z * 78.0) * 43758.5)) * step(0.35, abs(x));
          shape = y < 0.12 ? 0.05 - abs(x) : w - abs(x) - split;
          col = mix(vec3(0.03, 0.03, 0.04), vec3(0.24, 0.23, 0.25), smoothstep(0.6, 1.0, barb) * 0.6) * vLit;
          col = mix(col, vec3(0.62, 0.59, 0.55), smoothstep(0.05, 0.02, abs(x)));
        }
        float a = smoothstep(0.0, 0.05, shape) * vLook.y;
        if (a < 0.02) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  scene.add(mesh);

  const rand = (a: number, b: number) => a + Math.random() * (b - a);

  function spawn(leaf: boolean, rush: number, halfW: number, halfH: number) {
    const i = cursor++ % MAX;
    const o = i * 3;
    const z = rand(-3, 5.5);
    const shrink = (CAMERA_Z - z) / CAMERA_Z;
    pos[o] = rand(-1.05, 1.05) * halfW * shrink;
    pos[o + 1] = (leaf ? -1 : 1) * (halfH * shrink + rand(0.4, 2.5));
    pos[o + 2] = z;
    vel[o] = rand(-1, 1);
    vel[o + 1] = leaf ? rand(4, 8) + rush * 2.4 : -rand(1.6, 3.2) - rush * 0.9;
    vel[o + 2] = 0;
    look[i * 4] = leaf ? rand(0.28, 0.72) : rand(0.6, 1.25);
    look[i * 4 + 1] = 0;
    look[i * 4 + 2] = Math.random();
    look[i * 4 + 3] = leaf ? 1 : 0;
    life[i] = rand(2.8, 4.6);
  }

  return {
    update(dt, time, upward, rush, halfW, halfH) {
      uTime.value = time;
      if (rush > 0.15) {
        owed = Math.min(8, owed + dt * Math.min(upward ? 46 : 7, rush * (upward ? 22 : 3.2)));
        while (owed >= 1) {
          owed--;
          spawn(upward, rush, halfW, halfH);
        }
      }
      for (let i = 0; i < MAX; i++) {
        if (life[i] <= 0) {
          look[i * 4 + 1] = 0;
          continue;
        }
        life[i] -= dt;
        const o = i * 3;
        const leaf = look[i * 4 + 3] > 0.5;
        const seed = look[i * 4 + 2] * 6.283;
        if (leaf) {
          // The gust dies, then they sink again.
          vel[o + 1] += (-0.9 - vel[o + 1]) * Math.min(1, dt * 0.62);
          vel[o] += (Math.sin(time * 1.4 + pos[o + 1] * 0.5 + seed) * 3.2 - vel[o]) * Math.min(1, dt * 1.6);
        } else {
          vel[o + 1] += (-1.3 - vel[o + 1]) * Math.min(1, dt * 0.9);
          vel[o] = Math.sin(time * 1.3 + seed) * 1.5;
        }
        pos[o] += vel[o] * dt;
        pos[o + 1] += vel[o + 1] * dt;
        look[i * 4 + 1] = Math.min(1, life[i] * 1.6);
      }
      posAttr.needsUpdate = lookAttr.needsUpdate = true;
    },
    dispose() {
      scene.remove(mesh);
      geo.dispose();
      plane.dispose();
      mat.dispose();
    },
  };
}
