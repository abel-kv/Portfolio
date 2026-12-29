import { LinearMipmapLinearFilter, Mesh, PlaneGeometry, Scene, ShaderMaterial, Texture, TextureLoader } from "three";
import { inkNoiseTexture } from "./noise";

export interface PortraitFrame {
  /** Centre and height on screen, in world units of the flat camera. */
  x: number;
  y: number;
  height: number;
  /** 0..1, how much of the ink is on the paper. */
  reveal: number;
  /** false: it soaks outward from the eyes. true: it runs down from the hair. */
  pour: boolean;
  /** 0..1, how red the wet edge is. */
  tide: number;
}

export interface PortraitHandle {
  update: (time: number, frame: PortraitFrame) => void;
  setHover: (h: number) => void;
  dispose: () => void;
}

const IMAGE_ASPECT = 832 / 1179;

/** The portrait as an ink wash: only its dark tones print, so the photo's grey backdrop becomes bare paper. */
export function createPortraitReveal(scene: Scene, url: string): PortraitHandle {
  const uniforms = {
    uMap: { value: null as Texture | null },
    uNoise: { value: inkNoiseTexture() },
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uPour: { value: 0 },
    uTide: { value: 0 },
    uHover: { value: 0 },
  };
  const mat = new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap, uNoise;
      uniform float uTime, uReveal, uPour, uTide, uHover;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * vec2(${IMAGE_ASPECT.toFixed(4)}, 1.0);
        vec4 broad = texture2D(uNoise, p * 0.5);
        vec4 fine = texture2D(uNoise, p * 2.6 + 0.3);
        vec2 drift = vec2(texture2D(uNoise, p * 0.6 + uTime * 0.02).g, texture2D(uNoise, p * 0.6 - uTime * 0.017).r) - 0.5;
        vec2 uv = vUv + (fine.gb - 0.5) * 0.012 + drift * (0.05 * (1.0 - uReveal) + 0.022 * uHover);
        float lum = dot(texture2D(uMap, uv).rgb, vec3(0.3, 0.59, 0.11));

        float line = 1.0 - smoothstep(0.1, 0.3, lum);
        float wash = 1.0 - smoothstep(0.24, 0.5, lum);
        float ink = max(line, wash * 0.5) * (0.8 + 0.4 * (fine.r - 0.3));

        // Ragged brushed boundary: no edge of the photo survives.
        vec2 c = (vUv - vec2(0.5, 0.46)) * vec2(1.75, 1.75);
        float mask = 1.0 - smoothstep(0.62, 0.9, length(c) + (broad.r - 0.5) * 0.75 + (fine.g - 0.5) * 0.25);
        mask *= smoothstep(0.0, 0.28, vUv.y + (broad.g - 0.5) * 0.3);

        // The order in which the paper takes the ink: outward from the eyes, or down from the hair in uneven runs.
        float soaked = length((vUv - vec2(0.5, 0.53)) * vec2(0.9, 1.0)) * 0.9 + broad.r * 0.55;
        float runs = texture2D(uNoise, vec2(p.x * 2.2, p.y * 0.12)).g;
        float poured = (0.94 - vUv.y) * 0.95 + runs * 0.6 + (fine.r - 0.5) * 0.08;
        float seed = mix(soaked, poured, uPour);
        float front = uReveal * 1.55;
        float soak = 1.0 - smoothstep(front - 0.28, front, seed);
        float rim = smoothstep(front - 0.14, front - 0.04, seed) * (1.0 - smoothstep(front - 0.04, front, seed));

        float a = (ink * soak + rim * 0.35 * broad.g * (1.0 - uReveal)) * mask;
        float wet = smoothstep(front - 0.85, front - 0.1, seed) * uTide * (1.0 - smoothstep(0.8, 1.0, uReveal));
        gl_FragColor = vec4(mix(vec3(0.045, 0.04, 0.05), vec3(0.62, 0.13, 0.1), wet), clamp(a, 0.0, 0.94));
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });

  const geo = new PlaneGeometry(IMAGE_ASPECT, 1);
  const mesh = new Mesh(geo, mat);
  mesh.renderOrder = 1;
  mesh.visible = false;
  scene.add(mesh);

  let disposed = false;
  const texture = new TextureLoader().load(url, (tex) => {
    if (!disposed) uniforms.uMap.value = tex;
  });
  texture.minFilter = LinearMipmapLinearFilter;

  return {
    setHover(h) {
      uniforms.uHover.value += (h - uniforms.uHover.value) * 0.08;
    },
    update(time, { x, y, height, reveal, pour, tide }) {
      uniforms.uTime.value = time;
      uniforms.uReveal.value = reveal * reveal * (3 - 2 * reveal);
      uniforms.uPour.value = pour ? 1 : 0;
      uniforms.uTide.value = tide;
      mesh.scale.setScalar(height);
      mesh.position.set(x, y, 0);
      mesh.visible = uniforms.uMap.value !== null && reveal > 0;
    },
    dispose() {
      disposed = true;
      texture.dispose();
      geo.dispose();
      mat.dispose();
      scene.remove(mesh);
    },
  };
}
