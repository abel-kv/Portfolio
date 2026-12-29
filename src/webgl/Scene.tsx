import { useEffect, useRef, useState } from "react";
import { MathUtils, OrthographicCamera, PerspectiveCamera, Scene as ThreeScene, WebGLRenderer } from "three";
import avatarUrl from "../../site/assets/avatar.png";
import { QualityConfig, useQualityTier } from "../hooks/useQualityTier";
import { headingUp } from "../motion/direction";
import { motionMode } from "../motion/preference";
import { createDragon3D } from "./dragon/Dragon3D";
import { bodyLengthFor, CAMERA_FOV, CAMERA_Z, ShotName } from "./dragon/shots";
import { createDrift } from "./ink/drift";
import { createInkField } from "./ink/InkField";
import { createInkFlow } from "./ink/InkFlow";
import { createInkFluid } from "./ink/InkFluid";
import { createInkVeil } from "./ink/InkVeil";
import { createPortraitReveal } from "./ink/PortraitReveal";
import { LEAF_LAYER, NIGHT_LAYER } from "./layers";
import { createVigil } from "./vigil";

const DETAIL = {
  high: { sim: 176, dye: 720, iterations: 14, blades: 1 },
  medium: { sim: 144, dye: 512, iterations: 10, blades: 0.75 },
  low: { sim: 112, dye: 360, iterations: 8, blades: 0.5 },
};

interface Stage {
  setQuality: (q: QualityConfig) => void;
  dispose: () => void;
}

/**
 * Paper wash and ink trails are drawn flat; the dragon is drawn over them with its own depth. Any element on the
 * page can call a scene for it with data-dragon="…"; the last one the reader has reached is the one that plays.
 */
function mountStage(
  host: HTMLDivElement,
  curtain: HTMLDivElement,
  quality: QualityConfig,
  onProgress: (p: number) => void,
): Stage {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  host.appendChild(renderer.domElement);

  const paper = new ThreeScene();
  const air = new ThreeScene();
  const emitters = new ThreeScene();
  const halfH = CAMERA_Z * Math.tan(MathUtils.degToRad(CAMERA_FOV / 2));
  const flat = new OrthographicCamera(-1, 1, halfH, -halfH, 0.1, 100);
  flat.position.z = 10;
  const camera = new PerspectiveCamera(CAMERA_FOV, 1, 0.1, 120);
  camera.position.z = CAMERA_Z;

  const flow = createInkFlow(paper);
  const portrait = createPortraitReveal(paper, avatarUrl);
  const fluid = createInkFluid();
  paper.add(fluid.display);
  const drops = createInkField(paper, 900);
  const drift = createDrift(air);
  air.traverse((o) => o.layers.enable(LEAF_LAYER));
  const dragon = createDragon3D({ scene: air, emitters, onProgress });
  dragon.ready.then(
    () => onProgress(1),
    (err) => {
      console.error("Dragon model failed to load", err);
      onProgress(1);
    },
  );

  const veil = createInkVeil();
  // Built now, so the first frame of ink does not stall.
  renderer.compile(veil.scene, flat);

  let q = quality;
  let width = 1;
  let height = 1;
  let cues: Array<{ top: number; shot: ShotName }> = [];

  function measure() {
    cues = Array.from(document.querySelectorAll<HTMLElement>("[data-dragon]"), (el) => ({
      top: el.getBoundingClientRect().top + window.scrollY,
      shot: el.dataset.dragon as ShotName,
    }));
  }

  function shotAt(y: number): ShotName {
    let shot: ShotName = "hero";
    for (const cue of cues) if (cue.top <= y + height * 0.56) shot = cue.shot;
    return shot;
  }

  function layout() {
    const resized = host.clientWidth !== width || host.clientHeight !== height;
    width = host.clientWidth;
    height = host.clientHeight;
    const aspect = width / height;
    renderer.setPixelRatio(q.dpr);
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    flat.left = -halfH * aspect;
    flat.right = halfH * aspect;
    flat.updateProjectionMatrix();
    veil.setAspect(aspect);

    const detail = DETAIL[q.tier];
    fluid.resize(width, height, detail.sim, detail.dye);
    fluid.setIterations(detail.iterations);
    const narrow = aspect < 0.9;
    fluid.setStrength(narrow ? 0.4 : 0.45, narrow ? 0.4 : 1);
    dragon.setDensity(detail.blades);
    if (resized) {
      dragon.setViewport(halfH * aspect, halfH, height * q.dpr);
    }
    measure();
  }
  layout();

  const vigil = createVigil({
    host,
    curtain,
    veil,
    dragon,
    frame: () => {
      const halfW = halfH * camera.aspect;
      return { halfW, halfH, bodyLength: bodyLengthFor(halfW, halfH) };
    },
    setNight(on) {
      dragon.setNight(on);
      fluid.setNight(on);
    },
  });
  const drawers = document.getElementsByClassName("inspector-drawer");

  const master = document.getElementById("master");
  const easel = master?.querySelector(".master-frame");
  const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

  /** Two ways in: from above it soaks out of the eyes, from below it runs down from the hair. */
  function paintPortrait(calm: boolean) {
    if (!master || !easel) return;
    const beat = master.getBoundingClientRect();
    const box = easel.getBoundingClientRect();
    const x = ((box.left + box.width / 2) / width) * 2 - 1;
    const y = 1 - ((box.top + box.height / 2) / height) * 2;
    const shown = box.top < height && box.bottom > 0;
    // Counted from the portrait itself, so it works both pinned and simply passing by.
    const above = (height * 0.86 - beat.top) / (height * 0.95) - Math.max(0, box.top - height * 0.5) / height;
    const below = (beat.bottom - height * 0.24) / (height * 0.8);
    const reveal = !shown ? 0 : calm ? 1 : clamp01(Math.min(above, below));
    portrait.setHover(Math.hypot(pointer.x - x, pointer.y - y) < 0.6 ? 1 : 0);
    portrait.update(time, {
      x: x * flat.right,
      y: y * halfH,
      height: (box.height / height) * 2 * halfH,
      reveal,
      pour: below < above,
      tide,
    });
    // Whatever the dragon left hanging in the air parts around the face.
    fluid.setClearing(x * 0.5 + 0.5, y * 0.5 + 0.54, (box.height / height) * 0.36, clamp01(reveal * 1.4));
  }

  const pointer = { x: 0, y: 0, dx: 0, dy: 0, over: false };
  function onPointerMove(e: PointerEvent) {
    const x = (e.clientX / width) * 2 - 1;
    const y = 1 - (e.clientY / height) * 2;
    const vx = pointer.over ? x - pointer.x : 0;
    const vy = pointer.over ? y - pointer.y : 0;
    pointer.dx += vx;
    pointer.dy += vy;
    pointer.x = x;
    pointer.y = y;
    pointer.over = true;
    drops.pushCursor(x * flat.right, y * halfH, vx, vy);
  }
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("resize", layout);
  const watcher = new ResizeObserver(measure);
  watcher.observe(document.body);

  let raf = 0;
  let last = performance.now();
  let time = 0;
  let scroll = window.scrollY;
  let pace = 0;
  let tide = 0;
  let climbed = -10;
  let settle = motionMode() === "calm" ? 1 : 0;
  const frame = (now: number) => {
    const calm = motionMode() === "calm";
    const gap = Math.max(0, (now - last) / 1000);
    const dt = Math.min(gap, 0.05) * (calm ? 0.6 : 1);
    // An open write-up is being read, however still the mouse is.
    vigil.update(Math.min(gap, 1), !calm && drawers.length === 0);
    last = now;
    time += dt;
    settle += ((calm ? 1 : 0) - settle) * Math.min(1, dt * 5);

    const y = window.scrollY;
    const shift = Math.max(-0.5, Math.min(0.5, (y - scroll) / height));
    scroll = y;

    dragon.update({
      dt,
      time,
      shot: shotAt(y),
      upward: headingUp(),
      pageShift: shift * 2 * halfH,
      lookX: pointer.x,
      lookY: pointer.y,
      calm,
      held: vigil.held,
    });
    // Calm mode has no flight: the dragon stays painted on the hero and scrolls away with it.
    camera.position.y = -settle * (y / height) * 2 * halfH;
    camera.updateMatrixWorld();

    flow.update(time, y);
    const moving = dt > 0 ? Math.abs(shift) / dt : 0;
    pace += (moving - pace) * Math.min(1, dt * 10);
    const upward = headingUp();
    if (upward && pace > 0.2) climbed = time;
    // The ink stays red while the climb lasts, then settles back to black.
    const red = !calm && upward && time - climbed < 1.4 ? 1 : 0;
    tide += (red - tide) * Math.min(1, dt * (red ? 2.6 : 1.1));
    fluid.setTide(tide);
    paintPortrait(calm);
    drift.update(dt, time, upward, calm ? 0 : pace, halfH * camera.aspect, halfH);
    drops.update(dt, time);

    if (dt > 0) {
      dragon.stir(fluid, camera, dt);
      const speed = Math.hypot(pointer.dx, pointer.dy);
      if (speed > 0.0005) {
        const k = 0.5 / dt;
        const cap = Math.min(1, 1.6 / (speed * k));
        fluid.stir(pointer.x, pointer.y, pointer.dx * k * camera.aspect * cap, pointer.dy * k * cap, 0.09, 0.7, Math.min(0.55, speed * 9));
      }
      pointer.dx = pointer.dy = 0;
      fluid.step(renderer, dt, time, shift, emitters, camera);
    }

    draw();
  };

  /** By day the page, then ink over it, then what lives in the black: the veil's depth cuts that off where it lifts. */
  function draw() {
    const { phase } = vigil;
    const black = phase === "night" || phase === "dawn";
    renderer.clear();
    if (phase !== "night") {
      flat.layers.set(0);
      camera.layers.set(black ? LEAF_LAYER : 0);
      renderer.render(paper, flat);
      renderer.clearDepth();
      renderer.render(air, camera);
    }
    if (black || phase === "dusk" || phase === "ebb") renderer.render(veil.scene, flat);
    if (black) {
      flat.layers.set(NIGHT_LAYER);
      camera.layers.set(NIGHT_LAYER);
      renderer.render(paper, flat);
      renderer.render(air, camera);
    }
  }
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    frame(now);
  };
  raf = requestAnimationFrame(tick);

  return {
    setQuality(next) {
      if (next.tier === q.tier) return;
      q = next;
      layout();
      // Resizing wipes the canvas; repaint now so the change never shows as a blank flash.
      frame(performance.now());
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", layout);
      watcher.disconnect();
      vigil.dispose();
      veil.dispose();
      flow.dispose();
      portrait.dispose();
      drift.dispose();
      fluid.dispose();
      drops.dispose();
      dragon.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export function Scene() {
  const host = useRef<HTMLDivElement>(null);
  const curtain = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [loaded, setLoaded] = useState(0);
  const quality = useQualityTier();
  const initial = useRef(quality);

  useEffect(() => {
    if (!host.current || !curtain.current) return;
    const s = mountStage(host.current, curtain.current, initial.current, (p) => setLoaded(Math.round(p * 100)));
    stage.current = s;
    return () => {
      stage.current = null;
      s.dispose();
    };
  }, []);

  useEffect(() => {
    stage.current?.setQuality(quality);
  }, [quality]);

  return (
    <>
      <div ref={host} className="webgl-stage" aria-hidden="true" />
      <div ref={curtain} className="nightfall" aria-hidden="true" />
      {loaded < 100 && (
        <div className="dragon-loader" aria-live="polite">
          <span className="mono">grinding the ink · {loaded}%</span>
        </div>
      )}
    </>
  );
}
