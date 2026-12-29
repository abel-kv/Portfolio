import { portfolio } from "../data/portfolio";

const { name } = portfolio.identity;
const split = name.lastIndexOf(" ");

/**
 * Who this is. The portrait is painted by the WebGL layer (PortraitReveal), which follows this section's
 * `.master-frame`: it soaks through the paper on the way down and runs in from the top on the way back up.
 */
export function Master() {
  return (
    <section id="master" className="master" data-dragon="away">
      <div className="master-stage">
        <div className="master-words">
          <h2 className="sec-title" data-reveal>
            {name.slice(0, split)} <em className="serif">{name.slice(split + 1)}</em>
          </h2>
          <p className="master-bio" data-reveal>
            {portfolio.about.bio}
          </p>
        </div>
        <div className="master-frame" role="img" aria-label={`Ink portrait of ${name}`} />
      </div>
    </section>
  );
}
