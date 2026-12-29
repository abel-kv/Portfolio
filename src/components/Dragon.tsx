import { useEffect, useRef } from "react";

interface Props {
  className?: string;
  side?: "left" | "right";
}

/**
 * Sumi ink dragon — one continuous serpentine body stroked at huge width,
 * then roughed by a mild SVG filter chain so the painted mass stays
 * connected but its frontier reads as ragged brush.
 *
 * Why strokes, not fills: large filled paths split into isolated blobs
 * under aggressive threshold/displace filters. A thick stroke with round
 * caps/joins stays continuous and bends like a real brush ribbon.
 *
 * Reveal: a mask rectangle wipes left→right on IntersectionObserver.
 */
export function Dragon({ className, side = "right" }: Props) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mask = el.querySelector<SVGRectElement>(".dragon-reveal");
    if (!mask) return;
    mask.setAttribute("width", "0");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          mask.style.transition = "width 2.6s cubic-bezier(.74,.04,.2,1)";
          mask.setAttribute("width", "800");
          io.disconnect();
        });
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <svg
      ref={ref}
      className={`dragon-art dragon-${side} ${className ?? ""}`}
      viewBox="0 0 800 1000"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        {/* Mild ink-wash filter — light blur + small displacement.
            Keeps mass continuous; only ruffles the edges. */}
        <filter id="ink-brush" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="11" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="14" />
          <feGaussianBlur stdDeviation="0.6" />
        </filter>
        {/* Rougher splatter filter — short feathers/whiskers/dots */}
        <filter id="ink-splash" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.12" numOctaves="2" seed="5" result="noise2" />
          <feDisplacementMap in="SourceGraphic" in2="noise2" scale="7" />
        </filter>
        {/* Halo — wide soft diffusion for the ink-bleed ring */}
        <filter id="ink-halo" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        {/* Reveal mask */}
        <mask id="dragon-reveal-mask">
          <rect className="dragon-reveal" x="0" y="0" width="800" height="1000" fill="white" />
        </mask>
      </defs>

      <g mask="url(#dragon-reveal-mask)">
        {/*
          1. Ink halo — a widely blurred copy of the body silhouette, very
             faint, so the dragon sits inside a soft ring of diffused ink.
        */}
        <g filter="url(#ink-halo)" opacity="0.14">
          <path
            d="M 180 260
               C 130 280, 110 330, 160 360
               C 220 380, 300 350, 360 300
               C 440 240, 550 200, 630 240
               C 720 290, 740 400, 670 460
               C 610 510, 500 510, 440 470
               C 380 430, 330 430, 290 470
               C 240 520, 230 600, 300 650
               C 380 710, 500 710, 580 680
               C 660 650, 700 600, 720 560"
            stroke="#0a0a0c"
            strokeWidth="130"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>

        {/*
          2. Main body — the serpentine coil stroked thick. Round caps/joins
             preserve continuity under the displacement filter.
        */}
        <g filter="url(#ink-brush)">
          <path
            d="M 190 275
               C 150 295, 140 340, 180 358
               C 240 374, 320 350, 390 310
               C 470 265, 560 240, 630 270
               C 700 300, 720 390, 660 440
               C 600 485, 500 482, 440 450
               C 380 420, 325 420, 285 460
               C 235 510, 230 600, 300 648
               C 380 700, 490 702, 570 672
               C 650 640, 690 594, 702 550"
            stroke="#0a0a0c"
            strokeWidth="78"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity="0.98"
          />
          {/* second pass — slightly narrower, offset, for painterly overlap */}
          <path
            d="M 200 285
               C 170 300, 160 335, 200 350
               C 260 362, 330 340, 400 304
               C 475 262, 560 240, 625 270
               C 685 300, 700 380, 650 425
               C 595 468, 500 462, 445 435
               C 380 410, 328 410, 290 450
               C 245 500, 240 585, 305 632
               C 380 682, 480 684, 560 656
               C 640 626, 680 588, 696 548"
            stroke="#1a1a1d"
            strokeWidth="58"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity="0.6"
          />
          {/* Head wedge — thick stub at the front of the body */}
          <path
            d="M 130 290
               C 110 300, 105 320, 125 330
               C 150 338, 180 328, 200 310"
            stroke="#0a0a0c"
            strokeWidth="64"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Tail — thinning as it flicks to the lower right */}
          <path
            d="M 702 550
               C 740 570, 750 620, 720 660
               C 690 690, 680 720, 710 740
               C 740 755, 760 780, 755 810"
            stroke="#0a0a0c"
            strokeWidth="24"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity="0.85"
          />
        </g>

        {/*
          3. Belly reveal — a lighter crescent inside the lower coil, the
             characteristic yin-yang void where washi paper peeks through.
        */}
        <g filter="url(#ink-brush)" opacity="0.82">
          <path
            d="M 330 540
               C 390 530, 440 550, 440 580
               C 440 620, 390 640, 350 625
               C 320 615, 310 580, 330 540 Z"
            fill="#efe9dc"
            opacity="0.85"
          />
          {/* yin-yang "eye" — small dark dot inside the reveal */}
          <circle cx="388" cy="580" r="7" fill="#0a0a0c" opacity="0.75" />
        </g>

        {/*
          4. Upper interior wash — a lighter smear over the back ridge,
             implying the light catching the top of the body.
        */}
        <g filter="url(#ink-brush)" opacity="0.55">
          <path
            d="M 380 270
               C 460 250, 540 250, 600 280"
            stroke="#5a5a60"
            strokeWidth="18"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 420 400
               C 480 395, 540 400, 580 420"
            stroke="#5a5a60"
            strokeWidth="14"
            strokeLinecap="round"
            fill="none"
          />
        </g>

        {/*
          5. Face detail — eye, nostril, mouth. Small ragged marks under
             the splash filter.
        */}
        <g filter="url(#ink-splash)">
          <ellipse cx="160" cy="300" rx="4" ry="2.4" fill="#efe9dc" opacity="0.9" />
          <circle cx="130" cy="320" r="2" fill="#0a0a0c" />
          <path d="M 110 335 Q 140 348, 175 338" stroke="#0a0a0c" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>

        {/*
          6. Mane + horns — brushed back from the head
        */}
        <g filter="url(#ink-splash)" stroke="#0a0a0c" fill="none" strokeLinecap="round">
          <path strokeWidth="6" d="M 170 250 C 150 190, 170 120, 220 70" opacity="0.92" />
          <path strokeWidth="5" d="M 210 240 C 220 170, 270 100, 330 60" opacity="0.88" />
          <path strokeWidth="4" d="M 250 240 C 290 170, 360 110, 420 85" opacity="0.8" />
          <path strokeWidth="3" d="M 290 240 C 350 180, 430 140, 490 125" opacity="0.72" />
          <path strokeWidth="2.5" d="M 330 245 C 400 200, 480 180, 540 180" opacity="0.6" />
        </g>

        {/*
          7. Whiskers — long trailing curves from the jaw
        */}
        <g filter="url(#ink-splash)" stroke="#0a0a0c" fill="none" strokeLinecap="round">
          <path strokeWidth="3" d="M 110 345 C 70 370, 30 400, 10 430" opacity="0.9" />
          <path strokeWidth="2.5" d="M 130 360 C 90 410, 50 460, 20 520" opacity="0.8" />
          <path strokeWidth="2" d="M 150 365 C 130 420, 100 490, 70 560" opacity="0.7" />
        </g>

        {/*
          8. Scale accents — curved ticks along the back ridge
        */}
        <g filter="url(#ink-splash)" stroke="#0a0a0c" fill="none" strokeLinecap="round" opacity="0.6">
          <path strokeWidth="2.2" d="M 320 300 q 18 -8 36 0" />
          <path strokeWidth="2.2" d="M 400 280 q 18 -8 36 0" />
          <path strokeWidth="2.2" d="M 480 270 q 18 -8 36 0" />
          <path strokeWidth="2.2" d="M 560 290 q 16 -7 32 0" />
          <path strokeWidth="2.2" d="M 420 450 q 18 -8 36 0" />
          <path strokeWidth="2.2" d="M 350 480 q 18 -8 36 0" />
          <path strokeWidth="2.2" d="M 460 620 q 18 -8 36 0" />
          <path strokeWidth="2.2" d="M 540 650 q 16 -7 32 0" />
        </g>

        {/*
          9. Splatter — scattered ink dots to sell the handmade feel
        */}
        <g filter="url(#ink-splash)" fill="#0a0a0c">
          <circle cx="720" cy="170" r="5" opacity="0.75" />
          <circle cx="740" cy="220" r="2.5" opacity="0.6" />
          <circle cx="760" cy="300" r="3" opacity="0.6" />
          <circle cx="730" cy="380" r="2" opacity="0.5" />
          <circle cx="80" cy="440" r="4" opacity="0.7" />
          <circle cx="50" cy="490" r="2" opacity="0.55" />
          <circle cx="100" cy="580" r="3" opacity="0.6" />
          <circle cx="180" cy="760" r="4" opacity="0.65" />
          <circle cx="240" cy="820" r="2.5" opacity="0.55" />
          <circle cx="620" cy="760" r="3" opacity="0.6" />
          <circle cx="680" cy="800" r="2" opacity="0.5" />
          <circle cx="760" cy="850" r="3" opacity="0.6" />
          <circle cx="780" cy="900" r="2" opacity="0.5" />
          {/* tail-ward drip */}
          <circle cx="770" cy="820" r="1.8" opacity="0.55" />
          <circle cx="750" cy="870" r="1.4" opacity="0.45" />
          {/* micro-dots */}
          <circle cx="630" cy="150" r="1.2" opacity="0.5" />
          <circle cx="690" cy="430" r="1.5" opacity="0.5" />
          <circle cx="130" cy="400" r="1.2" opacity="0.4" />
          <circle cx="70" cy="650" r="1.5" opacity="0.5" />
          <circle cx="280" cy="800" r="1.2" opacity="0.5" />
        </g>

        {/*
          10. Tail wisps — ink continuing past the main stroke
        */}
        <g filter="url(#ink-splash)" stroke="#0a0a0c" fill="none" strokeLinecap="round">
          <path strokeWidth="2.5" d="M 760 820 C 780 850, 780 890, 770 920" opacity="0.7" />
          <path strokeWidth="1.8" d="M 730 790 C 720 830, 730 870, 740 900" opacity="0.55" />
        </g>
      </g>
    </svg>
  );
}
