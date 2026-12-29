import { PropsWithChildren, useRef } from "react";
import { animated, useSpring } from "@react-spring/web";
import { scrollTo } from "../motion/scroll";

interface Props {
  href?: string;
  variant?: "cinnabar" | "ghost";
  strength?: number;
  className?: string;
  onClick?: () => void;
}

/**
 * Physics-driven magnetic button — React Spring translates the label toward
 * the cursor on hover, snaps back on leave.
 */
export function MagneticButton({
  children,
  href,
  variant = "cinnabar",
  strength = 18,
  className,
  onClick,
}: PropsWithChildren<Props>) {
  const ref = useRef<HTMLSpanElement>(null);
  const [{ x, y }, api] = useSpring(() => ({
    x: 0,
    y: 0,
    config: { mass: 1, tension: 180, friction: 18 },
  }));

  function onMove(e: React.MouseEvent<HTMLElement>) {
    const el = ref.current?.parentElement;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const mx = e.clientX - (r.left + r.width / 2);
    const my = e.clientY - (r.top + r.height / 2);
    api.start({ x: (mx / r.width) * strength, y: (my / r.height) * strength });
  }
  function onLeave() {
    api.start({ x: 0, y: 0 });
  }

  const cls = ["magnetic-btn", `mb-${variant}`, className].filter(Boolean).join(" ");

  const inner = (
    <animated.span ref={ref} style={{ x, y }} className="magnetic-inner">
      {children}
    </animated.span>
  );

  if (href) {
    return (
      <a
        className={cls}
        href={href}
        onClick={(e) => {
          if (!href.startsWith("#")) return;
          e.preventDefault();
          scrollTo(href);
        }}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noopener" : undefined}
      >
        {inner}
      </a>
    );
  }
  return (
    <button
      className={cls}
      type="button"
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={onClick}
    >
      {inner}
    </button>
  );
}
