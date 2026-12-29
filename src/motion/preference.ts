import { useSyncExternalStore } from "react";

export type MotionMode = "full" | "calm";

const KEY = "nb-motion";
const query = window.matchMedia("(prefers-reduced-motion: reduce)");
const listeners = new Set<() => void>();

function stored(): MotionMode | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "full" || v === "calm" ? v : null;
  } catch {
    return null;
  }
}

let chosen = stored();
const notify = () => {
  mark();
  listeners.forEach((fn) => fn());
};
query.addEventListener("change", notify);

/** An explicit choice on the page wins; otherwise follow the operating system. */
export function motionMode(): MotionMode {
  return chosen ?? (query.matches ? "calm" : "full");
}

/** Lets the stylesheet follow the same switch as the scripts. */
function mark() {
  document.documentElement.dataset.motion = motionMode();
}
mark();

export function setMotionMode(mode: MotionMode) {
  chosen = mode;
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // Private browsing: the choice just lasts for this visit.
  }
  notify();
}

export function onMotionMode(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useMotionMode(): MotionMode {
  return useSyncExternalStore(onMotionMode, motionMode);
}
