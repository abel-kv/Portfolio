import { useRef } from "react";
import { setMotionMode, useMotionMode } from "../motion/preference";
import { getLenis } from "../motion/scroll";

/** Turns the dragon and every other animation on or off. */
export function MotionSwitch() {
  const button = useRef<HTMLButtonElement>(null);
  const full = useMotionMode() === "full";

  function flip() {
    const el = button.current!;
    const before = el.getBoundingClientRect().top;
    setMotionMode(full ? "calm" : "full");
    // Pinned sections are far taller with the animations on. Keep the reader where they pressed.
    requestAnimationFrame(() => {
      const to = window.scrollY + el.getBoundingClientRect().top - before;
      const lenis = getLenis();
      lenis?.resize();
      if (lenis) lenis.scrollTo(to, { immediate: true, force: true });
      else window.scrollTo(0, to);
    });
  }

  return (
    <button ref={button} type="button" className="motion-switch" aria-pressed={full} onClick={flip}>
      <span className="motion-glyph" aria-hidden="true">{full ? "静" : "龍"}</span>
      {full ? "Calm the dragon" : "Unleash the dragon"}
    </button>
  );
}
