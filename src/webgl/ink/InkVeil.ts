import { AlwaysDepth, Mesh, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector4 } from "three";
import { inkNoiseTexture } from "./noise";

const DROPS = 8;

/** Points are in uv, from the bottom left. */
export interface InkVeil {
  /** One full-screen quad, drawn over the page. Whatever is drawn after it only shows where the ink still stands. */
  scene: Scene;
  /** Ink starts to spread from a point; more drops land and run into it. */
  pour: (u: number, v: number) => void;
  /** Black from edge to edge. */
  shut: () => void;
  /** Clear water starts to open the black from a point. */
  part: (u: number, v: number) => void;
  /** 0..1 through whichever of the two was started last. Runs backwards as well. */
  progress: (t: number) => void;
  setAspect: (aspect: number) => void;
  dispose: () => void;
}

/**
 * Every pixel has a moment at which the ink reaches it: the time a drop lands, plus the way from there, which is
 * shorter along the veins of the paper. Spreading is nothing but letting the clock pass those moments.
 */
export function createInkVeil(): InkVeil {
  const drops = Array.from({ length: DROPS }, () => new Vector4());
  const uniforms = {
    uNoise: { value: inkNoiseTexture() },
    uDrops: { value: drops },
    uSeed: { value: new Vector2() },
    uAspect: { value: 1 },
    uScale: { value: 1 },
    uT: { value: 0 },
    uPart: { value: 0 },
  };

  const mat = new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uNoise;
      uniform vec4 uDrops[${DROPS}]; // place in screen heights, when it lands, how slowly it runs
      uniform vec2 uSeed;
      uniform float uAspect, uScale, uT, uPart;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * vec2(uAspect, 1.0);
        vec4 low = texture2D(uNoise, p * 0.21 + uSeed);
        vec4 mid = texture2D(uNoise, p * 0.62 + uSeed.yx);
        vec4 fine = texture2D(uNoise, p * 2.4);
        vec2 q = p + (low.rg - 0.5) * 0.3 + (mid.gb - 0.5) * 0.09;

        float reached = 1e3;
        for (int i = 0; i < ${DROPS}; i++) {
          vec2 o = q - uDrops[i].xy;
          float r = length(o);
          vec2 way = o / max(r, 1e-3);
          vec2 own = uDrops[i].zw * 3.1 + uSeed;
          float vein = texture2D(uNoise, way * 0.2 + own + r * 0.05).g * 0.62
                     + texture2D(uNoise, way * 0.8 - own + r * 0.14).b * 0.38;
          reached = min(reached, uDrops[i].z + uDrops[i].w * pow(r, 1.3) * (0.35 + vein * 1.3));
        }
        reached *= uScale * mix(0.84, 0.6, uPart);
        // Below zero the ink is still on its way; the grain frays its edge.
        float since = uT - reached - (fine.r - 0.5) * 0.05 - (mid.r - 0.5) * 0.06;
        float begun = smoothstep(0.0, 0.05, uT);

        // Pouring: the paper goes damp and grey first, then the black runs in and fills up.
        float damp = smoothstep(-0.15, 0.03, since) * (0.16 + 0.5 * fine.g);
        float ink = smoothstep(0.0, 0.035, since) * mix(0.84 + 0.16 * fine.a, 1.0, smoothstep(0.03, 0.16, since));
        float poured = max(max(damp, ink) * begun, smoothstep(0.93, 1.0, uT));

        // Parting: most of it lifts at once and leaves a grey stain that dries out behind the edge.
        float lifted = smoothstep(-0.01, 0.05, since) * 0.74 + smoothstep(0.04, 0.32, since + (fine.g - 0.5) * 0.12) * 0.26;
        float left = 1.0 - max(lifted * begun, smoothstep(0.86, 1.0, uT));

        float a = mix(poured, left, uPart);
        gl_FragColor = vec4(vec3(0.045, 0.041, 0.052) * clamp((1.0 - a) * 3.0, 0.0, 1.0), a);
        gl_FragDepth = a > 0.5 ? 1.0 : 0.0;
      }
    `,
    transparent: true,
    depthFunc: AlwaysDepth,
  });

  const plane = new PlaneGeometry(2, 2);
  const quad = new Mesh(plane, mat);
  quad.frustumCulled = false;
  // Day or night, whatever the camera is set to see.
  quad.layers.enableAll();
  const scene = new Scene();
  scene.add(quad);

  function land(u: number, v: number) {
    const w = uniforms.uAspect.value;
    uniforms.uSeed.value.set(Math.random(), Math.random());
    drops[0].set(u * w, v, 0, 0.6);
    for (let i = 1; i < DROPS; i++) {
      // Each drop lands where there is most bare paper left.
      let widest = -1;
      for (let n = 0; n < 10; n++) {
        const x = Math.random() * w;
        const y = Math.random();
        const room = Math.min(...drops.slice(0, i).map((d) => Math.hypot(d.x - x, d.y - y)));
        if (room > widest) {
          widest = room;
          drops[i].x = x;
          drops[i].y = y;
        }
      }
      drops[i].z = 0.1 + (i / DROPS) * 0.4 + Math.random() * 0.06;
      drops[i].w = 0.85 + Math.random() * 0.7;
    }
    // The last corner to be reached decides the pace, so the page is always full by the end.
    let last = 0;
    for (let i = 0; i <= 14; i++) {
      for (let j = 0; j <= 14; j++) {
        const near = drops.map((d) => d.z + d.w * Math.hypot(d.x - (i / 14) * w, d.y - j / 14) ** 1.3);
        last = Math.max(last, Math.min(...near));
      }
    }
    uniforms.uScale.value = 1 / last;
    uniforms.uT.value = 0;
  }

  return {
    scene,
    pour(u, v) {
      land(u, v);
      uniforms.uPart.value = 0;
    },
    shut() {
      uniforms.uPart.value = 1;
      uniforms.uT.value = 0;
    },
    part(u, v) {
      land(u, v);
      uniforms.uPart.value = 1;
    },
    progress(t) {
      uniforms.uT.value = Math.min(1, Math.max(0, t));
    },
    setAspect(aspect) {
      uniforms.uAspect.value = aspect;
    },
    dispose() {
      plane.dispose();
      mat.dispose();
    },
  };
}
