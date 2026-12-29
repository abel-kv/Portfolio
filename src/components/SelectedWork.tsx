import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { portfolio, type Project } from "../data/portfolio";

const SHOTS = import.meta.glob<string>("../../site/shots/*", { eager: true, query: "?url", import: "default" });

interface Props {
  onOpen: (p: Project) => void;
}

export function SelectedWork({ onOpen }: Props) {
  const [filter, setFilter] = useState<string>("all");
  const tags = ["all", "ai", "web", "blockchain", "crisis"];

  const matches = portfolio.projects.filter((p) => {
    if (filter === "all") return true;
    const tag = p.tag.toLowerCase();
    if (filter === "ai") return /ai|ml|nlp/.test(tag);
    if (filter === "web") return /react|full-?stack|ide/.test(tag);
    if (filter === "blockchain") return /block|chain|fintech/.test(tag);
    if (filter === "crisis") return /crisis|aid/.test(tag);
    return true;
  });

  return (
    <section id="selected-work" className="section section-work" data-dragon="peek">
      <header className="sec-head" data-reveal>
        <h2 className="sec-title">
          <em className="serif">Four blades,</em>
          <br />
          drawn in <em className="serif">quiet ink.</em>
        </h2>
        <p className="sec-sub">
          Open one for the full write-up, or keep going to see how each of them works.
        </p>
      </header>

      <div className="filter-bar mono" data-reveal>
        {tags.map((t) => (
          <button
            key={t}
            className={`filter-chip ${filter === t ? "on" : ""}`}
            aria-pressed={filter === t}
            onClick={() => setFilter(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="work-grid" data-dragon="away">
        <AnimatePresence mode="popLayout">
          {matches.map((p, i) => (
            <motion.article
              key={p.name}
              className="work-cell"
              layout
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
            >
              <div className="work-card" data-reveal style={{ "--i": i } as React.CSSProperties}>
              <div
                className="work-shot"
                style={{ backgroundImage: `url("${SHOTS[`../../site/${p.shots[0]}`]}")` }}
                aria-hidden="true"
              />
              <div className="work-meta">
                <div className="mono silver">{p.tag}</div>
                <h3 className="work-name">
                  <button type="button" onClick={() => onOpen(p)}>{p.name}</button>
                </h3>
                <p className="work-desc">{p.desc}</p>
                <div className="work-stack mono">
                  {p.stack.slice(0, 4).map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
              </div>
              <span className="work-arrow serif" aria-hidden="true">↗</span>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
