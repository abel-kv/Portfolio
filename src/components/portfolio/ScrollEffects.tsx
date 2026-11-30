import { useEffect, useRef, useState, type ReactNode } from "react";

export function ScrollBackground() {
  const [scrollState, setScrollState] = useState({ y: 0, progress: 0 });

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let rafId = 0;

    const update = () => {
      const y = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
      setScrollState({ y, progress });
      rafId = 0;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const { y, progress } = scrollState;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 bg-background overflow-hidden"
    >
      {/* Parallax Architectural Grid */}
      <div
        className="absolute -inset-24 bg-architectural-grid opacity-90 will-change-transform"
        style={{
          transform: `translate3d(0, ${-(y * 0.12) % 48}px, 0)`,
        }}
      />

      {/* Primary Crimson Orb drifting across viewport on scroll */}
      <div
        className="absolute -top-32 left-1/4 h-[520px] w-[520px] rounded-full bg-primary/18 blur-[140px] will-change-transform"
        style={{
          transform: `translate3d(${Math.sin(progress * Math.PI * 1.5) * 140}px, ${progress * 260}px, 0) scale(${1 + progress * 0.18})`,
        }}
      />

      {/* Secondary Deep Rose Orb counter-drifting */}
      <div
        className="absolute top-1/3 -right-24 h-[440px] w-[440px] rounded-full bg-red-900/20 blur-[140px] will-change-transform"
        style={{
          transform: `translate3d(${-Math.cos(progress * Math.PI) * 120}px, ${-progress * 180}px, 0)`,
        }}
      />

      {/* Subtle Rotating Geometric Orbit Ring */}
      <div
        className="absolute top-1/2 left-1/2 h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-foreground/[0.04] will-change-transform"
        style={{
          transform: `translate3d(-50%, -50%, 0) rotate(${progress * 90}deg) scale(${0.95 + progress * 0.25})`,
        }}
      />

      {/* Horizontal Scanline sweeping gently down the page */}
      <div
        className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent will-change-transform"
        style={{
          transform: `translate3d(0, ${10 + progress * 80}vh, 0)`,
        }}
      />
    </div>
  );
}

export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY;
      const scrollHeight = doc.scrollHeight - window.innerHeight;
      const pct = scrollHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100)) : 0;
      setProgress(pct);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      aria-hidden
      className="fixed top-0 left-0 right-0 z-50 h-[2.5px] bg-transparent pointer-events-none"
    >
      <div
        className="h-full bg-gradient-to-r from-red-700 via-primary to-rose-400 transition-[width] duration-75 ease-out shadow-[0_0_12px_var(--color-primary)]"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: "up" | "scale" | "left" | "right";
}

export function ScrollReveal({
  children,
  className = "",
  delay = 0,
  variant = "up",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hiddenTransform = {
    up: "translate-y-7 opacity-0",
    scale: "scale-[0.96] opacity-0",
    left: "-translate-x-7 opacity-0",
    right: "translate-x-7 opacity-0",
  }[variant];

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
        visible ? "translate-x-0 translate-y-0 scale-100 opacity-100" : hiddenTransform
      } ${className}`}
    >
      {children}
    </div>
  );
}
