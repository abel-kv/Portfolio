import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { KATA } from "../data/craft";
import { portfolio, type Project } from "../data/portfolio";
import { getLenis } from "../motion/scroll";
import { useMotionMode } from "../motion/preference";
import { line, Pt, smooth, stroke } from "./brush";

const forms = portfolio.projects.filter((p) => KATA[p.name]);

/**
 * One stroke per project, as fractions of the drawing area. The five steps sit on its crests and dips (every point but
 * the first and last), so a label above a crest or below a dip always has open paper around it.
 */
const STROKES: Pt[][] = [
  [[0.015, 0.7], [0.1, 0.4], [0.3, 0.62], [0.5, 0.4], [0.7, 0.62], [0.9, 0.36], [0.99, 0.5]],
  [[0.015, 0.44], [0.1, 0.56], [0.3, 0.36], [0.5, 0.68], [0.7, 0.4], [0.9, 0.56], [0.99, 0.46]],
  [[0.015, 0.54], [0.1, 0.42], [0.3, 0.57], [0.5, 0.33], [0.7, 0.66], [0.9, 0.43], [0.99, 0.56]],
  [[0.015, 0.36], [0.1, 0.62], [0.3, 0.42], [0.5, 0.6], [0.7, 0.34], [0.9, 0.62], [0.99, 0.5]],
];

/** How far along the drawn line the brush passes a given point, 0..1. */
function reach(pts: Pt[], [x, y]: Pt) {
  let best = 0;
  let near = Infinity;
  pts.forEach((p, i) => {
    const d = Math.hypot(p[0] - x, p[1] - y);
    if (d < near) [near, best] = [d, i];
  });
  return best / (pts.length - 1);
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => x * x * (3 - 2 * x);

function useNarrow() {
  const query = "(max-width: 860px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setNarrow(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return narrow;
}

function Form({ project, index, narrow, onOpen }: { project: Project; index: number; narrow: boolean; onOpen: () => void }) {
  const { gist, steps } = KATA[project.name];
  const { w, h, pts, shape, stops } = useMemo(() => {
    const [w, h] = narrow ? [320, 460] : [1200, 380];
    const way = STROKES[index % STROKES.length].map(([x, y]): Pt => (narrow ? [16 + (y - 0.3) * 60, x * h] : [x * w, y * h]));
    const pts = smooth(way, narrow ? 4 : 6);
    const stops = way.slice(1, -1).map((p, i) => ({ x: p[0], y: p[1], t: reach(pts, p), crest: STROKES[index % STROKES.length][i][1] > STROKES[index % STROKES.length][i + 1][1] }));
    return { w, h, pts, shape: stroke(pts, narrow ? 13 : 24, index * 3 + 2), stops };
  }, [narrow, index]);
  const id = `kata-${index}`;

  return (
    <article className="kata-form" aria-label={project.name}>
      <div className="kata-top">
        <h3 className="kata-name">{project.name}</h3>
        <p className="kata-gist">{gist}</p>
        <div className="kata-links">
          <button type="button" onClick={onOpen}>Read the full write-up</button>
          <a href={project.url} target="_blank" rel="noopener">Code on GitHub</a>
        </div>
      </div>
      <div className="kata-flow" style={{ aspectRatio: `${w} / ${h}` }}>
        <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
          <mask id={id} maskUnits="userSpaceOnUse" x={-20} y={-20} width={w + 40} height={h + 40}>
            <path d={line(pts)} pathLength={1} className="kata-reveal" strokeWidth={narrow ? 40 : 80} />
          </mask>
          <path d={shape} className="kata-stroke" mask={`url(#${id})`} />
        </svg>
        <ol>
          {steps.map((s, i) => (
            <li
              key={s.name}
              className={stops[i].crest ? "kata-over" : "kata-under"}
              style={{ left: `${(stops[i].x / w) * 100}%`, top: `${(stops[i].y / h) * 100}%`, "--t": stops[i].t } as React.CSSProperties}
            >
              <i />
              <div>
                <strong>{s.name}</strong>
                <span>{s.note}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}

/** Four projects drawn one after another on a scroll that is pulled sideways as the page moves. */
export function Kata({ onOpen }: { onOpen: (p: Project) => void }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const narrow = useNarrow();
  const calm = useMotionMode() === "calm";

  useEffect(() => {
    const el = section.current!;
    const strip = track.current!;
    const panels = Array.from(strip.children) as HTMLElement[];
    if (calm) {
      strip.style.transform = "";
      panels.forEach((p) => p.style.setProperty("--draw", "1"));
      return;
    }
    const drawn = panels.map(() => 0);
    let slid = 0;
    let was = 0;
    const tick = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.top > vh || r.bottom < 0) return;
      const n = panels.length;
      const turn = clamp01(-r.top / (r.height - vh)) * n;
      let goal = 0;
      panels.forEach((panel, i) => {
        // The first stroke starts while the section is still arriving.
        const local = turn - i + (i === 0 ? clamp01((vh * 0.5 - r.top) / vh) * 0.16 : 0);
        if (i < n - 1) goal += ease(clamp01((local - 0.74) / 0.26));
        const draw = clamp01(local / (i === 0 ? 0.68 : 0.56) + (i === 0 ? 0 : 0.14));
        drawn[i] += (draw - drawn[i]) * 0.14;
        panel.style.setProperty("--draw", drawn[i].toFixed(4));
      });
      slid += (goal - slid) * 0.16;
      const lean = Math.max(-5, Math.min(5, (goal - slid) * -14));
      strip.style.transform = `translate3d(${(-slid * 100).toFixed(3)}vw, 0, 0) skewX(${lean.toFixed(2)}deg)`;
      const now = Math.round(slid);
      if (now !== was) setCurrent((was = now));
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [calm, narrow]);

  const goTo = (i: number) => {
    const el = section.current!;
    if (calm) {
      track.current!.children[i].scrollIntoView();
      return;
    }
    const room = el.offsetHeight - window.innerHeight;
    getLenis()?.scrollTo(el.getBoundingClientRect().top + window.scrollY + (room * (i + 0.6)) / forms.length, { duration: 1.6 });
  };

  return (
    <section id="kata" ref={section} className="kata" data-dragon="away" style={{ "--forms": forms.length } as React.CSSProperties}>
      <div className="kata-stage">
        <header className="kata-head">
          <h2 data-reveal>Four forms, step by step</h2>
          <div className="kata-index">
            {forms.map((p, i) => (
              <button key={p.name} type="button" aria-current={current === i && !calm} onClick={() => goTo(i)}>
                {p.name}
              </button>
            ))}
          </div>
        </header>
        <div ref={track} className="kata-track">
          {forms.map((p, i) => (
            <Form key={p.name} project={p} index={i} narrow={narrow} onOpen={() => onOpen(p)} />
          ))}
        </div>
      </div>
    </section>
  );
}
