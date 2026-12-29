/** Pixels the reader has to travel the other way before it counts as turning round. */
const TURN = 40;

let upward = false;
let extreme = typeof window === "undefined" ? 0 : window.scrollY;
let started = false;

function onScroll() {
  const y = window.scrollY;
  if (upward ? y < extreme : y > extreme) extreme = y;
  if (Math.abs(y - extreme) > TURN) {
    upward = !upward;
    extreme = y;
    document.documentElement.dataset.flow = upward ? "up" : "down";
  }
}

/** Which way the reader is travelling. Shared by the page and the WebGL stage, and mirrored to <html data-flow>. */
export function headingUp() {
  if (!started) {
    started = true;
    document.documentElement.dataset.flow = "down";
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  return upward;
}
