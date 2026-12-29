import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  Camera,
  ClampToEdgeWrapping,
  CustomBlending,
  DynamicDrawUsage,
  HalfFloatType,
  LinearFilter,
  MaxEquation,
  Mesh,
  NormalBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SrcAlphaFactor,
  Vector2,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { NIGHT_LAYER } from "../layers";
import { inkNoiseTexture } from "./noise";

const MAX_STIRS = 96;

export interface InkFluid {
  /** Full-screen quad that paints the ink; add it to the scene drawn behind the dragon. */
  display: Mesh;
  /** Queues a push for the next step. Positions in NDC, velocity and radius in screen heights. */
  stir: (x: number, y: number, vx: number, vy: number, radius: number, weight: number, ink?: number) => void;
  /** pageShift is how far the page moved up since the last step, in screen heights. */
  step: (renderer: WebGLRenderer, dt: number, time: number, pageShift: number, emitters: Scene, camera: Camera) => void;
  resize: (width: number, height: number, simHeight: number, dyeHeight: number) => void;
  setStrength: (left: number, right: number) => void;
  /** 0 black sumi .. 1 cinnabar: what the ink turns to while the reader climbs back up. */
  setTide: (t: number) => void;
  /** Parts the ink around a point so what lies beneath stays readable. Position in uv, radius in screen heights. */
  setClearing: (u: number, v: number, radius: number, amount: number) => void;
  setIterations: (n: number) => void;
  /** Gold smoke for a black page. Turning it on or off starts from a clean sheet. */
  setNight: (on: boolean) => void;
  dispose: () => void;
}

const quadVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

function pass(uniforms: ShaderMaterial["uniforms"], fragmentShader: string) {
  return new ShaderMaterial({
    uniforms,
    vertexShader: quadVertex,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  });
}

function target() {
  return new WebGLRenderTarget(4, 4, {
    type: HalfFloatType,
    format: RGBAFormat,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    wrapS: ClampToEdgeWrapping,
    wrapT: ClampToEdgeWrapping,
    depthBuffer: false,
    stencilBuffer: false,
  });
}

/** Stable-fluids solver: the dragon paints density into the dye, the velocity field drags it off as smoke. */
export function createInkFluid(): InkFluid {
  const noise = inkNoiseTexture();
  let vel = [target(), target()];
  let prs = [target(), target()];
  let dye = [target(), target()];
  const curl = target();
  const div = target();

  const texel = { value: new Vector2() };
  const aspect = { value: 1 };
  const uDt = { value: 0.016 };
  const uTime = { value: 0 };
  const uShift = { value: 0 };
  const uVel = { value: vel[0].texture };
  const uPrs = { value: prs[0].texture };
  const uDye = { value: dye[0].texture };
  const uCurl = { value: curl.texture };
  const uDiv = { value: div.texture };
  const uNoise = { value: noise };

  const curlPass = pass({ uVel, uTexel: texel }, /* glsl */ `
    uniform sampler2D uVel; uniform vec2 uTexel; varying vec2 vUv;
    void main() {
      float l = texture2D(uVel, vUv - vec2(uTexel.x, 0.0)).y;
      float r = texture2D(uVel, vUv + vec2(uTexel.x, 0.0)).y;
      float b = texture2D(uVel, vUv - vec2(0.0, uTexel.y)).x;
      float t = texture2D(uVel, vUv + vec2(0.0, uTexel.y)).x;
      gl_FragColor = vec4(0.5 * ((r - l) - (t - b)), 0.0, 0.0, 1.0);
    }
  `);

  const advectPass = pass({ uVel, uCurl, uNoise, uTexel: texel, uAspect: aspect, uDt, uTime, uShift }, /* glsl */ `
    uniform sampler2D uVel, uCurl, uNoise;
    uniform vec2 uTexel; uniform float uAspect, uDt, uTime, uShift;
    varying vec2 vUv;
    float n(vec2 p) {
      return texture2D(uNoise, p * 0.42 + vec2(uTime * 0.013, -uTime * 0.021)).r
           + texture2D(uNoise, p * 1.1 - vec2(uTime * 0.03, uTime * 0.017)).g * 0.5;
    }
    void main() {
      vec2 v = texture2D(uVel, vUv).xy;
      vec2 from = vUv - uDt * v / vec2(uAspect, 1.0) - vec2(0.0, uShift);
      vec2 u = texture2D(uVel, from).xy * exp(-uDt * 1.15);

      float l = abs(texture2D(uCurl, vUv - vec2(uTexel.x, 0.0)).x);
      float r = abs(texture2D(uCurl, vUv + vec2(uTexel.x, 0.0)).x);
      float b = abs(texture2D(uCurl, vUv - vec2(0.0, uTexel.y)).x);
      float t = abs(texture2D(uCurl, vUv + vec2(0.0, uTexel.y)).x);
      float c = texture2D(uCurl, vUv).x;
      vec2 g = vec2(t - b, l - r);
      u += g / (length(g) + 1e-4) * c * uDt * 11.0;

      vec2 p = vUv * vec2(uAspect, 1.0);
      float e = 0.012;
      float n0 = n(p);
      u += vec2(n(p + vec2(0.0, e)) - n0, n0 - n(p + vec2(e, 0.0))) / e * uDt * 0.075;
      gl_FragColor = vec4(clamp(u, -3.0, 3.0), 0.0, 1.0);
    }
  `);

  const divPass = pass({ uVel, uTexel: texel }, /* glsl */ `
    uniform sampler2D uVel; uniform vec2 uTexel; varying vec2 vUv;
    void main() {
      float l = texture2D(uVel, vUv - vec2(uTexel.x, 0.0)).x;
      float r = texture2D(uVel, vUv + vec2(uTexel.x, 0.0)).x;
      float b = texture2D(uVel, vUv - vec2(0.0, uTexel.y)).y;
      float t = texture2D(uVel, vUv + vec2(0.0, uTexel.y)).y;
      gl_FragColor = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
    }
  `);

  const prsPass = pass({ uPrs, uDiv, uTexel: texel }, /* glsl */ `
    uniform sampler2D uPrs, uDiv; uniform vec2 uTexel; varying vec2 vUv;
    void main() {
      float l = texture2D(uPrs, vUv - vec2(uTexel.x, 0.0)).x;
      float r = texture2D(uPrs, vUv + vec2(uTexel.x, 0.0)).x;
      float b = texture2D(uPrs, vUv - vec2(0.0, uTexel.y)).x;
      float t = texture2D(uPrs, vUv + vec2(0.0, uTexel.y)).x;
      gl_FragColor = vec4((l + r + b + t - texture2D(uDiv, vUv).x) * 0.25, 0.0, 0.0, 1.0);
    }
  `);

  const gradPass = pass({ uPrs, uVel, uTexel: texel }, /* glsl */ `
    uniform sampler2D uPrs, uVel; uniform vec2 uTexel; varying vec2 vUv;
    void main() {
      float l = texture2D(uPrs, vUv - vec2(uTexel.x, 0.0)).x;
      float r = texture2D(uPrs, vUv + vec2(uTexel.x, 0.0)).x;
      float b = texture2D(uPrs, vUv - vec2(0.0, uTexel.y)).x;
      float t = texture2D(uPrs, vUv + vec2(0.0, uTexel.y)).x;
      gl_FragColor = vec4(texture2D(uVel, vUv).xy - 0.5 * vec2(r - l, t - b), 0.0, 1.0);
    }
  `);

  // R: wet black ink, G: cinnabar, B: what has soaked into the paper and only scrolls away.
  const uNight = { value: 0 };
  const uKeep = { value: 1 };
  const dyePass = pass({ uVel, uDye, uAspect: aspect, uDt, uShift, uNight, uKeep }, /* glsl */ `
    uniform sampler2D uVel, uDye;
    uniform float uAspect, uDt, uShift, uNight, uKeep;
    varying vec2 vUv;
    float inside(vec2 p) {
      vec2 s = step(vec2(0.0), p) * step(p, vec2(1.0));
      return s.x * s.y;
    }
    void main() {
      vec2 v = texture2D(uVel, vUv).xy;
      vec2 from = vUv - uDt * v / vec2(uAspect, 1.0) - vec2(0.0, uShift * 0.7);
      vec4 wet = texture2D(uDye, from) * inside(from);
      vec2 page = vUv - vec2(0.0, uShift);
      float soaked = texture2D(uDye, page).b * inside(page) * exp(-uDt * 0.4);
      float ink = max(0.0, wet.r * exp(-uDt * 0.8) - uDt * 0.035);
      float red = max(0.0, wet.g * exp(-uDt * 1.9) - uDt * 0.09);
      soaked += max(0.0, ink * 0.36 - soaked) * uDt * 0.4;
      gl_FragColor = vec4(vec3(ink, red, soaked * (1.0 - uNight)) * uKeep, 1.0);
    }
  `);

  const uStrength = { value: new Vector2(1, 1) };
  const uTide = { value: 0 };
  const uClearing = { value: new Vector4(0.5, 0.5, 0.3, 0) };
  const canvasPx = { value: new Vector2(1, 1) };
  const dyeTexel = { value: new Vector2() };
  const displayMat = new ShaderMaterial({
    uniforms: { uDye, uNoise, uStrength, uTide, uNight, uClearing, uCanvas: canvasPx, uTexel: dyeTexel },
    vertexShader: quadVertex,
    fragmentShader: /* glsl */ `
      uniform sampler2D uDye, uNoise;
      uniform vec2 uStrength, uCanvas, uTexel;
      uniform float uTide, uNight;
      uniform vec4 uClearing;
      varying vec2 vUv;
      void main() {
        vec2 px = vUv * uCanvas;
        vec4 grain = texture2D(uNoise, px / 520.0);
        vec4 fibre = texture2D(uNoise, px / vec2(260.0, 190.0));
        vec2 uv = vUv + (grain.gb - 0.5) * 7.0 / uCanvas;
        vec4 d = texture2D(uDye, uv);
        vec2 o = uTexel * 3.5;
        float around = 0.25 * (texture2D(uDye, uv + vec2(o.x, 0.0)).r + texture2D(uDye, uv - vec2(o.x, 0.0)).r
                             + texture2D(uDye, uv + vec2(0.0, o.y)).r + texture2D(uDye, uv - vec2(0.0, o.y)).r);

        // Wet ink bites in fast, breaks up over paper tooth, and piles pigment along its drying edge.
        float ink = d.r * (0.72 + 0.56 * grain.r);
        float body = 1.0 - exp(-ink * ink * 5.5 - ink * 0.75);
        float edge = clamp((d.r - around) * 5.0, 0.0, 0.35);
        float tooth = mix(0.72, 1.0, smoothstep(0.25, 0.6, fibre.a + ink * 0.55));
        float a = body * tooth + edge * smoothstep(0.03, 0.2, d.r);
        a = max(a, d.b * 0.6 * (0.55 + 0.9 * (grain.g - 0.2)));

        float red = d.g * (0.7 + 0.6 * grain.g);
        float ra = 1.0 - exp(-red * 2.4);
        vec3 col = mix(vec3(0.035, 0.032, 0.042), vec3(0.66, 0.12, 0.09), ra / max(ra + a * 0.55, 1e-3));
        // The turn spreads through the wash from its thin edges inward, so it never switches all at once.
        float turned = smoothstep(0.0, 0.35, uTide * 1.35 - a * 0.7 - grain.g * 0.3);
        col = mix(col, mix(vec3(0.62, 0.12, 0.1), vec3(0.3, 0.035, 0.04), a), turned);
        vec2 away = (vUv - uClearing.xy) * vec2(uCanvas.x / uCanvas.y, 1.0);
        float open = uClearing.w * (1.0 - smoothstep(0.55, 1.0, length(away) / uClearing.z + (grain.r - 0.5) * 0.5));
        float side = smoothstep(0.28, 0.62, vUv.x);
        gl_FragColor = vec4(col, clamp(max(a, ra), 0.0, 1.0) * mix(uStrength.x, uStrength.y, side) * (1.0 - open * 0.9));
        // Only a breath of it, so the dragon stays the one thing that shines.
        if (uNight > 0.5) gl_FragColor = vec4(0.6, 0.4, 0.09, clamp(a, 0.0, 1.0) * 0.12);
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: NormalBlending,
  });

  const plane = new PlaneGeometry(2, 2);
  const display = new Mesh(plane, displayMat);
  display.frustumCulled = false;
  display.renderOrder = 2;

  const quad = new Mesh(plane, curlPass);
  quad.frustumCulled = false;
  const quadScene = new Scene();
  quadScene.add(quad);
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const stirPos = new Float32Array(MAX_STIRS * 3);
  const stirVel = new Float32Array(MAX_STIRS * 4);
  let stirs = 0;
  const stirGeo = new BufferGeometry();
  const posAttr = new BufferAttribute(stirPos, 3).setUsage(DynamicDrawUsage);
  const velAttr = new BufferAttribute(stirVel, 4).setUsage(DynamicDrawUsage);
  stirGeo.setAttribute("position", posAttr);
  stirGeo.setAttribute("aPush", velAttr);
  const uGrid = { value: 1 };
  const stirMat = (ink: boolean) => {
    const m = new ShaderMaterial({
      uniforms: { uGrid },
      vertexShader: /* glsl */ `
        attribute vec4 aPush; // velocity, weight, ink
        uniform float uGrid;
        varying vec4 vPush;
        void main() {
          vPush = aPush;
          gl_PointSize = position.z * uGrid * 2.0;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: ink
        ? /* glsl */ `
          varying vec4 vPush;
          void main() {
            float g = smoothstep(0.32, 0.0, length(gl_PointCoord - 0.5)) * vPush.w;
            if (g < 0.01) discard;
            gl_FragColor = vec4(g, 0.0, 0.0, 1.0);
          }
        `
        : /* glsl */ `
          varying vec4 vPush;
          void main() {
            vec2 c = gl_PointCoord - 0.5;
            gl_FragColor = vec4(vPush.xy, 0.0, exp(-dot(c, c) * 14.0) * vPush.z * smoothstep(0.5, 0.35, length(c)));
          }
        `,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: CustomBlending,
    });
    m.blendEquation = ink ? MaxEquation : AddEquation;
    m.blendEquationAlpha = AddEquation;
    m.blendSrc = ink ? OneFactor : SrcAlphaFactor;
    m.blendDst = ink ? OneFactor : OneMinusSrcAlphaFactor;
    return m;
  };
  const pushMat = stirMat(false);
  const dropMat = stirMat(true);
  const stirPoints = new Points(stirGeo, pushMat);
  stirPoints.frustumCulled = false;
  const stirScene = new Scene();
  stirScene.add(stirPoints);

  let iterations = 14;
  let simH = 4;
  let dyeH = 4;

  const swap = (pair: WebGLRenderTarget[]) => pair.reverse();

  return {
    display,
    stir(x, y, vx, vy, radius, weight, ink = 0) {
      if (stirs >= MAX_STIRS) return;
      stirPos.set([x, y, radius], stirs * 3);
      stirVel.set([vx, vy, weight, ink], stirs * 4);
      stirs++;
    },
    step(renderer, dt, time, pageShift, emitters, camera) {
      const run = (mat: ShaderMaterial, to: WebGLRenderTarget) => {
        quad.material = mat;
        renderer.setRenderTarget(to);
        renderer.render(quadScene, flat);
      };
      uDt.value = dt;
      uTime.value = time;
      uShift.value = pageShift;

      uVel.value = vel[0].texture;
      run(curlPass, curl);
      run(advectPass, vel[1]);
      swap(vel);

      stirGeo.setDrawRange(0, stirs);
      posAttr.needsUpdate = velAttr.needsUpdate = true;
      uGrid.value = simH;
      stirPoints.material = pushMat;
      renderer.setRenderTarget(vel[0]);
      renderer.render(stirScene, flat);

      uVel.value = vel[0].texture;
      run(divPass, div);
      for (let i = 0; i < iterations; i++) {
        uPrs.value = prs[0].texture;
        run(prsPass, prs[1]);
        swap(prs);
      }
      uPrs.value = prs[0].texture;
      run(gradPass, vel[1]);
      swap(vel);

      uVel.value = vel[0].texture;
      uDye.value = dye[0].texture;
      run(dyePass, dye[1]);
      uKeep.value = 1;
      swap(dye);

      renderer.setRenderTarget(dye[0]);
      renderer.render(emitters, camera);
      uGrid.value = dyeH;
      stirPoints.material = dropMat;
      renderer.render(stirScene, flat);

      renderer.setRenderTarget(null);
      uDye.value = dye[0].texture;
      stirs = 0;
    },
    resize(width, height, simHeight, dyeHeight) {
      const a = width / height;
      simH = simHeight;
      dyeH = dyeHeight;
      const sw = Math.round(simHeight * a);
      const dw = Math.round(dyeHeight * a);
      [...vel, ...prs, curl, div].forEach((t) => t.setSize(sw, simHeight));
      dye.forEach((t) => t.setSize(dw, dyeHeight));
      texel.value.set(1 / sw, 1 / simHeight);
      dyeTexel.value.set(1 / dw, 1 / dyeHeight);
      aspect.value = a;
      canvasPx.value.set(width, height);
    },
    setStrength(left, right) {
      uStrength.value.set(left, right);
    },
    setClearing(u, v, radius, amount) {
      uClearing.value.set(u, v, radius, amount);
    },
    setTide(t) {
      uTide.value = t;
    },
    setIterations(n) {
      iterations = n;
    },
    setNight(on) {
      uNight.value = on ? 1 : 0;
      uKeep.value = 0;
      // Behind the veil by day, in front of it by night and only where it still stands.
      displayMat.depthTest = on;
      display.layers.set(on ? NIGHT_LAYER : 0);
    },
    dispose() {
      [...vel, ...prs, ...dye, curl, div].forEach((t) => t.dispose());
      [curlPass, advectPass, divPass, prsPass, gradPass, dyePass, displayMat, pushMat, dropMat].forEach((m) => m.dispose());
      plane.dispose();
      stirGeo.dispose();
    },
  };
}
