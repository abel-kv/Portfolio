import { ArrowRight, Github, LayoutGrid, Linkedin, Mail } from "lucide-react";
import { PROFILE } from "@/data/portfolio";

interface HeroSectionProps {
  onCopyEmail: () => void;
  emailCopied: boolean;
}

export function HeroSection({ onCopyEmail, emailCopied }: HeroSectionProps) {
  return (
    <section
      id="top"
      className="relative pt-28 pb-16 sm:pt-36 sm:pb-24 overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-center gap-3">
              <span className="h-px w-6 bg-primary" />
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-primary font-semibold">
                Hello, I&apos;m
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-5xl sm:text-6xl lg:text-[64px] font-bold tracking-tight leading-[1.04]">
                <span className="text-foreground">Abel K </span>
                <span className="text-primary">Varughese</span>
              </h1>
              <p className="font-display text-xl sm:text-2xl font-medium text-foreground/90">
                AI/ML Engineer &amp; Full-Stack Developer{" "}
                <span className="text-primary animate-pulse">|</span>
              </p>
            </div>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-lg">
              {PROFILE.summary}
            </p>

            {/* Primary Pill CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <a
                href="#contact"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-xs font-bold uppercase tracking-wider text-primary-foreground shadow-lg shadow-primary/30 hover:opacity-95 transition-all"
              >
                <span>Hire Me</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>

              <a
                href="#projects"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-foreground hover:border-primary/60 transition-all"
              >
                <span>View My Work</span>
                <LayoutGrid className="h-3.5 w-3.5 text-primary" />
              </a>
            </div>

            {/* Availability + Socials */}
            <div className="pt-2 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                <span>Available for Immediate Joining · Full-Stack &amp; AI/ML</span>
              </div>

              <div className="flex items-center gap-3">
                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/80 text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors"
                >
                  <Github className="h-4 w-4" />
                </a>
                <a
                  href={PROFILE.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/80 text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors"
                >
                  <Linkedin className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={onCopyEmail}
                  aria-label="Copy Email"
                  title={emailCopied ? "Email Copied!" : `Copy ${PROFILE.email}`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/80 text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors cursor-pointer"
                >
                  <Mail className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Glowing Crimson Halo + Portrait (no floating tags) */}
          <div className="lg:col-span-6 flex justify-center relative">
            <div className="relative w-72 h-72 sm:w-96 sm:h-96 flex items-center justify-center">
              <div
                aria-hidden
                className="absolute inset-2 rounded-full border-2 border-primary/70 shadow-[0_0_70px_rgba(225,29,39,0.45),inset_0_0_50px_rgba(225,29,39,0.2)]"
              />
              <div
                aria-hidden
                className="absolute -inset-4 rounded-full border border-primary/20"
              />

              <div className="relative w-60 h-60 sm:w-80 sm:h-80 rounded-full overflow-hidden border-2 border-primary/50 bg-card shadow-2xl group">
                <img
                  src={PROFILE.avatar}
                  alt={PROFILE.name}
                  className="h-full w-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
