import { ShaderMaterial } from "three";

/**
 * Final grading pass: ACES Filmic tone mapping, cool shadows / warm highlights,
 * soft vignette, mild film grain. Fed by Composer.ts via ShaderPass.
 */
export const gradePass = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.78 },
    uGrain: { value: 0.045 },
    uShadowCool: { value: 0.07 },
    uHighlightWarm: { value: 0.09 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uShadowCool;
    uniform float uHighlightWarm;
    varying vec2 vUv;

    // ACES filmic tonemap (Krzysztof Narkowicz approx)
    vec3 aces(vec3 x) {
      float a = 2.51;
      float b = 0.03;
      float c = 2.43;
      float d = 0.59;
      float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;

      // split-tone: cool shadows, warm highlights
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 cool = vec3(0.45, 0.60, 0.82);
      vec3 warm = vec3(1.0, 0.76, 0.46);
      col = mix(col, col * cool, (1.0 - lum) * uShadowCool);
      col = mix(col, col * warm, lum * uHighlightWarm);

      // ACES tone map
      col = aces(col);

      // vignette
      float d = distance(vUv, vec2(0.5)) * uVignette;
      col *= smoothstep(1.0, 0.25, d);

      // grain
      float g = (hash(vUv * vec2(1024.0) + uTime) - 0.5) * uGrain;
      col += g;

      gl_FragColor = vec4(col, c.a);
    }
  `,
};

export function updateGradeTime(mat: ShaderMaterial, t: number) {
  if (mat.uniforms?.uTime) (mat.uniforms.uTime as any).value = t;
}
