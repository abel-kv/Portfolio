import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ARSENAL, PROOF, type ProofId } from "../data/craft";
import { Pt, line, smooth, stroke } from "./brush";

const skills = ARSENAL.flatMap((g) => g.skills);
type Pick = { kind: "skill"; id: string } | { kind: "proof"; id: ProofId };

/** Skills on the left, where they were used on the right, and a brush stroke tying one to the other. */
export function Arsenal() {
  const board = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const spots = useRef(new Map<string, HTMLElement>());
  const [pick, setPick] = useState<Pick>({ kind: "skill", id: "React" });
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ties, setTies] = useState<{ d: string; mid: string }[]>([]);

  const proofs: ProofId[] = pick.kind === "proof" ? [pick.id] : (skills.find((s) => s.name === pick.id)?.proof ?? []);
  const names = pick.kind === "skill" ? [pick.id] : skills.filter((s) => s.proof.includes(pick.id)).map((s) => s.name);

  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    watch.observe(board.current!);
    return () => watch.disconnect();
  }, []);

  useLayoutEffect(() => {
    const box = board.current!.getBoundingClientRect();
    const next: typeof ties = [];
    const column = list.current!.getBoundingClientRect().right;
    // A stroke leaves from the end of the line the skill is written on, never from the word itself: that keeps every
    // stroke in the open space between the columns instead of across the other names.
    const rows = new Set(names.map((name) => Math.round(spots.current.get(name)!.getBoundingClientRect().top)));
    for (const row of rows) {
      let end = 0;
      let mid = 0;
      for (const s of skills) {
        const r = spots.current.get(s.name)!.getBoundingClientRect();
        if (Math.abs(r.top - row) < 4 && r.right > end) [end, mid] = [r.right, r.top + r.height * 0.56];
      }
      for (const proof of proofs) {
        const b = spots.current.get(proof)?.getBoundingClientRect();
        if (!b || b.left < column) continue;
        const from: Pt = [end - box.left + 16, mid - box.top];
        const turn: Pt = [Math.max(from[0] + 6, column - box.left + 10), from[1]];
        const to: Pt = [b.left - box.left - 12, b.top + b.height / 2 - box.top];
        const dx = to[0] - turn[0];
        const way: Pt[] = [from, turn, [turn[0] + dx * 0.36, turn[1] + (to[1] - turn[1]) * 0.24], [turn[0] + dx * 0.7, to[1] - (to[1] - turn[1]) * 0.12], to];
        const pts = smooth(way, 5);
        next.push({ d: stroke(pts, 7, next.length + row), mid: line(pts) });
      }
    }
    setTies(next);
    // names and proofs follow from pick
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick, size]);

  const spot = (key: string) => (el: HTMLElement | null) => {
    if (el) spots.current.set(key, el);
  };

  return (
    <section id="arsenal" className="section section-arsenal" data-dragon="away">
      <header className="sec-head" data-reveal>
        <h2 className="sec-title">
          What I use, <em className="serif">and where I used it.</em>
        </h2>
        <p className="sec-sub">Point at a skill to see the work behind it, or at a project to see what went into it.</p>
      </header>

      <div className="arsenal" ref={board}>
        <svg className="arsenal-ties" width={size.w} height={size.h} aria-hidden="true">
          {ties.map((t, i) => (
            <g key={pick.id + i}>
              <mask id={`tie-${i}`} maskUnits="userSpaceOnUse" x={0} y={-60} width={size.w || 1} height={size.h + 120}>
                <path d={t.mid} pathLength={1} className="tie-reveal" style={{ animationDelay: `${i * 70}ms` }} />
              </mask>
              <path d={t.d} mask={`url(#tie-${i})`} />
            </g>
          ))}
        </svg>
        <div className="arsenal-skills" ref={list}>
          {ARSENAL.map((g) => (
            <div key={g.group} className="arsenal-group" data-reveal>
              <h3>{g.group}</h3>
              <ul>
                {g.skills.map((s) => {
                  const on = names.includes(s.name);
                  const choose = () => setPick({ kind: "skill", id: s.name });
                  return (
                    <li key={s.name}>
                      <button type="button" ref={spot(s.name)} aria-pressed={on} onPointerEnter={choose} onFocus={choose} onClick={choose}>
                        {s.name}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="arsenal-proof">
          <p className="arsenal-read" aria-live="polite">
            {pick.kind === "skill" ? `${pick.id} was used in` : `${PROOF[pick.id]} used`}
          </p>
          <ul>
            {(Object.keys(PROOF) as ProofId[]).map((id) => {
              const choose = () => setPick({ kind: "proof", id });
              return (
                <li key={id}>
                  <button type="button" ref={spot(id)} aria-pressed={proofs.includes(id)} onPointerEnter={choose} onFocus={choose} onClick={choose}>
                    {PROOF[id]}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
