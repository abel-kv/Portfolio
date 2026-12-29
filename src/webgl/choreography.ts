import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PerspectiveCamera, Vector3 } from "three";

gsap.registerPlugin(ScrollTrigger);

export interface Waypoint {
  id: string;
  pos: [number, number, number];
  look: [number, number, number];
  fov?: number;
}

/**
 * The portfolio's camera path, keyed by section id in the DOM.
 * Each waypoint is where the camera ends up when the section's top reaches
 * the viewport top; ScrollTrigger scrubs between them with Lenis smoothing.
 */
export const WAYPOINTS: Waypoint[] = [
  { id: "hero", pos: [0, 2.4, 10], look: [0, 1.2, -20], fov: 56 },
  { id: "selected-work", pos: [-6, 2.6, -14], look: [1, 1.4, -36], fov: 52 },
  { id: "case-inspector", pos: [3.8, 1.6, -22], look: [0.5, 1.3, -40], fov: 46 },
  { id: "engineering-notes", pos: [-3.2, 2.8, -70], look: [0, 1.0, -100], fov: 54 },
  { id: "contact", pos: [0, 3.2, -140], look: [0, 1.0, -220], fov: 60 },
];

export function bindCameraToScroll(camera: PerspectiveCamera) {
  const tempFrom = new Vector3();
  const tempTo = new Vector3();
  const lookFrom = new Vector3();
  const lookTo = new Vector3();
  const curLook = new Vector3();

  const sections = WAYPOINTS.map((w) => ({
    wp: w,
    el: document.getElementById(w.id),
  })).filter((s) => s.el);

  if (sections.length < 2) return () => {};

  const total = sections.length - 1;
  const spans: ScrollTrigger[] = [];

  for (let i = 0; i < total; i++) {
    const a = sections[i];
    const b = sections[i + 1];
    const st = ScrollTrigger.create({
      trigger: a.el!,
      endTrigger: b.el!,
      start: "top top",
      end: "top top",
      scrub: 0.6,
      onUpdate(self) {
        const p = self.progress;
        tempFrom.set(...a.wp.pos);
        tempTo.set(...b.wp.pos);
        camera.position.lerpVectors(tempFrom, tempTo, p);
        lookFrom.set(...a.wp.look);
        lookTo.set(...b.wp.look);
        curLook.lerpVectors(lookFrom, lookTo, p);
        camera.lookAt(curLook);
        const fovA = a.wp.fov ?? 55;
        const fovB = b.wp.fov ?? 55;
        camera.fov = fovA + (fovB - fovA) * p;
        camera.updateProjectionMatrix();
      },
    });
    spans.push(st);
  }

  // initial state
  const first = sections[0].wp;
  camera.position.set(...first.pos);
  camera.lookAt(new Vector3(...first.look));

  return () => spans.forEach((s) => s.kill());
}
