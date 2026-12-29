import { headingUp } from "./direction";
import { motionMode, onMotionMode } from "./preference";

/**
 * Elements marked data-reveal are brushed on from below when the reader is heading down, and let down like a
 * hanging scroll when heading back up. They reset once out of sight, so both directions always have their say.
 */
export function initReveals(root: HTMLElement) {
  const watched = new Set<Element>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement;
        if (e.isIntersecting && e.intersectionRatio >= 0.12) {
          if (el.dataset.reveal === "in") continue;
          el.dataset.from = headingUp() ? "above" : "below";
          // The starting pose has to be painted before it can be animated away from.
          void el.offsetWidth;
          el.dataset.reveal = "in";
        } else if (!e.isIntersecting && motionMode() === "full") {
          // Both entrances begin fully clipped and shifted, which the observer also reports as "not intersecting".
          // While one is running, wait for its end before judging.
          if (!el.getAnimations().some((a) => a instanceof CSSAnimation)) el.dataset.reveal = "";
        }
      }
    },
    { threshold: [0, 0.12] },
  );

  const settled = (e: AnimationEvent) => {
    const el = e.target as HTMLElement;
    if (el.dataset.reveal !== "in" || motionMode() !== "full") return;
    const r = el.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= window.innerHeight) el.dataset.reveal = "";
  };
  root.addEventListener("animationend", settled);

  const scan = () => {
    root.querySelectorAll("[data-reveal]").forEach((el) => {
      if (watched.has(el)) return;
      watched.add(el);
      io.observe(el);
    });
    watched.forEach((el) => {
      if (el.isConnected) return;
      watched.delete(el);
      io.unobserve(el);
    });
  };
  scan();
  const added = new MutationObserver(scan);
  added.observe(root, { childList: true, subtree: true });
  const off = onMotionMode(() => {
    if (motionMode() === "calm") watched.forEach((el) => ((el as HTMLElement).dataset.reveal = "in"));
  });
  return () => {
    io.disconnect();
    root.removeEventListener("animationend", settled);
    added.disconnect();
    off();
  };
}
