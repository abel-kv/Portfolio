import { useState } from "react";
import { Download, ExternalLink, GraduationCap, Mail, MapPin, Sparkles, User, X } from "lucide-react";
import { PROFILE } from "@/data/portfolio";
import { ScrollReveal } from "@/components/portfolio/ScrollEffects";

export function AboutSection() {
  const [resumeOpen, setResumeOpen] = useState(false);

  return (
    <section id="about" className="py-20 sm:py-28 border-t border-border/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <ScrollReveal>
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Narrative + 4 Stat Cards + Resume CTA */}
            <div className="lg:col-span-6 space-y-6">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-primary font-semibold">
                  About Me
                </span>
                <span className="h-px w-8 bg-primary/70" />
              </div>

              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight">
                Final-Year Integrated MCA Engineer Shipping AI &amp; Full-Stack Systems
              </h2>

              <div className="space-y-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
                <p>
                  I&apos;m a final-year Integrated MCA student at Saintgits College of
                  Engineering (Autonomous), Kottayam (CGPA: 8.21), with a strong
                  foundation in software engineering, databases, and applied AI.
                </p>
                <p>
                  Across three industry internships at Shristi Innovative and NextGen
                  Pro, I&apos;ve built supervised ML pipelines, NLP chatbots, object
                  detection models, and Power BI / Tableau dashboards—alongside
                  full-stack platforms like <strong className="text-foreground">Atheon</strong>,{" "}
                  <strong className="text-foreground">TrustMed</strong>, and{" "}
                  <strong className="text-foreground">Trace-Fund</strong>.
                </p>
              </div>

              {/* 4 Stat Boxes */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {[
                  { value: "8.21", label: "IMCA CGPA" },
                  { value: "3", label: "Internships" },
                  { value: "12+", label: "Certifications" },
                  { value: "4+", label: "Core Builds" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-border bg-card/85 p-4 hover:border-primary/50 transition-colors"
                  >
                    <div className="font-display text-2xl sm:text-3xl font-bold text-primary">
                      {stat.value}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-1">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={PROFILE.resumePdf}
                  download="Abel_K_Varughese_Resume.pdf"
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-foreground hover:border-primary/70 hover:text-primary transition-colors"
                >
                  <span>Download Resume</span>
                  <Download className="h-3.5 w-3.5 text-primary" />
                </a>

                <button
                  type="button"
                  onClick={() => setResumeOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/30 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                >
                  <span>Preview CV</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Right Personal Info Card + Signature */}
            <div className="lg:col-span-6 space-y-6">
              <div className="relative rounded-2xl border border-border bg-card/90 p-6 sm:p-8 overflow-hidden">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-primary/15 blur-3xl"
                />

                <div className="relative grid sm:grid-cols-2 gap-5">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                      <User className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        Name
                      </div>
                      <div className="text-sm font-semibold text-foreground mt-0.5">
                        {PROFILE.name}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                      <Mail className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        Email
                      </div>
                      <a
                        href={`mailto:${PROFILE.email}`}
                        className="text-sm font-semibold text-foreground hover:text-primary truncate block mt-0.5"
                      >
                        {PROFILE.email}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        Location
                      </div>
                      <div className="text-sm font-semibold text-foreground mt-0.5">
                        {PROFILE.location}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                      <GraduationCap className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        Degree
                      </div>
                      <div className="text-sm font-semibold text-foreground mt-0.5">
                        Integrated MCA (2022–2027)
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative mt-6 pt-5 border-t border-border/70 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-primary font-mono">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Available for immediate joining</span>
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    KTU · Autonomous
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between px-2">
                <p className="font-serif italic text-3xl text-primary/90">
                  {PROFILE.name}
                </p>
                <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                  Saintgits · Kerala
                </span>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>

      {/* Resume Preview Modal */}
      {resumeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setResumeOpen(false)}
        >
          <div
            className="w-full max-w-4xl h-[85vh] rounded-2xl border border-border bg-card overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <span className="font-mono text-xs text-foreground">
                Abel_K_Varughese_Resume.pdf
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={PROFILE.resumePdf}
                  download="Abel_K_Varughese_Resume.pdf"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setResumeOpen(false)}
                  aria-label="Close resume preview"
                  className="rounded-lg border border-border p-1.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <iframe
              src={PROFILE.resumePdf}
              title="Abel K Varughese Resume Preview"
              className="w-full flex-1 bg-white"
            />
          </div>
        </div>
      )}
    </section>
  );
}
