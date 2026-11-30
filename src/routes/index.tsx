import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Navbar } from "@/components/portfolio/Navbar";
import { CommandPalette } from "@/components/portfolio/CommandPalette";
import { HeroSection } from "@/components/portfolio/HeroSection";
import { AboutSection } from "@/components/portfolio/AboutSection";
import { ServicesSection } from "@/components/portfolio/ServicesSection";
import { SkillsSection } from "@/components/portfolio/SkillsSection";
import { ProjectShowcase } from "@/components/portfolio/ProjectShowcase";
import { ExperienceSection } from "@/components/portfolio/ExperienceSection";
import { ContactStudio } from "@/components/portfolio/ContactStudio";
import { ScrollBackground, ScrollProgressBar } from "@/components/portfolio/ScrollEffects";
import { ScrollKineticStrip } from "@/components/portfolio/ScrollKineticStrip";
import { PROFILE, type ProjectItem } from "@/data/portfolio";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Abel K Varughese — AI/ML Engineer & Full-Stack Developer" },
      {
        name: "description",
        content:
          "Portfolio of Abel K Varughese — Integrated MCA student building AI/ML systems, full-stack cloud platforms, and data intelligence dashboards.",
      },
      {
        property: "og:title",
        content: "Abel K Varughese — AI/ML Engineer & Full-Stack Developer",
      },
      {
        property: "og:description",
        content:
          "Integrated MCA student building AI/ML systems, full-stack cloud platforms, and data intelligence dashboards.",
      },
    ],
  }),
  component: PortfolioPage,
});

function PortfolioPage() {
  const [isDark, setIsDark] = useState(true);
  const [commandOpen, setCommandOpen] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("portfolio-theme");
    const dark = saved ? saved === "dark" : true;
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      window.localStorage.setItem("portfolio-theme", next ? "dark" : "light");
      return next;
    });
  }, []);

  const copyEmail = useCallback(() => {
    navigator.clipboard?.writeText(PROFILE.email).catch(() => {});
    setEmailCopied(true);
    setTimeout(() => setEmailCopied(false), 2200);
  }, []);

  return (
    <div className="relative min-h-screen text-foreground selection:bg-primary/25 selection:text-foreground">
      <ScrollBackground />
      <ScrollProgressBar />
      <Navbar
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onOpenCommand={() => setCommandOpen(true)}
      />

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onCopyEmail={copyEmail}
        onSelectProject={setSelectedProject}
      />

      <main>
        <HeroSection onCopyEmail={copyEmail} emailCopied={emailCopied} />
        <ScrollKineticStrip onSelectProject={setSelectedProject} />
        <AboutSection />
        <ServicesSection />
        <SkillsSection />
        <ProjectShowcase
          selectedProject={selectedProject}
          onSelectProject={setSelectedProject}
        />
        <ExperienceSection />
      </main>

      <ContactStudio onCopyEmail={copyEmail} emailCopied={emailCopied} />
    </div>
  );
}
