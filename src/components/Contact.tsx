import { portfolio } from "../data/portfolio";
import { InkEdge } from "./InkEdge";
import { SealMark } from "./SealMark";
import { MagneticButton } from "./MagneticButton";
import { MotionSwitch } from "./MotionSwitch";
import { scrollTo } from "../motion/scroll";

const INDEX = [
  ["#hero", "Top"],
  ["#master", "About"],
  ["#selected-work", "Projects"],
  ["#kata", "How they work"],
  ["#arsenal", "Skills"],
  ["#engineering-notes", "Experience"],
  ["#seals", "Certificates"],
];

export function Contact() {
  return (
    <section id="contact" className="section section-contact" data-dragon="rest">
      <header className="sec-head" data-reveal>
        <h2 className="sec-title">
          Ink <em className="serif">settles.</em>
          <br />
          Let’s cut <em className="serif">something quiet together.</em>
        </h2>
      </header>

      <div className="contact-rows" data-reveal>
        {portfolio.links.map((l) => (
          <a key={l.label} className="contact-row" href={l.url} target="_blank" rel="noopener">
            <span className="mono silver">{l.label}</span>
            <span className="contact-value serif">
              {l.url.replace("mailto:", "").replace(/^https:\/\/(www\.)?/, "").replace(/^\/.*\//, "")}
            </span>
            <span className="serif">↗</span>
          </a>
        ))}
      </div>

      <div className="contact-cta">
        <MagneticButton href={portfolio.links[0].url} variant="cinnabar">
          Start a conversation →
        </MagneticButton>
      </div>

      <footer className="footer">
        <InkEdge />
        <div className="foot-left">
          <SealMark size={26} glyph="印" />
          <div className="mono silver">
            © 2026 {portfolio.identity.name} · {portfolio.identity.domain}
          </div>
        </div>
        <nav className="foot-index" aria-label="Sections">
          {INDEX.map(([to, label]) => (
            <a
              key={to}
              href={to}
              onClick={(e) => {
                e.preventDefault();
                scrollTo(to);
              }}
            >
              {label}
            </a>
          ))}
        </nav>
        <MotionSwitch />
        <p className="foot-credit">
          Dragon adapted from{" "}
          <a href="https://sketchfab.com/3d-models/chinese-dragon-a5ad5ec06f43461f95bb93e95fe7553b" target="_blank" rel="noreferrer">
            Chinese dragon
          </a>{" "}
          by{" "}
          <a href="https://sketchfab.com/MAXDESIGN" target="_blank" rel="noreferrer">MAXDESIGN-3D</a>, licensed{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="license noreferrer">CC BY 4.0</a>.
        </p>
      </footer>
    </section>
  );
}
