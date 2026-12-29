import { useEffect, useRef } from "react";
import anime from "animejs";
import { portfolio } from "../data/portfolio";

export function EngineeringNotes() {
  const countsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!countsRef.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const nums = countsRef.current!.querySelectorAll<HTMLElement>(".metric-num");
          nums.forEach((el) => {
            const target = Number(el.dataset.to ?? "0");
            const obj = { v: 0 };
            anime({
              targets: obj,
              v: target,
              duration: 1400,
              easing: "cubicBezier(.2,.8,.2,1)",
              update: () => {
                el.textContent = Number.isInteger(target) ? String(Math.round(obj.v)) : obj.v.toFixed(2);
              },
            });
          });
          io.disconnect();
        });
      },
      { threshold: 0.4 },
    );
    io.observe(countsRef.current);
    return () => io.disconnect();
  }, []);

  return (
    <section id="engineering-notes" className="section section-notes" data-dragon="wall">
      <header className="sec-head" data-reveal>
        <h2 className="sec-title">
          Three dojos, <em className="serif">one blade.</em>
          <br />
          Data that <em className="serif">decides.</em>
        </h2>
      </header>

      <div className="notes-grid" ref={countsRef} data-reveal>
        <div className="metric-tile">
          <div className="metric-num serif" data-to="4">
            0
          </div>
          <div className="mono silver">platforms shipped</div>
        </div>
        <div className="metric-tile">
          <div className="metric-num serif" data-to="3">
            0
          </div>
          <div className="mono silver">industry internships</div>
        </div>
        <div className="metric-tile">
          <div className="metric-num serif" data-to="8.21">
            0
          </div>
          <div className="mono silver">CGPA · integrated MCA</div>
        </div>
        <div className="metric-tile">
          <div className="metric-num serif" data-to="12">
            0
          </div>
          <div className="mono silver">certifications stacked</div>
        </div>
      </div>

      <ol className="notes-timeline">
        {portfolio.work.map((w) => (
          <li key={w.when + w.title} className="note-row" data-reveal>
            <div className="note-when mono cinnabar">{w.when}</div>
            <div className="note-body">
              <h3 className="note-title">{w.title}</h3>
              <p className="note-org mono silver">
                {w.org}
                {w.where ? ` · ${w.where}` : ""}
              </p>
              <p className="note-desc">{w.desc}</p>
              {w.url && (
                <a className="note-cert" href={w.url} target="_blank" rel="noopener">
                  See the certificate
                </a>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
