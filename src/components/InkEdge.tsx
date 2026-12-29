import { useEffect, useRef, useState } from "react";

const noise = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** The surface of a pool of ink: black dragged on with a dry brush, single hairs flicking off it. */
export function InkEdge() {
  const ref = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(1440);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    watch.observe(ref.current!);
    return () => watch.disconnect();
  }, []);

  // A loaded edge that swells and dips, with single hairs of the brush flicking off it, all leaning one way.
  const crest = (x: number) => 118 - 30 * (0.5 + 0.5 * Math.sin(x * 0.0052 + 1.1)) - 20 * (0.5 + 0.5 * Math.sin(x * 0.0137 + 4)) - 5 * Math.sin(x * 0.061);
  let d = "M-20 141";
  for (let x = -20; x <= width + 20; x += 9) d += `L${x} ${(crest(x) + (noise(x) - 0.5) * 7).toFixed(1)}`;
  d += `L${width + 20} 141Z`;
  for (let x = -30, i = 0; x < width + 20; i++) {
    const patch = 0.5 + 0.5 * Math.sin(x * 0.011 + 0.6);
    const long = 10 + noise(i + 500) ** 2.4 * (24 + patch * 96);
    const w = 1.4 + noise(i) * 5.5;
    const lean = long * (0.34 + noise(i + 70) * 0.3);
    const y = crest(x) + 8;
    const tip = Math.max(2, y - long);
    d += `M${x.toFixed(1)} ${y.toFixed(1)}Q${(x + lean * 0.3).toFixed(1)} ${(y - long * 0.6).toFixed(1)} ${(x + lean).toFixed(1)} ${tip.toFixed(1)}Q${(x + w + lean * 0.45).toFixed(1)} ${(y - long * 0.45).toFixed(1)} ${(x + w).toFixed(1)} ${y.toFixed(1)}Z`;
    x += 1.5 + noise(i + 77) * (11 - patch * 7);
  }
  return (
    <svg ref={ref} className="ink-edge" viewBox={`0 0 ${width} 140`} aria-hidden="true">
      <path d={d} />
      {Array.from({ length: Math.round(width / 70) }, (_, i) => (
        <circle key={i} cx={noise(i + 210) * width} cy={16 + noise(i + 230) * 74} r={0.8 + noise(i + 250) ** 3 * 5} />
      ))}
    </svg>
  );
}
