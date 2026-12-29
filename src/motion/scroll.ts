import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motionMode, onMotionMode } from "./preference";

gsap.registerPlugin(ScrollTrigger);

let instance: Lenis | null = null;

onMotionMode(() => {
  if (instance) instance.options.smoothWheel = motionMode() === "full";
});

/**
 * Create and bind a single Lenis instance synced to GSAP's ticker.
 * No duplicate RAF loops — Lenis is driven by gsap.ticker.
 */
export function initSmoothScroll(): Lenis {
  if (instance) return instance;

  instance = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: motionMode() === "full",
    // The on-page switch decides, and it already starts from the visitor's OS setting.
    respectReducedMotion: false,
    syncTouch: false,
    lerp: 0.1,
  });

  instance.on("scroll", ScrollTrigger.update);

  gsap.ticker.add((time) => {
    instance?.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  document.documentElement.classList.add("lenis", "lenis-smooth");
  return instance;
}

export function destroySmoothScroll(): void {
  if (!instance) return;
  instance.destroy();
  instance = null;
  document.documentElement.classList.remove("lenis", "lenis-smooth");
}

export function getLenis(): Lenis | null {
  return instance;
}

/** Travels to a section: slowly enough to watch the dragon fly there, or at once in calm mode. */
export function scrollTo(target: string) {
  instance?.scrollTo(target, { duration: 1.9, immediate: motionMode() === "calm" });
}
