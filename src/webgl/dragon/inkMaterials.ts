import {
  AddEquation,
  CustomBlending,
  DoubleSide,
  FrontSide,
  IUniform,
  MaxEquation,
  OneFactor,
  ShaderMaterial,
  Texture,
} from "three";
import { AXIS_Y, SPINE_SAMPLES, Z_HEAD, Z_TAIL } from "./spineRig";

export interface DragonUniforms {
  [name: string]: IUniform;
  uTime: IUniform<number>;
  uSpine: IUniform<Texture | null>;
  uNoise: IUniform<Texture | null>;
  uNormalMap: IUniform<Texture | null>;
  uFury: IUniform<number>;
  /** 1 while the page is black and the dragon is dark gold with black brushwork. */
  uNight: IUniform<number>;
}

/** Dark gold for the black page: from the shadowed side to where the light catches it. 0..1. */
export const GOLD_GLSL = /* glsl */ `
  vec3 gold(float k) {
    vec3 c = mix(vec3(0.17, 0.1, 0.018), vec3(0.62, 0.42, 0.075), smoothstep(0.0, 0.62, k));
    return mix(c, vec3(0.95, 0.76, 0.36), smoothstep(0.62, 1.0, k));
  }
`;

export const SPINE_GLSL = /* glsl */ `
  uniform highp sampler2D uSpine;
  const int SPINE_N = ${SPINE_SAMPLES};
  void spineFrame(float s, out vec3 p, out vec3 t, out vec3 u, out vec3 r, out float unit, out float girth) {
    float f = clamp(s, 0.0, 1.0) * float(SPINE_N - 1);
    int i = min(int(f), SPINE_N - 2);
    float m = f - float(i);
    vec4 a = mix(texelFetch(uSpine, ivec2(i, 0), 0), texelFetch(uSpine, ivec2(i + 1, 0), 0), m);
    vec4 b = mix(texelFetch(uSpine, ivec2(i, 1), 0), texelFetch(uSpine, ivec2(i + 1, 1), 0), m);
    vec3 c = mix(texelFetch(uSpine, ivec2(i, 2), 0).xyz, texelFetch(uSpine, ivec2(i + 1, 2), 0).xyz, m);
    p = a.xyz; unit = a.w; girth = b.w;
    t = normalize(b.xyz);
    u = normalize(c - t * dot(c, t));
    r = cross(u, t);
  }
`;

const bodyVertex = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  ${SPINE_GLSL}
  attribute float aSpine;
  varying vec3 vRest;
  varying vec3 vRestN;
  varying vec3 vWorld;
  varying vec3 vN;
  varying vec2 vUv;
  varying float vBody;
  varying float vTag;

  void main() {
    vUv = uv;
    vRest = position;
    vRestN = normal;

    #include <beginnormal_vertex>
    #include <begin_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vec3 world = (modelMatrix * vec4(transformed, 1.0)).xyz;
    vec3 wn = normalize(mat3(modelMatrix) * objectNormal);

    float s = (position.z - ${Z_TAIL.toFixed(1)}) / ${(Z_HEAD - Z_TAIL).toFixed(1)};
    vec3 p, t, u, r; float unit, girth;
    spineFrame(s, p, t, u, r, unit, girth);
    vec3 bent = p + (r * position.x + u * (position.y - ${AXIS_Y.toFixed(1)})) * unit;
    vec3 bentN = normalize(r * normal.x + u * normal.y + t * normal.z);
    vTag = aSpine;
    float own = smoothstep(0.75, 1.0, aSpine);
    vBody = own;
    vWorld = mix(world, bent, own);
    vN = normalize(mix(wn, bentN, own));
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

const toneGLSL = /* glsl */ `
  uniform float uTime;
  uniform float uFury;
  uniform sampler2D uNoise;
  uniform sampler2D uNormalMap;
  varying vec3 vRest;
  varying vec3 vRestN;
  varying vec3 vWorld;
  varying vec3 vN;
  varying vec2 vUv;
  varying float vBody;
  varying float vTag;

  float restS() { return clamp((vRest.z - ${Z_TAIL.toFixed(1)}) / ${(Z_HEAD - Z_TAIL).toFixed(1)}, 0.0, 1.2); }

  /** 0 along the belly line, 1 on the dorsal ridge. */
  float dorsalness() {
    vec2 radial = vec2(vRest.x, vRest.y - ${AXIS_Y.toFixed(1)});
    float body = radial.y / max(length(radial), 1.0);
    return mix(vRestN.y, body, vBody) * 0.5 + 0.5;
  }

  vec3 bumpedNormal(vec3 n) {
    vec3 dp1 = dFdx(vWorld), dp2 = dFdy(vWorld);
    vec2 du1 = dFdx(vUv), du2 = dFdy(vUv);
    vec3 p2 = cross(dp2, n), p1 = cross(n, dp1);
    vec3 t = p2 * du1.x + p1 * du2.x;
    vec3 b = p2 * du1.y + p1 * du2.y;
    float inv = inversesqrt(max(max(dot(t, t), dot(b, b)), 1e-12));
    vec3 m = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
    m.xy *= 1.7;
    return normalize(t * inv * m.x + b * inv * m.y + n * m.z);
  }
`;

const bodyFragment = /* glsl */ `
  ${toneGLSL}
  ${GOLD_GLSL}
  uniform float uNight;

  void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 v = normalize(cameraPosition - vWorld);
    vec3 bn = bumpedNormal(n);
    float s = restS();
    float isHead = smoothstep(0.985, 1.01, s) * (1.0 - vBody * 0.5);
    float antler = step(abs(vTag + 3.0), 0.5);
    float leg = step(abs(vTag + 4.0), 0.5);

    vec2 q = vec2(vRest.z, vRest.y + vRest.x * 0.8) * 0.001;
    vec4 broad = texture2D(uNoise, q * 0.55);
    vec4 mid = texture2D(uNoise, q * 2.3 + broad.rg * 0.12);
    vec4 fine = texture2D(uNoise, q * 7.0 + 0.37);
    vec4 grit = texture2D(uNoise, q * 23.0 + mid.rg * 0.3);
    float streak = texture2D(uNoise, vec2(q.x * 1.6, q.y * mix(6.0, 11.0, vBody)) + mid.rg * 0.06).b;
    float paper = texture2D(uNoise, gl_FragCoord.xy / 420.0).a;

    float d = dorsalness();
    float rim = 1.0 - abs(dot(n, v));
    vec3 light = normalize(vec3(-0.4, 0.75, 0.55));
    float relief = dot(bn, light) - dot(n, light);

    // How much ink is left in the brush: bare water at the tail, grey, then black for the rest of the stroke.
    float load = mix(0.14, 0.42, smoothstep(0.0, 0.12, s));
    load = mix(load, 0.7, smoothstep(0.2, 0.3, s + (broad.g - 0.5) * 0.08));
    load = mix(load, 1.0, smoothstep(0.33, 0.44, s + (broad.b - 0.5) * 0.1));

    // Back: pools of black that dried unevenly, a darker line where each one stopped.
    float wet = broad.r * 0.6 + mid.r * 0.45;
    float pool = smoothstep(0.4, 0.58, wet);
    float back = load * mix(0.66, 1.0, pool);
    back += load * 0.22 * (1.0 - smoothstep(0.0, 0.035, abs(wet - 0.47)));
    // Scales, only where the ink thinned: a few hairline arcs lifted out of the black.
    float patchy = smoothstep(0.5, 0.66, broad.g * 0.5 + mid.b * 0.55);
    back -= smoothstep(0.16, 0.5, relief) * patchy * 0.5 * vBody;
    // Dry bristle marks dragged along the body.
    back -= smoothstep(0.6, 0.78, streak) * 0.3 * (1.0 - pool);

    // Belly: bare paper, crossed by plate strokes that start fat at the black and die out before the edge.
    float across = clamp(d / 0.44, 0.0, 1.0);
    float plate = abs(fract(vRest.z / 54.0 + across * 0.55 + (mid.g - 0.5) * 0.25) - 0.5) * 2.0;
    float nib = mix(0.02, 0.24, across * across * across);
    float stroke = 1.0 - smoothstep(nib, nib + 0.12, plate);
    stroke *= smoothstep(0.02, 0.35, across) * smoothstep(0.24, 0.4, fine.r + across * 0.3);
    float belly = 0.03 + stroke * mix(0.5, 0.95, across) * smoothstep(0.24, 0.42, s);
    belly += smoothstep(0.48, 0.72, mid.b * 0.55 + broad.g * 0.5) * 0.26 * load;
    belly += smoothstep(0.66, 0.9, rim + (mid.b - 0.5) * 0.35) * 0.55;
    belly += (1.0 - smoothstep(0.3, 0.42, s)) * load * 0.5;

    // The two meet along a broken, spattered edge.
    float line = d + (mid.g - 0.5) * 0.16 + (streak - 0.5) * 0.1 + (grit.r - 0.5) * 0.22;
    float over = smoothstep(0.42, 0.5, line);
    float tone = mix(belly, back, over);
    // Flecks of dry paper left in the black.
    float fleck = smoothstep(0.7, 0.78, grit.g) * smoothstep(0.42, 0.62, fine.b);
    tone -= fleck * 0.7 * over * (1.0 - 0.7 * pool);
    // Wash dries darkest at its rim.
    tone += smoothstep(0.5, 0.85, rim) * 0.3 * (1.0 - smoothstep(0.2, 0.42, s));

    // Head: solid black. Only hairline edges catch the light, enough to find the brow, the nostril and the jaw.
    float lit = dot(n, light);
    float edge = smoothstep(0.42, 0.62, rim) * (1.0 - smoothstep(0.74, 0.9, rim)) * smoothstep(0.25, 0.8, lit);
    float line2 = smoothstep(0.24, 0.55, relief) * smoothstep(0.1, 0.6, lit);
    float face = 1.0 - edge * 0.3 * smoothstep(0.35, 0.6, streak) - line2 * 0.34;
    tone = mix(tone, face, isHead);

    // Antlers: grey, drawn along their length, black at the root and on the shaded side.
    float hair = texture2D(uNoise, vec2(vUv.x * 0.55 + 0.1, vUv.y * 0.35)).b;
    float tine = 0.42 + (0.55 - hair) * 1.5 + smoothstep(0.35, 0.0, vUv.y) * 0.55 + smoothstep(0.2, -0.7, dot(n, light)) * 0.5;
    tine = max(tine, smoothstep(0.6, 0.85, rim) * 0.95);
    tone = mix(tone, tine, antler);

    // The one leg is hardly there: a pale wash with a drawn edge.
    float faint = 0.12 + smoothstep(0.5, 0.75, mid.r + (streak - 0.5) * 0.4) * 0.3 + smoothstep(0.62, 0.9, rim) * 0.5 - relief * 0.2;
    tone = mix(tone, faint, leg);
    tone = mix(tone, 0.03 + smoothstep(0.5, 0.9, rim) * 0.5, step(abs(vTag + 1.0), 0.5));

    tone = clamp(tone, 0.0, 1.0);
    tone += (paper - 0.5) * tone * (1.0 - tone) * 1.3;

    if (uNight > 0.5) {
      // The same animal in gold leaf: the metal carries the shape, the brush only draws on top of it.
      float glow = smoothstep(68.0, 40.0, 1.0 / gl_FragCoord.w);
      float sheen = pow(max(dot(bn, normalize(light + v)), 0.0), 20.0);
      float metal = 0.44 + dot(bn, light) * 0.3 + sheen * 0.45 + (broad.g - 0.5) * 0.25 + (1.0 - over) * 0.08;

      // Grooves between the scales, and the drawn lines of the face.
      float black = smoothstep(0.12, 0.36, -relief) * mix(0.8, 1.0, isHead);
      // One long dry stroke down the back, and pools that broke away from it.
      float ridge = d + (streak - 0.5) * 0.3 + (mid.g - 0.5) * 0.14;
      float drawn = smoothstep(0.95, 1.01, ridge) + smoothstep(0.62, 0.68, wet) * smoothstep(0.56, 0.68, ridge);
      drawn *= 1.0 - smoothstep(0.5, 0.64, streak) * 0.85;
      black = max(black, min(drawn, 1.0) * vBody);
      black = max(black, stroke * (1.0 - over) * vBody * 0.9);
      // From afar the brushwork would only eat holes in the shape.
      black *= 1.0 - 0.6 * smoothstep(17.0, 34.0, 1.0 / gl_FragCoord.w);
      // The rim tells where one coil crosses another.
      black = max(black, smoothstep(0.84, 0.97, rim) * 0.95);
      float horn = smoothstep(0.55, 1.0, vUv.y + (hair - 0.5) * 0.5) * 0.7 + smoothstep(0.52, 0.66, hair) * 0.6;
      black = mix(black, min(horn, 0.92), antler);
      gl_FragColor = vec4(gold(metal) * glow * (1.0 - black * 0.94), 1.0);
      return;
    }

    // Toward the tail the brush runs out and paper shows through the stroke.
    float cover = 1.0;
    float gaps = streak * 0.55 + fine.a * 0.3 + mid.g * 0.25;
    cover -= smoothstep(0.6, 0.7, gaps) * (1.0 - smoothstep(0.02, 0.2, s)) * 0.95;
    cover -= smoothstep(0.84, 1.0, rim + (grit.b - 0.5) * 0.5) * over * 0.85 * step(-0.5, vTag);
    // Far off it is only a few dry strokes in the mist.
    float mist = smoothstep(64.0, 22.0, 1.0 / gl_FragCoord.w);
    cover = min(cover, mist * 1.7 - streak * 0.5);
    if (cover < paper * 0.55 + 0.1) discard;

    vec3 paperCol = vec3(0.93, 0.908, 0.862);
    vec3 inkCol = mix(vec3(0.035, 0.034, 0.038), vec3(0.008), isHead);
    vec3 col = mix(paperCol, inkCol, pow(clamp(tone, 0.0, 1.0), 0.9));
    col = mix(vec3(0.915, 0.89, 0.845), col, 0.35 + 0.65 * mist);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const bodyEmitFragment = /* glsl */ `
  ${toneGLSL}
  void main() {
    float s = restS();
    float back = smoothstep(0.45, 0.7, dorsalness());
    vec2 q = vec2(vRest.z, vRest.y + vRest.x * 0.8) * 0.001;
    float a = texture2D(uNoise, q * vec2(1.7, 2.6) + vec2(uTime * 0.11, uTime * 0.03)).r;
    float b = texture2D(uNoise, q * vec2(5.0, 7.0) + vec2(uTime * 0.23, -uTime * 0.05)).g;
    float vent = smoothstep(0.68 - uFury * 0.3, 0.84 - uFury * 0.18, a * 0.62 + b * 0.44);
    float tail = 1.0 - smoothstep(0.0, 0.16, s);
    float e = back * vent * (0.2 + uFury * 0.55) * (0.25 + 0.75 * smoothstep(0.2, 0.36, s)) + tail * 0.12;
    e *= smoothstep(46.0, 20.0, 1.0 / gl_FragCoord.w);
    if (e < 0.02) discard;
    gl_FragColor = vec4(e, 0.0, 0.0, 1.0);
  }
`;

export function createBodyMaterial(uniforms: DragonUniforms) {
  return new ShaderMaterial({
    uniforms,
    vertexShader: bodyVertex,
    fragmentShader: bodyFragment,
    side: DoubleSide,
  });
}

/** Writes ink density into the fluid's dye buffer. MAX blending keeps overlapping coils from stacking past full black. */
export function asEmitter(mat: ShaderMaterial) {
  mat.side = FrontSide;
  mat.depthTest = false;
  mat.depthWrite = false;
  mat.transparent = true;
  mat.blending = CustomBlending;
  mat.blendEquation = MaxEquation;
  mat.blendEquationAlpha = AddEquation;
  mat.blendSrc = OneFactor;
  mat.blendDst = OneFactor;
  return mat;
}

export function createBodyEmitter(uniforms: DragonUniforms) {
  return asEmitter(
    new ShaderMaterial({ uniforms, vertexShader: bodyVertex, fragmentShader: bodyEmitFragment }),
  );
}

const eyeVertex = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  uniform float uSwell;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec3 vAhead;
  varying vec3 vSkullUp;
  void main() {
    #include <beginnormal_vertex>
    #include <begin_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vN = normalize(mat3(modelMatrix) * objectNormal);
    vec3 ahead = (skinMatrix * vec4(0.0, -0.12, 1.0, 0.0)).xyz;
    vec3 skullUp = (skinMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
    vAhead = normalize(mat3(modelMatrix) * ahead);
    vSkullUp = normalize(mat3(modelMatrix) * skullUp);
    vec3 w = (modelMatrix * vec4(transformed, 1.0)).xyz + vN * uSwell;
    vWorld = w;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;

export function createEyeMaterial(uniforms: DragonUniforms) {
  return new ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uNight: uniforms.uNight, uSwell: { value: 0.008 } },
    vertexShader: eyeVertex,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      varying vec3 vN;
      varying vec3 vWorld;
      varying vec3 vAhead;
      varying vec3 vSkullUp;
      void main() {
        // A pale sliver round a black pupil: one touch of bare paper, no colour.
        vec3 look = normalize(vAhead * 0.7 + normalize(cameraPosition - vWorld));
        vec3 side = normalize(cross(vSkullUp, look));
        vec3 n = normalize(vN);
        vec2 at = vec2(dot(n, side), dot(n, cross(look, side)));
        float ring = length(at);
        float tone = 1.0 - smoothstep(0.3, 0.42, ring) * (1.0 - smoothstep(0.66, 0.9, ring)) * 0.92;
        // A heavy lid cuts the top off the eye, so it glares instead of staring.
        tone = max(tone, smoothstep(0.2, 0.32, at.y));
        tone -= (1.0 - smoothstep(0.03, 0.08, length(at - vec2(-0.1, 0.08)))) * 0.7;
        float mist = smoothstep(44.0, 26.0, 1.0 / gl_FragCoord.w);
        if (mist < 0.15) discard;
        vec3 col = mix(vec3(0.93, 0.908, 0.862), vec3(0.03), tone);
        gl_FragColor = vec4(mix(vec3(0.915, 0.89, 0.845), col, mist), 1.0);
        // On the black page the sliver burns, brighter than any of the gold around it.
        if (uNight > 0.5) gl_FragColor = vec4(mix(vec3(1.0, 0.86, 0.5), vec3(0.0), clamp(tone, 0.0, 1.0)) * mist, 1.0);
      }
    `,
  });
}
