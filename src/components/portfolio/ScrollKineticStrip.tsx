import { useEffect, useState } from "react";
import { ArrowUpRight, Cpu, Database, Layers, ShieldCheck, Sparkles, Terminal } from "lucide-react";
import { PROJECTS, type ProjectItem } from "@/data/portfolio";

interface ScrollKineticStripProps {
  onSelectProject: (project: ProjectItem) => void;
}

const TOP_TRACK = [
  { label: "Atheon", tag: "AI Orchestration", projectId: "atheon", icon: Cpu },
  { label: "TrustMed", tag: "SHA-256 Health", projectId: "trustmed", icon: ShieldCheck },
  { label: "RANS", tag: "Crisis Dispatch", projectId: "rans", icon: Layers },
  { label: "TraceFund", tag: "Audit Ledger", projectId: "tracefund", icon: Database },
  { label: "NLP & Vision", tag: "Applied AI/ML", href: "#technologies", icon: Sparkles },
  { label: "Full-Stack", tag: "React · TS · Node", href: "#technologies", icon: Terminal },
];

const BOTTOM_TRACK = [
  { label: "Integrated MCA", tag: "8.21 CGPA · Saintgits", href: "#experience" },
  { label: "NextGen Pro", tag: "Data Analyst Intern · 2026", href: "#experience" },
  { label: "NextGen Pro", tag: "Data Science Intern · 2025", href: "#experience" },
  { label: "Shristi Innovative", tag: "AI/ML Intern · 2024", href: "#experience" },
  { label: "Infosys · IBM · Red Hat", tag: "12+ Verified Certs", href: "#experience" },
  { label: "Power BI & Tableau", tag: "Business Intelligence", href: "#skills" },
];

export function ScrollKineticStrip({ onSelectProject }: ScrollKineticStripProps) {
  const [scrollOffset, setScrollOffset] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let rafId = 0;
    const update = () => {
      setScrollOffset(window.scrollY * 0.18);
      rafId = 0;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleItemClick = (item: (typeof TOP_TRACK)[number]) => {
    if (item.projectId) {
      const found = PROJECTS.find((p) => p.id === item.projectId);
      if (found) {
        onSelectProject(found);
        return;
      }
    }
    if (item.href) {
      document.querySelector(item.href)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      aria-label="Interactive engineering highlights strip"
      className="relative py-8 border-y border-border/60 bg-card/30 backdrop-blur-sm overflow-hidden select-none"
    >
      {/* Edge Fade Masks */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28 z-10 bg-gradient-to-r from-background to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28 z-10 bg-gradient-to-l from-background to-transparent"
      />

      <div className="space-y-3">
        {/* Track 1: Moves Left on Scroll */}
        <div
          className="flex items-center gap-3 w-max will-change-transform"
          style={{
            transform: `translate3d(${-scrollOffset % 420}px, 0, 0)`,
          }}
        >
          {[...TOP_TRACK, ...TOP_TRACK, ...TOP_TRACK].map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={`${item.label}-${idx}`}
                type="button"
                onClick={() => handleItemClick(item)}
                className="group inline-flex items-center gap-3 border border-border bg-card/90 px-4 py-2 text-left hover:border-primary/80 hover:bg-primary/10 hover:scale-[1.03] transition-all duration-200 cursor-pointer"
              >
                <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="font-display text-sm sm:text-base tracking-wide text-foreground uppercase whitespace-nowrap">
                  {item.label}
                </span>
                <span className="font-mono text-[10px] uppercase text-muted-foreground group-hover:text-primary transition-colors whitespace-nowrap">
                  {item.tag}
                </span>
                <ArrowUpRight className="h-3 w-3 text-muted-foreground opacity-0 -ml-1 group-hover:opacity-100 group-hover:ml-0 transition-all" />
              </button>
            );
          })}
        </div>

        {/* Track 2: Moves Right on Scroll */}
        <div
          className="flex items-center gap-3 w-max will-change-transform -ml-56"
          style={{
            transform: `translate3d(${scrollOffset % 420}px, 0, 0)`,
          }}
        >
          {[...BOTTOM_TRACK, ...BOTTOM_TRACK, ...BOTTOM_TRACK].map((item, idx) => (
            <a
              key={`${item.label}-${idx}`}
              href={item.href}
              className="group inline-flex items-center gap-2.5 border border-border/80 bg-background/70 px-4 py-1.5 hover:border-primary/60 hover:bg-secondary/80 transition-all duration-200"
            >
              <span className="h-1.5 w-1.5 bg-primary/80 group-hover:scale-125 transition-transform" />
              <span className="font-mono text-[11px] uppercase text-foreground/90 whitespace-nowrap">
                {item.label}
              </span>
              <span className="font-mono text-[10px] text-muted-foreground whitespace-nowrap">
                · {item.tag}
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
