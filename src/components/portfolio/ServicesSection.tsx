import { ArrowRight, BarChart3, Code2, Cpu, Database } from "lucide-react";
import { ScrollReveal } from "@/components/portfolio/ScrollEffects";

const TECH_DOMAINS = [
  {
    title: "Languages & Core",
    desc: "Strong programming foundation across object-oriented, systems, web, and relational query languages.",
    tags: ["Java", "Python", "JavaScript", "TypeScript", "C / C++", "SQL", "PHP"],
    icon: Code2,
    href: "#skills",
  },
  {
    title: "AI, ML & Data Science",
    desc: "Hands-on model development in supervised learning, deep learning, NLP, and computer vision.",
    tags: ["Machine Learning", "NLP", "Computer Vision", "Pandas", "NumPy", "RPA"],
    icon: Cpu,
    href: "#projects",
  },
  {
    title: "Web & Frameworks",
    desc: "Building modern, responsive full-stack interfaces and AI-native backend services.",
    tags: ["React", "FastAPI", ".NET / ASP.NET", "Android Studio", "Bootstrap", "HTML/CSS"],
    icon: BarChart3,
    href: "#projects",
  },
  {
    title: "BI, Databases & Ops",
    desc: "Data warehousing, executive BI dashboards, Linux fundamentals, and containerized workflows.",
    tags: ["Power BI", "Tableau", "PostgreSQL", "MySQL", "MongoDB", "Docker", "Linux"],
    icon: Database,
    href: "#skills",
  },
];

export function ServicesSection() {
  return (
    <section id="technologies" className="py-20 sm:py-24 border-t border-border/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <ScrollReveal>
          <div className="text-center max-w-xl mx-auto mb-12">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-primary font-semibold">
              Tech Stack
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground mt-2">
              Technologies Known
            </h2>
          </div>
        </ScrollReveal>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {TECH_DOMAINS.map((domain, idx) => {
            const Icon = domain.icon;
            return (
              <ScrollReveal key={domain.title} delay={idx * 80}>
                <div className="group relative h-full rounded-2xl border border-border bg-card/85 p-6 flex flex-col justify-between gap-6 overflow-hidden hover:border-primary/60 transition-all duration-300">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-primary/15 blur-2xl group-hover:bg-primary/25 transition-colors"
                  />

                  <div className="relative space-y-4">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>

                    <h3 className="font-display text-lg font-bold text-foreground">
                      {domain.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {domain.desc}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {domain.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-border/80 bg-background/70 px-2 py-0.5 font-mono text-[10px] text-foreground/85"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <a
                    href={domain.href}
                    className="relative inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-primary hover:underline"
                  >
                    <span>Explore Proficiency</span>
                    <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </a>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
