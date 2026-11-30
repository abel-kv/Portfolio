import { useState } from "react";
import { ArrowRight, ArrowUpRight, Cpu, GitBranch, Radio, ShieldCheck, Wallet, X } from "lucide-react";
import { PROJECTS, type ProjectItem } from "@/data/portfolio";
import { ScrollReveal } from "@/components/portfolio/ScrollEffects";

interface ProjectShowcaseProps {
  selectedProject: ProjectItem | null;
  onSelectProject: (project: ProjectItem | null) => void;
}

const CATEGORIES = ["All", "Systems", "AI & Security", "Full-Stack"] as const;

function ArchitectureDiagram({ type }: { type: ProjectItem["diagramType"] }) {
  if (type === "atheon") {
    return (
      <div className="relative h-44 w-full border-b border-border/80 bg-background/85 p-4 flex flex-col justify-between overflow-hidden">
        <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
          <span>ATHEON // AI-NATIVE CLOUD IDE</span>
          <span className="text-primary">● MULTI-SERVICE RUNNER</span>
        </div>
        <div className="grid grid-cols-3 items-center gap-2 my-auto">
          <div className="rounded-lg border border-border bg-card p-2.5 text-center">
            <div className="font-mono text-[11px] font-semibold text-foreground">Monaco IDE</div>
            <div className="text-[10px] text-muted-foreground">React + TS</div>
          </div>
          <div className="rounded-lg border border-primary/50 bg-primary/10 p-2.5 text-center">
            <Cpu className="h-3.5 w-3.5 text-primary mx-auto mb-0.5" />
            <div className="font-mono text-[11px] font-semibold text-foreground">FastAPI + AI</div>
            <div className="text-[10px] text-muted-foreground">Groq · Gemini</div>
          </div>
          <div className="rounded-lg border border-border bg-card p-2.5 text-center">
            <div className="font-mono text-[11px] font-semibold text-foreground">Git &amp; Runner</div>
            <div className="text-[10px] text-muted-foreground">Live Logs</div>
          </div>
        </div>
        <div className="font-mono text-[10px] text-muted-foreground truncate">
          gateway: Groq · Gemini · OpenAI · Ollama | SQLite + JWT
        </div>
      </div>
    );
  }

  if (type === "trustmed") {
    return (
      <div className="relative h-44 w-full border-b border-border/80 bg-background/85 p-4 flex flex-col justify-between overflow-hidden">
        <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
          <span>AUDIT_TRAIL // SHA-256</span>
          <span className="text-primary">● RBAC ENFORCED</span>
        </div>
        <div className="flex items-center justify-between gap-2 my-auto">
          {["Patient", "SHA-256 Block", "AI Triage"].map((node, idx) => (
            <div key={node} className="flex items-center gap-2 flex-1">
              <div className="w-full rounded-lg border border-border bg-card p-2.5 text-center">
                {idx === 1 && <ShieldCheck className="h-3.5 w-3.5 text-primary mx-auto mb-0.5" />}
                <div className="font-mono text-[10px] font-semibold text-foreground">{node}</div>
              </div>
              {idx < 2 && <span className="text-primary font-mono text-xs">→</span>}
            </div>
          ))}
        </div>
        <div className="font-mono text-[10px] text-muted-foreground truncate">
          hash: 9f86d081884c7d659a2feaa0c55ad015...
        </div>
      </div>
    );
  }

  if (type === "rans") {
    return (
      <div className="relative h-44 w-full border-b border-border/80 bg-background/85 p-4 flex flex-col justify-between overflow-hidden">
        <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
          <span>CRISIS_ROUTER // DISPATCH</span>
          <span className="text-primary">● REAL-TIME</span>
        </div>
        <div className="grid grid-cols-3 items-center gap-2 my-auto">
          <div className="rounded-lg border border-border bg-card p-2.5 text-center">
            <div className="font-mono text-[10px] font-semibold text-foreground">SOS Signal</div>
            <div className="text-[9px] text-muted-foreground">Triage Intake</div>
          </div>
          <div className="rounded-lg border border-primary/50 bg-primary/10 p-2.5 text-center">
            <Radio className="h-3.5 w-3.5 text-primary mx-auto mb-0.5" />
            <div className="font-mono text-[10px] font-semibold text-foreground">Auto-Route</div>
          </div>
          <div className="rounded-lg border border-border bg-card p-2.5 text-center">
            <div className="font-mono text-[10px] font-semibold text-foreground">Aid Unit</div>
            <div className="text-[9px] text-muted-foreground">Allocated</div>
          </div>
        </div>
        <div className="font-mono text-[10px] text-muted-foreground">
          workflow: intake → match_provider → dispatch
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-44 w-full border-b border-border/80 bg-background/85 p-4 flex flex-col justify-between overflow-hidden">
      <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
        <span>LEDGER_FLOW // TRACEFUND</span>
        <span className="text-primary">● VERIFIED LOG</span>
      </div>
      <div className="grid grid-cols-3 items-center gap-2 my-auto">
        <div className="rounded-lg border border-border bg-card p-2.5 text-center">
          <div className="font-mono text-[10px] font-semibold text-foreground">Allocation</div>
        </div>
        <div className="rounded-lg border border-primary/50 bg-primary/10 p-2.5 text-center">
          <Wallet className="h-3.5 w-3.5 text-primary mx-auto mb-0.5" />
          <div className="font-mono text-[10px] font-semibold text-foreground">Audit Trail</div>
        </div>
        <div className="rounded-lg border border-border bg-card p-2.5 text-center">
          <div className="font-mono text-[10px] font-semibold text-foreground">Disbursement</div>
        </div>
      </div>
      <div className="font-mono text-[10px] text-muted-foreground">
        stack: React + Node.js · 100% transparent logs
      </div>
    </div>
  );
}

export function ProjectShowcase({
  selectedProject,
  onSelectProject,
}: ProjectShowcaseProps) {
  const [filter, setFilter] = useState<(typeof CATEGORIES)[number]>("All");

  const filtered =
    filter === "All"
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === filter);

  return (
    <section id="projects" className="py-20 sm:py-28 border-t border-border/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-primary font-semibold">
                Featured Projects
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground mt-2">
                Projects &amp; Architectures
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1 rounded-full border border-border bg-card p-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilter(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      filter === cat
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <a
                href="https://github.com/abel-kv"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:text-primary hover:border-primary/50 transition-colors"
              >
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </ScrollReveal>

        <div className="grid md:grid-cols-2 gap-6">
          {filtered.map((project, index) => (
            <ScrollReveal key={project.id} delay={index * 90}>
              <article
                onClick={() => onSelectProject(project)}
                className="group h-full rounded-2xl border border-border bg-card/90 overflow-hidden flex flex-col justify-between hover:border-primary/60 hover:-translate-y-1 transition-all duration-300 cursor-pointer"
              >
                <div className="relative aspect-video w-full overflow-hidden border-b border-border/80 bg-background">
                  <img
                    src={project.thumbnail}
                    alt={`${project.title} preview`}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent"
                  />
                  <span className="absolute top-3 left-3 rounded-full border border-border/80 bg-background/85 backdrop-blur-md px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-primary font-semibold">
                    {project.category} · {project.year}
                  </span>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-primary">
                          {project.code} · {project.category} · {project.year}
                        </span>
                        <h3 className="font-display text-xl font-bold text-foreground group-hover:text-primary transition-colors mt-0.5">
                          {project.title}
                        </h3>
                      </div>
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground group-hover:border-primary/60 group-hover:text-primary transition-colors">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {project.description}
                    </p>

                    <ul className="space-y-1.5 text-xs text-muted-foreground pt-1">
                      {project.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                          <span className="leading-relaxed">{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="flex flex-wrap gap-1.5">
                      {project.tech.map((t) => (
                        <span
                          key={t}
                          className="rounded-md border border-border/80 bg-background/70 px-2.5 py-1 font-mono text-[11px] text-foreground/85"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-border/60 flex items-center justify-between font-mono text-[11px] text-primary">
                      <span>Inspect Full Architecture Dossier</span>
                      <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>

      {/* Case Study Dossier Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => onSelectProject(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-mono text-xs uppercase tracking-wider text-primary">
                  {selectedProject.code} · {selectedProject.category} · {selectedProject.year}
                </span>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-foreground mt-1">
                  {selectedProject.title}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {selectedProject.tagline}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectProject(null)}
                aria-label="Close case study"
                className="rounded-lg border border-border p-2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl overflow-hidden border border-border">
              <ArchitectureDiagram type={selectedProject.diagramType} />
            </div>

            <div className="grid grid-cols-3 gap-3">
              {selectedProject.metrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl border border-border bg-background/60 p-3"
                >
                  <div className="font-mono text-[10px] uppercase text-muted-foreground">
                    {m.label}
                  </div>
                  <div className="font-display text-sm font-bold text-foreground mt-1">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-4 text-sm">
              <div className="rounded-xl border border-border/80 bg-background/50 p-4">
                <h4 className="font-mono text-xs uppercase tracking-wider text-primary mb-1.5">
                  Problem Statement
                </h4>
                <p className="text-muted-foreground leading-relaxed">
                  {selectedProject.problem}
                </p>
              </div>

              <div className="rounded-xl border border-border/80 bg-background/50 p-4">
                <h4 className="font-mono text-xs uppercase tracking-wider text-primary mb-1.5">
                  System Architecture
                </h4>
                <p className="text-muted-foreground leading-relaxed">
                  {selectedProject.architecture}
                </p>
              </div>

              <div>
                <h4 className="font-mono text-xs uppercase tracking-wider text-foreground mb-2">
                  Key Engineering Highlights
                </h4>
                <ul className="space-y-2">
                  {selectedProject.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5 text-muted-foreground">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {selectedProject.tech.map((t) => (
                  <span
                    key={t}
                    className="rounded-md border border-border bg-secondary/70 px-2.5 py-1 font-mono text-[11px] text-foreground"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <a
                href={selectedProject.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-xs font-semibold uppercase tracking-wider text-primary-foreground hover:opacity-90"
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>View Repository</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
