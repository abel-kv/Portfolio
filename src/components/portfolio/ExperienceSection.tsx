import { useEffect, useRef, useState } from "react";
import { Award, Briefcase, ExternalLink, GraduationCap, MapPin } from "lucide-react";
import { CERTIFICATIONS, EDUCATION, INTERNSHIPS } from "@/data/portfolio";

const STAGES = [
  { id: "internships", num: "01", label: "Industry Internships" },
  { id: "education", num: "02", label: "Academic Education" },
  { id: "certifications", num: "03", label: "Certifications & Training" },
] as const;

export function ExperienceSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const [translateY, setTranslateY] = useState(0);
  const [progress, setProgress] = useState(0);
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const section = sectionRef.current;
      const viewport = viewportRef.current;
      const content = contentRef.current;
      if (!section || !viewport || !content) return;

      // Only apply sticky-stage scroll translation on desktop (lg+)
      if (window.innerWidth < 1024) {
        setTranslateY(0);
        setProgress(0);
        return;
      }

      const rect = section.getBoundingClientRect();
      const totalTrack = section.offsetHeight - window.innerHeight;
      if (totalTrack <= 0) return;

      const scrolled = Math.min(totalTrack, Math.max(0, -rect.top));
      const p = scrolled / totalTrack;
      const maxTranslate = Math.max(0, content.scrollHeight - viewport.clientHeight);

      setProgress(p);
      setTranslateY(-(p * maxTranslate));

      if (p < 0.42) setActiveStage(0);
      else if (p < 0.74) setActiveStage(1);
      else setActiveStage(2);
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

  const jumpToStage = (stageIndex: number) => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.innerWidth < 1024) {
      const targetIds = ["exp-internships", "exp-education", "exp-certifications"];
      document.getElementById(targetIds[stageIndex])?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const totalTrack = section.offsetHeight - window.innerHeight;
    const sectionTop = window.scrollY + section.getBoundingClientRect().top;
    const fractions = [0.02, 0.5, 0.92];
    window.scrollTo({
      top: sectionTop + totalTrack * fractions[stageIndex],
      behavior: "smooth",
    });
  };

  return (
    <section
      ref={sectionRef}
      id="experience"
      className="relative border-t border-border/60 lg:h-[300vh]"
    >
      {/* Sticky Centered Stage on Desktop */}
      <div className="lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center py-16 lg:py-20 overflow-hidden">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 flex flex-col lg:h-[82vh]">
          {/* Fixed Centered Section Heading */}
          <div className="text-center max-w-2xl mx-auto shrink-0 space-y-3 pb-6 border-b border-border/70">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-primary font-semibold">
              Track Record
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Experience, Education &amp; Certifications
            </h2>

            {/* Stage Indicator Pills + Progress Bar */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {STAGES.map((stage, idx) => {
                const isActive = activeStage === idx;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => jumpToStage(idx)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-[11px] transition-all cursor-pointer ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30"
                        : "border border-border bg-card/80 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span>{stage.num}</span>
                    <span>{stage.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:block mx-auto max-w-xs h-1 rounded-full bg-secondary overflow-hidden mt-2">
              <div
                className="h-full bg-primary transition-[width] duration-75"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          </div>

          {/* Scrollable Subheading + Subcontent Viewport */}
          <div
            ref={viewportRef}
            className="relative flex-1 overflow-visible lg:overflow-hidden mt-6"
          >
            {/* Subtle top/bottom fade masks on desktop */}
            <div
              aria-hidden
              className="hidden lg:block pointer-events-none absolute top-0 inset-x-0 h-6 z-10 bg-gradient-to-b from-background/90 to-transparent"
            />
            <div
              aria-hidden
              className="hidden lg:block pointer-events-none absolute bottom-0 inset-x-0 h-10 z-10 bg-gradient-to-t from-background/95 to-transparent"
            />

            <div
              ref={contentRef}
              className="space-y-12 pb-8 will-change-transform"
              style={{
                transform: `translate3d(0, ${translateY}px, 0)`,
              }}
            >
              {/* 01: Internships */}
              <div id="exp-internships" className="space-y-4 pt-2">
                <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/70">
                  <Briefcase className="h-4 w-4 text-primary" />
                  <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
                    Industry Internships
                  </h3>
                  <span className="ml-auto font-mono text-xs text-primary">01</span>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  {INTERNSHIPS.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-border bg-card/85 p-5 flex flex-col justify-between gap-4 hover:border-primary/50 transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-primary/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-primary font-semibold">
                            {item.focus}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {item.duration}
                          </span>
                        </div>

                        <h4 className="font-display text-base font-bold text-foreground">
                          {item.role}
                        </h4>

                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground/90">
                            {item.company}
                          </span>
                          <span>·</span>
                          <MapPin className="h-3 w-3 text-primary shrink-0" />
                          <span className="truncate">{item.location.split(",")[0]}</span>
                        </div>

                        <ul className="space-y-1.5 text-xs text-muted-foreground pt-1">
                          {item.highlights.slice(0, 2).map((bullet) => (
                            <li key={bullet} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1 w-1 rounded-full bg-primary shrink-0" />
                              <span className="leading-relaxed">{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
                        <div className="flex flex-wrap gap-1">
                          {item.tools.map((tool) => (
                            <span
                              key={tool}
                              className="rounded border border-border/80 bg-background/70 px-2 py-0.5 font-mono text-[10px] text-foreground/85"
                            >
                              {tool}
                            </span>
                          ))}
                        </div>
                        {item.certificateUrl && (
                          <a
                            href={item.certificateUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-primary hover:underline shrink-0"
                          >
                            <span>Certificate</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 02: Education */}
              <div id="exp-education" className="space-y-4">
                <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/70">
                  <GraduationCap className="h-4 w-4 text-primary" />
                  <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
                    Academic Education
                  </h3>
                  <span className="ml-auto font-mono text-xs text-primary">02</span>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  {EDUCATION.map((edu) => (
                    <div
                      key={edu.id}
                      className="rounded-2xl border border-border bg-card/85 p-5 flex flex-col justify-between gap-3 hover:border-primary/50 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-primary/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-primary font-semibold">
                            {edu.period}
                          </span>
                          <span className="font-mono text-xs font-bold text-primary">
                            {edu.score}
                          </span>
                        </div>
                        <h4 className="font-display text-base font-bold text-foreground">
                          {edu.degree}
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {edu.details}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-border/60 text-xs font-medium text-foreground/90">
                        {edu.institution}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 03: Certifications */}
              <div id="exp-certifications" className="space-y-4">
                <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/70">
                  <Award className="h-4 w-4 text-primary" />
                  <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
                    Certifications &amp; Training
                  </h3>
                  <span className="ml-auto font-mono text-xs text-primary">03</span>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  {CERTIFICATIONS.map((group) => (
                    <div
                      key={group.issuer}
                      className="rounded-2xl border border-border bg-card/85 p-5 hover:border-primary/50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display text-base font-bold text-foreground">
                          {group.issuer}
                        </h4>
                        <span className="rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
                          {group.badge}
                        </span>
                      </div>

                      <ul className="mt-3 space-y-2">
                        {group.items.map((cert) => (
                          <li
                            key={cert.title}
                            className="flex items-start justify-between gap-2 text-xs border-b border-border/50 pb-1.5 last:border-b-0 last:pb-0"
                          >
                            {cert.certificateUrl ? (
                              <a
                                href={cert.certificateUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-foreground/90 hover:text-primary transition-colors"
                              >
                                <span>{cert.title}</span>
                                <ExternalLink className="h-3 w-3 shrink-0 text-primary/80" />
                              </a>
                            ) : (
                              <span className="text-foreground/90">{cert.title}</span>
                            )}
                            <span className="font-mono text-[10px] text-primary shrink-0">
                              {cert.domain}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
