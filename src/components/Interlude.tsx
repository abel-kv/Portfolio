import { portfolio } from "../data/portfolio";
import { MagneticButton } from "./MagneticButton";

/** One line of type at the foot of an empty page, so the dragon has the whole sky to cross. */
export function Interlude() {
  const [home, , open] = portfolio.about.extra.split(" · ");
  return (
    <section id="open" className="interlude" data-dragon="charge">
      <div className="interlude-stage">
        <h2 className="interlude-line" data-reveal>
          {open}
        </h2>
        <div className="interlude-foot" data-reveal>
          <p>Based in {home}. Finishing an Integrated MCA in 2027.</p>
          <MagneticButton href={portfolio.links[0].url} variant="cinnabar">
            Email Abel
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
