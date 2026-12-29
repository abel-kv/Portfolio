import {
  AnimationMixer,
  Camera,
  MeshStandardMaterial,
  Object3D,
  Scene,
  SkinnedMesh,
  Texture,
  Vector3,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { InkFluid } from "../ink/InkFluid";
import { NIGHT_LAYER } from "../layers";
import { inkNoiseTexture } from "../ink/noise";
import { Bristles, createBristles } from "./bristles";
import {
  createBodyEmitter,
  createBodyMaterial,
  createEyeMaterial,
  DragonUniforms,
} from "./inkMaterials";
import { createRibbons, Ribbons } from "./ribbons";
import { bodyLengthFor, CAMERA_FOV, nightRoute, peepRoute, routeFor, ShotName, Spot } from "./shots";
import { sculpt } from "./sculpt";
import { SPINE_SAMPLES, SpineRig } from "./spineRig";
import { createSplatter, Splatter } from "./splatter";
import { Trail } from "./trail";

const MODEL_URL = "/assets/dragon-cn.glb";
const STIR_EVERY = 3;
/** Seconds it holds a peep before it backs away. */
const LINGER = 1.7;

export interface DragonFrame {
  dt: number;
  time: number;
  /** The scene the page is showing. */
  shot: ShotName;
  /** The reader is heading back up the page. */
  upward: boolean;
  /** World units the page moved up since the last frame. */
  pageShift: number;
  lookX: number;
  lookY: number;
  /** Hang on the hero and breathe; no flight or rush. */
  calm: boolean;
  /** The page has no say for now: something else is directing the flights. */
  held: boolean;
}

export interface Dragon3DHandle {
  ready: Promise<void>;
  /** 0..1, how fast it is moving; drives how much ink it sheds. */
  readonly fury: number;
  readonly visible: boolean;
  /** Loaded, and nowhere on the page. */
  readonly absent: boolean;
  /** Only the head is looking in, at the vigil's request. */
  readonly peeping: boolean;
  /** Puts just the head in from the edge of the window, then backs out again. */
  peep: (spot: Spot) => void;
  /** Cuts a peep short. */
  withdraw: () => void;
  /** Drawn in dark gold and black, for a black page. */
  setNight: (on: boolean) => void;
  /** One of the flights across the black page. */
  flyByNight: (turn: number) => void;
  vanish: () => void;
  setViewport: (halfW: number, halfH: number, pixelHeight: number) => void;
  setDensity: (d: number) => void;
  update: (frame: DragonFrame) => void;
  stir: (fluid: InkFluid, camera: Camera, dt: number) => void;
  dispose: () => void;
}

interface Options {
  scene: Scene;
  emitters: Scene;
  onProgress: (fraction: number) => void;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function createDragon3D({ scene, emitters, onProgress }: Options): Dragon3DHandle {
  const uniforms: DragonUniforms = {
    uTime: { value: 0 },
    uSpine: { value: null },
    uNoise: { value: inkNoiseTexture() },
    uNormalMap: { value: null },
    uFury: { value: 0 },
    uNight: { value: 0 },
  };

  let rig: SpineRig | null = null;
  let mixer: AnimationMixer | null = null;
  let bristles: Bristles | null = null;
  let ribbons: Ribbons | null = null;
  let splatter: Splatter | null = null;
  let model: Object3D | null = null;
  const added: Array<{ parent: Scene; child: Object3D }> = [];
  const cleanup: Array<() => void> = [];

  let disposed = false;
  let density = 1;
  let pixelHeight = 1;
  const trail = new Trail();
  let halfW = 0;
  let halfH = 0;
  let shot: ShotName | null = null;
  let cruise = 12;
  let leaving = false;
  /** A scene is queued behind the one that is still leaving. */
  let waiting = false;
  /** Set while only the head is looking in from the edge. */
  let peeping: { held: number; out: boolean; hasty: boolean } | null = null;
  let inFrame = 0;
  let visible = false;
  let landed = true;
  let headVel = 0;
  let fury = 0;
  let rush = 0;
  let gaze = 0;
  let wasCalm: boolean | null = null;
  let lookX = 0;
  let lookY = 0;
  const lastNdc = new Float32Array(SPINE_SAMPLES * 2);
  let hasLast = false;

  const put = (parent: Scene, child: Object3D) => {
    child.visible = visible;
    child.traverse((o) => o.layers.enable(NIGHT_LAYER));
    parent.add(child);
    added.push({ parent, child });
  };

  const ready = new GLTFLoader()
    .loadAsync(MODEL_URL, (e) => e.total > 0 && onProgress(e.loaded / e.total))
    .then((gltf) => {
      model = gltf.scene;
      const skins: SkinnedMesh[] = [];
      model.traverse((n) => {
        if ((n as SkinnedMesh).isSkinnedMesh) skins.push(n as SkinnedMesh);
      });
      const source = (m: SkinnedMesh) => m.material as MeshStandardMaterial;
      const body = skins.find((m) => /hair/i.test(source(m).name)) ?? skins[0];
      const eyes = skins.find((m) => m !== body);

      const keep: Texture[] = [];
      const claim = (t: Texture | null) => {
        if (t) keep.push(t);
        return t;
      };
      uniforms.uNormalMap.value = claim(source(body).normalMap);
      source(body).emissiveMap?.dispose();
      cleanup.push(() => keep.forEach((t) => t.dispose()));
      if (disposed) return;

      model.updateMatrixWorld(true);
      const spine = new SpineRig(model, body);
      sculpt(body);
      rig = spine;
      uniforms.uSpine.value = rig.texture;

      const dress = (mesh: SkinnedMesh, paint: ReturnType<typeof createBodyMaterial>, ink?: typeof paint) => {
        source(mesh).dispose();
        mesh.material = paint;
        mesh.frustumCulled = false;
        if (ink) {
          const shadow = new SkinnedMesh(mesh.geometry, ink);
          shadow.bind(mesh.skeleton, mesh.bindMatrix);
          shadow.frustumCulled = false;
          put(emitters, shadow);
        }
        cleanup.push(() => {
          paint.dispose();
          ink?.dispose();
          mesh.geometry.dispose();
          mesh.skeleton.dispose();
        });
      };
      dress(body, createBodyMaterial(uniforms), createBodyEmitter(uniforms));
      if (eyes) dress(eyes, createEyeMaterial(uniforms));
      put(scene, model);

      bristles = createBristles(uniforms);
      bristles.setDensity(density);
      put(scene, bristles.mesh);
      put(emitters, bristles.emitter);
      ribbons = createRibbons(rig, uniforms);
      put(scene, ribbons.mesh);
      put(emitters, ribbons.emitter);
      splatter = createSplatter(rig, uniforms, 520);
      splatter.setPixelScale(pixelHeight);
      put(scene, splatter.points);

      const clip = gltf.animations[0];
      if (clip) {
        clip.tracks = clip.tracks.filter((t) => !spine.isDriven(t.name));
        mixer = new AnimationMixer(model);
        mixer.clipAction(clip).play();
      }
    });

  function show(on: boolean) {
    if (on === visible) return;
    visible = on;
    peeping = null;
    added.forEach(({ child }) => (child.visible = on));
    // Drops already on the paper stay when the dragon has gone.
    if (splatter) splatter.points.visible = true;
    hasLast = false;
    if (on) ribbons?.reset();
  }

  function fly(name: ShotName, upward: boolean) {
    const route = routeFor(name, upward ? "up" : "down", halfW, halfH);
    shot = name;
    // Already on its way out, or already gone.
    if (name === "away" && (leaving || !visible)) return;
    // The charge begins far off, so whatever is on screen has to clear it first.
    if (name === "charge" && visible) {
      waiting = true;
      if (!leaving) fly("away", upward);
      shot = name;
      return;
    }
    launch(route);
  }

  function launch(route: ReturnType<typeof routeFor>) {
    waiting = false;
    peeping = null;
    if (visible) trail.redirect(route.way);
    else {
      trail.start(route.way);
      headVel = route.speed;
    }
    cruise = route.speed;
    leaving = route.leaves;
    landed = false;
    show(true);
  }

  /** Puts it straight into the hero pose without a flight. */
  function hang() {
    trail.start(routeFor("hero", "still", halfW, halfH).way);
    trail.head += trail.remaining;
    shot = "hero";
    leaving = false;
    landed = true;
    headVel = 0;
    show(true);
  }

  function update(frame: DragonFrame) {
    if (!rig || !bristles || !ribbons || !splatter) return;
    const { dt, time, pageShift, calm } = frame;
    uniforms.uTime.value = time;
    if (calm) {
      if (!wasCalm) hang();
    } else if (frame.shot !== shot && !frame.held) {
      fly(frame.shot, frame.upward);
    }
    wasCalm = calm;

    splatter.update(dt, pageShift);
    if (!visible) {
      fury += (0 - fury) * Math.min(1, dt * 1.8);
      uniforms.uFury.value = fury;
      return;
    }

    const left = trail.remaining;
    // The tail has cleared the frame before the end of the line: no need to fly the rest of it unseen.
    if (leaving && left < trail.bodyLength + 4 && (inFrame === 0 || left <= 0)) {
      show(false);
      if (waiting) fly(shot!, frame.upward);
      return;
    }
    if (peeping) {
      const { out, hasty } = peeping;
      if (out && trail.head <= 0) {
        show(false);
        return;
      }
      if (!out && left < 0.12) {
        peeping.held += dt;
        peeping.out = peeping.held > LINGER;
      }
      const want = out ? (hasty ? -18 : -6) : Math.min(4.6, left * 2.4 + (peeping.held > 0 ? 0 : 0.12));
      headVel += (want - headVel) * Math.min(1, dt * (hasty ? 9 : 4.5));
    } else if (landed) {
      // Holds the pose exactly, but for a slow breath along the line.
      headVel += ((left + Math.sin(time * 0.42) * 0.1) * 1.6 - headVel) * Math.min(1, dt * 6);
    } else {
      const urge = dt > 0 ? Math.min(26, Math.abs(pageShift / dt) * 0.8) : 0;
      const top = cruise * (waiting ? 1.9 : 1) + urge;
      const want = leaving ? top : Math.min(top, Math.sqrt(Math.max(0, left)) * 6.4, Math.max(0, left) * 2.6 + 0.15);
      headVel += (want - headVel) * Math.min(1, dt * (want > headVel ? 2.6 : 11));
      if (!leaving && left < 0.12) {
        landed = true;
        // The brush lifts off the page.
        splatter.burst(34, 3.2, 0);
      }
    }
    trail.head += headVel * dt;

    const hurry = clamp01((Math.abs(headVel) - 2) / 18);
    rush += (hurry - rush) * Math.min(1, dt * 3);
    // It only turns its face to the reader as it arrives.
    const facing = leaving ? 0.12 : clamp01(1 - (left - 1) / 7);
    gaze += (facing - gaze) * Math.min(1, dt * 3);

    const target = rush * 0.8;
    fury += (target - fury) * Math.min(1, dt * (target > fury ? 9 : 1.8));
    uniforms.uFury.value = fury;

    lookX += (frame.lookX - lookX) * Math.min(1, dt * 3.5);
    lookY += (frame.lookY - lookY) * Math.min(1, dt * 3.5);

    if (mixer) {
      mixer.timeScale = 0.6 + fury * 0.5;
      mixer.update(dt);
    }
    rig.pose({
      path: trail,
      headArc: trail.head,
      dt,
      time,
      sway: (calm ? 0.05 : 0.09) + rush * 0.12,
      lookX,
      lookY,
      gaze,
      rush,
    });

    bristles.setBodyLength(trail.bodyLength);
    bristles.setHead(rig.head);
    ribbons.update(dt, time, fury, trail.bodyLength);

    const drops = dt * (calm ? 3 : 5 + fury * (uniforms.uNight.value ? 30 : 110));
    const n = Math.floor(drops) + (Math.random() < drops % 1 ? 1 : 0);
    if (n > 0) splatter.burst(n, 0.9 + fury * 4.5, 0);
  }

  const p = new Vector3();
  const q = new Vector3();
  function stir(fluid: InkFluid, camera: Camera, dt: number) {
    if (!rig || !visible || dt <= 0) return;
    inFrame = 0;
    for (let i = 0; i < SPINE_SAMPLES; i += STIR_EVERY) {
      p.copy(rig.pos[i]).project(camera);
      const px = p.x;
      const py = p.y;
      const aspect = (camera as unknown as { aspect: number }).aspect;
      const o = i * 2;
      const mx = hasLast ? ((px - lastNdc[o]) * 0.5 * aspect) / dt : 0;
      const my = hasLast ? ((py - lastNdc[o + 1]) * 0.5) / dt : 0;
      lastNdc[o] = px;
      lastNdc[o + 1] = py;
      if (Math.abs(px) > 1.3 || Math.abs(py) > 1.3 || p.z > 1) continue;
      if (rig.pos[i].z > -56) inFrame++;

      q.copy(rig.pos[i]).addScaledVector(rig.up[i], 0.5).project(camera);
      const ux = (q.x - px) * 0.5 * aspect;
      const uy = (q.y - py) * 0.5;
      q.copy(rig.pos[i]).addScaledVector(rig.tan[i], 0.5).project(camera);
      const tx = (q.x - px) * 0.5 * aspect;
      const ty = (q.y - py) * 0.5;
      const radius = Math.min(0.2, 0.05 + Math.hypot(ux, uy) * rig.radius[i] * 2.6);
      const back = 0.5 + fury * 3;
      const peel = 0.45 + fury * 3;
      fluid.stir(
        px + ux * 1.6,
        py + uy * 3.2,
        -tx * back + ux * peel + mx * 0.14,
        -ty * back + uy * peel + my * 0.14 + 0.012,
        radius,
        0.3,
      );
    }
    hasLast = true;
  }

  return {
    ready,
    get fury() {
      return fury;
    },
    get visible() {
      return visible;
    },
    get absent() {
      return !!splatter && !visible;
    },
    get peeping() {
      return !!peeping;
    },
    peep(spot) {
      if (!rig || visible) return;
      trail.start(peepRoute(spot, halfW, halfH));
      headVel = 0;
      leaving = landed = waiting = false;
      show(true);
      peeping = { held: 0, out: false, hasty: false };
    },
    withdraw() {
      if (peeping) peeping.out = peeping.hasty = true;
    },
    setNight(on) {
      uniforms.uNight.value = on ? 1 : 0;
      splatter?.clear();
    },
    flyByNight(turn) {
      if (rig && !visible) launch(nightRoute(turn, halfW, halfH));
    },
    vanish() {
      show(false);
    },
    setViewport(w, h, px) {
      halfW = w;
      halfH = h;
      trail.bodyLength = bodyLengthFor(w, h);
      pixelHeight = px / (2 * Math.tan((CAMERA_FOV * Math.PI) / 360));
      splatter?.setPixelScale(pixelHeight);
      // The old line no longer fits this window; stage the current scene again.
      if (visible) {
        show(false);
        if (wasCalm) hang();
        else shot = null;
      }
    },
    setDensity(d) {
      density = d;
      bristles?.setDensity(d);
    },
    update,
    stir,
    dispose() {
      disposed = true;
      added.forEach(({ parent, child }) => parent.remove(child));
      mixer?.stopAllAction();
      bristles?.dispose();
      ribbons?.dispose();
      splatter?.dispose();
      rig?.dispose();
      cleanup.forEach((fn) => fn());
    },
  };
}
