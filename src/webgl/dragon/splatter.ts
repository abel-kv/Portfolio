import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Points, ShaderMaterial, Vector3 } from "three";
import { DragonUniforms, GOLD_GLSL } from "./inkMaterials";
import { SPINE_SAMPLES, SpineRig } from "./spineRig";

export interface Splatter {
  points: Points;
  /** Sheds drops from the body; near = 0 anywhere along it, 1 only around the head. */
  burst: (count: number, force: number, near: number) => void;
  update: (dt: number, paperShift: number) => void;
  setPixelScale: (px: number) => void;
  /** Wipes every drop off the page. */
  clear: () => void;
  dispose: () => void;
}

/** Ink flicked off the body. Drops fly, hit the page, then stay stuck to the paper and scroll away with it. */
export function createSplatter(rig: SpineRig, uniforms: DragonUniforms, max: number): Splatter {
  const pos = new Float32Array(max * 3);
  const vel = new Float32Array(max * 3);
  const look = new Float32Array(max * 3); // size, alpha, seed
  const age = new Float32Array(max).fill(1e3);
  const flight = new Float32Array(max);
  const dry = new Float32Array(max);
  let cursor = 0;

  const geo = new BufferGeometry();
  const posAttr = new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage);
  const lookAttr = new BufferAttribute(look, 3).setUsage(DynamicDrawUsage);
  geo.setAttribute("position", posAttr);
  geo.setAttribute("aLook", lookAttr);

  const uPx = { value: 100 };
  const mat = new ShaderMaterial({
    uniforms: { uNoise: uniforms.uNoise, uNight: uniforms.uNight, uPx },
    vertexShader: /* glsl */ `
      attribute vec3 aLook;
      uniform float uPx, uNight;
      varying vec2 vLook;
      void main() {
        vLook = aLook.yz;
        vec4 mv = viewMatrix * vec4(position, 1.0);
        gl_PointSize = aLook.y > 0.0 ? max(2.0, aLook.x * uPx / -mv.z * (1.0 - 0.7 * uNight)) : 0.0;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GOLD_GLSL}
      uniform sampler2D uNoise;
      uniform float uNight;
      varying vec2 vLook;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float ang = atan(c.y, c.x);
        vec2 rim = vec2(cos(ang), sin(ang)) * 0.035 + vLook.y * vec2(1.0, 3.7);
        float wob = texture2D(uNoise, rim).r + texture2D(uNoise, rim * 3.0).b * 0.16;
        // Below 0.84 the blob would outgrow its square sprite and show flat, cut-off sides.
        float r = length(c) * max(0.86, 1.2 + (wob - 0.55) * 1.4);
        float a = smoothstep(0.42, 0.34, r);
        float ring = 0.82 + 0.18 * smoothstep(0.2, 0.34, r);
        gl_FragColor = vec4(mix(vec3(0.03, 0.028, 0.036), gold(0.45 + vLook.y * 0.45), uNight), a * ring * vLook.x);
      }
    `,
    transparent: true,
    depthWrite: false,
  });

  const points = new Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 4;
  const p = new Vector3();
  const d = new Vector3();

  return {
    points,
    burst(count, force, near) {
      for (let n = 0; n < count; n++) {
        const i = cursor++ % max;
        const s = near > 0 ? 1 - Math.random() * (1.05 - near) * 0.4 : 0.05 + Math.random() * 0.95;
        const j = Math.round(s * (SPINE_SAMPLES - 1));
        const ang = (Math.random() - 0.5) * 2.4;
        d.copy(rig.up[j]).multiplyScalar(Math.cos(ang)).addScaledVector(rig.right[j], Math.sin(ang));
        p.copy(rig.pos[j]).addScaledVector(d, rig.radius[j]);
        p.toArray(pos, i * 3);
        const speed = force * (0.35 + Math.random() * Math.random() * 1.6);
        d.multiplyScalar(speed).addScaledVector(rig.tan[j], -speed * 0.7);
        d.x += (Math.random() - 0.5) * speed;
        d.y += (Math.random() - 0.5) * speed;
        d.toArray(vel, i * 3);
        look[i * 3] = 0.045 + Math.pow(Math.random(), 6) * 0.3;
        look[i * 3 + 1] = 1;
        look[i * 3 + 2] = Math.random();
        age[i] = 0;
        flight[i] = 0.25 + Math.random() * 0.7;
        dry[i] = 2.5 + Math.random() * 4;
      }
    },
    update(dt, paperShift) {
      for (let i = 0; i < max; i++) {
        if (age[i] > flight[i] + dry[i]) {
          look[i * 3 + 1] = 0;
          continue;
        }
        age[i] += dt;
        const o = i * 3;
        if (age[i] < flight[i]) {
          const drag = Math.exp(-dt * 2.2);
          vel[o] *= drag;
          vel[o + 1] = vel[o + 1] * drag - 2.2 * dt;
          vel[o + 2] *= drag;
          pos[o] += vel[o] * dt;
          pos[o + 1] += vel[o + 1] * dt;
          pos[o + 2] += vel[o + 2] * dt;
        } else {
          pos[o + 1] += paperShift;
          look[o + 1] = Math.min(1, (1 - (age[i] - flight[i]) / dry[i]) * 1.8);
        }
      }
      posAttr.needsUpdate = true;
      lookAttr.needsUpdate = true;
    },
    setPixelScale(px) {
      uPx.value = px;
    },
    clear() {
      age.fill(1e3);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
