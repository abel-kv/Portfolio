import { SEALS } from "../data/craft";

const wobble = (n: number) => {
  const s = Math.sin(n * 57.3) * 4375.85;
  return s - Math.floor(s) - 0.5;
};

/** Twelve certificates as stamps. Each one links to the certificate it stands for. */
export function Seals() {
  return (
    <section id="seals" className="section section-seals" data-dragon="away">
      <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
        <filter id="stamp-ink" x="-6%" y="-6%" width="112%" height="112%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="8" result="wear" />
          <feDisplacementMap in="SourceGraphic" in2="wear" scale="5" result="rough" />
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="2" result="grain" />
          <feColorMatrix in="grain" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 4.6" result="holes" />
          <feComposite in="rough" in2="holes" operator="in" />
        </filter>
      </svg>
      <header className="sec-head" data-reveal>
        <h2 className="sec-title">
          Twelve seals, <em className="serif">all on paper.</em>
        </h2>
        <p className="sec-sub">Each stamp opens the certificate.</p>
      </header>
      <ul className="seal-grid">
        {SEALS.map((s, i) => (
          <li key={s.name} data-reveal style={{ "--i": i % 4, "--tilt": `${(wobble(i) * 9).toFixed(1)}deg` } as React.CSSProperties} className="seal-cell">
            <a href={s.url} target="_blank" rel="noopener">
              <svg className="seal-stamp" viewBox="0 0 120 120" aria-hidden="true">
                <g filter="url(#stamp-ink)">
                  <path fillRule="evenodd" d="M6 6H114V114H6ZM13 13V107H107V13Z" />
                  <path d="M18 18H102V102H18Z" />
                </g>
                <text x="60" y="78">{s.mark}</text>
              </svg>
              <span className="seal-name">{s.name}</span>
              <span className="seal-by">
                {s.by}, {s.when}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
