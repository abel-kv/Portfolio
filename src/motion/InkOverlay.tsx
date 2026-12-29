import { useEffect, useRef } from "react";
import anime from "animejs";
import { motionMode } from "./preference";

/**
 * Entry transition — a single washi-paper sheet drops away through an ink
 * wipe, revealing the live scene underneath. One slab from the top sweeps
 * downward as if a brush dragged it off the page; the vermilion seal pulses
 * once and fades with it.
 */
export function InkOverlay() {
  const slabRef = useRef<HTMLDivElement>(null);
  const sealRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (motionMode() === "calm") {
      if (slabRef.current) slabRef.current.style.transform = "translateY(-105%)";
      if (sealRef.current) sealRef.current.style.opacity = "0";
      return;
    }
    const tl = anime.timeline({ easing: "cubicBezier(.74,.04,.2,1)" });
    tl.add(
      {
        targets: sealRef.current,
        opacity: [0, 1, 1, 0],
        scale: [0.8, 1.05, 1, 0.95],
        duration: 1600,
      },
      0,
    );
    tl.add(
      {
        targets: slabRef.current,
        translateY: ["0%", "-105%"],
        duration: 1600,
        delay: 400,
      },
      0,
    );
  }, []);

  return (
    <div className="ink-overlay" aria-hidden="true">
      <div ref={slabRef} className="ink-slab-top" />
      <svg
        ref={sealRef}
        className="ink-seal"
        viewBox="0 0 160 160"
        width="100"
        height="100"
      >
        <defs>
          <filter id="seal-rough" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="2.1" numOctaves="2" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="2.6" />
          </filter>
        </defs>
        <g filter="url(#seal-rough)">
          <rect x="18" y="18" width="124" height="124" rx="4" fill="#c33028" />
        </g>
        <text
          x="80"
          y="110"
          textAnchor="middle"
          fontFamily="serif"
          fontSize="86"
          fill="#f3eee3"
          style={{ fontWeight: 700 }}
        >
          墨
        </text>
      </svg>
    </div>
  );
}
