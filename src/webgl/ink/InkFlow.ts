import {
  Mesh,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
} from "three";

export interface InkFlowHandle {
  mesh: Mesh;
  update: (t: number, scrollY: number) => void;
  dispose: () => void;
}

/**
 * Slow procedural ink flow that fills the viewport — looks like a cloud of
 * sumi ink drifting through a page, tied loosely to scroll so it responds
 * as the user moves through sections.
 */
export function createInkFlow(scene: Scene): InkFlowHandle {
  const geo = new PlaneGeometry(2, 2);
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uAspect: { value: window.innerWidth / window.innerHeight },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uScroll;
      uniform float uAspect;
      varying vec2 vUv;

      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i=floor(p); vec2 f=fract(p);
        float a=hash(i); float b=hash(i+vec2(1.0,0.0));
        float c=hash(i+vec2(0.0,1.0)); float d=hash(i+vec2(1.0,1.0));
        vec2 u=f*f*(3.0-2.0*f);
        return mix(a,b,u.x)+(c-a)*u.y*(1.0-u.x)+(d-b)*u.x*u.y;
      }
      float fbm(vec2 p){
        float v=0.0; float a=0.5;
        for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=0.5; }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        uv.x *= uAspect;
        // scroll-driven vertical drift
        vec2 p = uv * 1.6 + vec2(uTime * 0.012, -uScroll * 0.00045);
        // domain warping — this is what gives ink the flowing fibrous feel
        vec2 q = vec2(fbm(p), fbm(p + vec2(5.2, 1.3)));
        vec2 r = vec2(fbm(p + q + vec2(1.7, 9.2) + uTime * 0.03),
                      fbm(p + q + vec2(8.3, 2.8) - uTime * 0.02));
        float n = fbm(p + 1.8 * r);
        // ink mass — thresholded
        float ink = smoothstep(0.42, 0.78, n);
        // soft vignette so ink concentrates toward edges
        float vign = smoothstep(0.1, 0.55, distance(vUv, vec2(0.5)));
        ink *= 0.55 + 0.45 * vign;
        // strokes: add thin high-frequency streaks aligned with flow
        float strokes = fbm(p * 8.0 + r * 3.0);
        strokes = smoothstep(0.55, 0.85, strokes);
        ink = max(ink * 0.6, strokes * 0.4 * vign);
        vec3 col = vec3(0.045, 0.04, 0.05);
        gl_FragColor = vec4(col, ink * 0.07);
      }
    `,
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 0;
  scene.add(mesh);

  return {
    mesh,
    update(t, scrollY) {
      (mat.uniforms.uTime as any).value = t;
      (mat.uniforms.uScroll as any).value = scrollY;
      (mat.uniforms.uAspect as any).value = window.innerWidth / window.innerHeight;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      scene.remove(mesh);
    },
  };
}
