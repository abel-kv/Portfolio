import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { portfolio } from "../data/portfolio";
import { MagneticButton } from "./MagneticButton";
import { MotionSwitch } from "./MotionSwitch";
import { SealMark } from "./SealMark";
import { motionMode } from "../motion/preference";

gsap.registerPlugin(ScrollTrigger);

export function Hero() {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (motionMode() === "calm") return;
    const spans = titleRef.current?.querySelectorAll(".row-inner");
    if (!spans) return;
    gsap.fromTo(
      spans,
      { yPercent: 112, filter: "blur(10px)" },
      {
        yPercent: 0,
        filter: "blur(0px)",
        duration: 1.3,
        ease: "expo.out",
        stagger: 0.09,
        delay: 0.35,
      },
    );
  }, []);

  return (
    <section id="hero" className="section hero" data-dragon="hero">
      <div className="hero-corner tl">
        <SealMark size={20} glyph="印" />
        <div className="mono">
          <div>N 9.59° · E 76.52°</div>
          <div>Kottayam · Kerala</div>
        </div>
      </div>

      <div className="hero-corner tr mono">
        <div>北劍 — Northern Blade</div>
        <div>Portfolio vi · 墨 · 印</div>
      </div>

      <MotionSwitch />

      <div className="hero-vertical mono">
        墨 · 水 · 劍 · 心
      </div>

      <h1 ref={titleRef} className="hero-title">
        <span className="row">
          <span className="row-inner">Abel</span>
        </span>
        <span className="row">
          <span className="row-inner serif">cuts quiet</span>
        </span>
        <span className="row">
          <span className="row-inner">systems</span>
        </span>
        <span className="row">
          <span className="row-inner serif">out of the</span>
        </span>
        <span className="row">
          <span className="row-inner">ink.</span>
        </span>
      </h1>

      <div className="hero-foot">
        <p className="hero-tagline">
          {portfolio.identity.tagline}{" "}
          <em className="serif">Sumi-trained, Kerala-sharpened.</em>
        </p>
        <div className="hero-ctas">
          <MagneticButton href="#selected-work" variant="cinnabar">
            Unsheath — see the work
          </MagneticButton>
          <MagneticButton href={portfolio.links[3].url} variant="ghost">
            Résumé scroll · PDF
          </MagneticButton>
        </div>
      </div>

      <div className="scroll-cue mono">
        <span>scroll</span>
        <span className="scroll-line" />
      </div>
    </section>
  );
}
