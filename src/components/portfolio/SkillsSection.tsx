import {
  BarChart3,
  Box,
  Braces,
  Cpu,
  Database,
  FileCode2,
  GitBranch,
  Globe,
  Layers,
  Server,
  Sparkles,
  Terminal,
} from "lucide-react";
import { ScrollReveal } from "@/components/portfolio/ScrollEffects";

const SKILL_BARS = [
  { name: "Python, FastAPI & Data Science", level: 90 },
  { name: "JavaScript, TypeScript & React", level: 85 },
  { name: "Java, C, C++ & .NET / ASP.NET", level: 82 },
  { name: "AI / ML, NLP & Computer Vision", level: 85 },
  { name: "Power BI, Tableau & Excel", level: 85 },
  { name: "SQL, PostgreSQL, MySQL & MongoDB", level: 85 },
];

const TECH_TILES = [
  { name: "Python", icon: Terminal },
  { name: "React", icon: Code2Icon },
  { name: "TypeScript", icon: Braces },
  { name: "TensorFlow", icon: Cpu },
  { name: "Node.js", icon: Server },
  { name: "PostgreSQL", icon: Database },
  { name: "MongoDB", icon: Layers },
  { name: "Power BI", icon: BarChart3 },
  { name: "Tableau", icon: Sparkles },
  { name: ".NET", icon: Globe },
  { name: "Docker", icon: Box },
  { name: "Git", icon: GitBranch },
];

function Code2Icon({ className }: { className?: string }) {
  return <FileCode2 className={className} />;
}

export function SkillsSection() {
  return (
    <section id="skills" className="py-20 sm:py-28 border-t border-border/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          {/* Left: Progress Bars */}
          <ScrollReveal className="lg:col-span-6 space-y-6">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-primary font-semibold">
                My Expertise
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground mt-2">
                Skills &amp; Technologies
              </h2>
            </div>

            <div className="space-y-5 pt-2">
              {SKILL_BARS.map((skill) => (
                <div key={skill.name} className="space-y-2">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-foreground">{skill.name}</span>
                    <span className="font-mono text-xs text-primary font-semibold">
                      {skill.level}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-red-700 via-primary to-rose-400"
                      style={{ width: `${skill.level}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </ScrollReveal>

          {/* Right: 4x3 Tech Icon Grid */}
          <ScrollReveal className="lg:col-span-6" delay={100}>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {TECH_TILES.map((tile) => {
                const Icon = tile.icon;
                return (
                  <div
                    key={tile.name}
                    className="group rounded-xl border border-border bg-card/85 p-4 flex flex-col items-center justify-center gap-2.5 text-center hover:border-primary/60 hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-medium text-foreground">
                      {tile.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
