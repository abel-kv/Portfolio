import { useEffect } from "react";
import { Command } from "cmdk";
import {
  ArrowUpRight,
  Copy,
  FileDown,
  FolderGit2,
  Mail,
  Moon,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import { PROFILE, PROJECTS, type ProjectItem } from "@/data/portfolio";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onCopyEmail: () => void;
  onSelectProject: (project: ProjectItem) => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  isDark,
  onToggleTheme,
  onCopyEmail,
  onSelectProject,
}: CommandPaletteProps) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
      if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  if (!open) return null;

  const navigateTo = (hash: string) => {
    onOpenChange(false);
    const el = document.querySelector(hash);
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm pt-[16vh] px-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Portfolio Command Menu" className="w-full">
          <div className="flex items-center border-b border-border px-4">
            <Sparkles className="h-4 w-4 text-primary mr-3 shrink-0" />
            <Command.Input
              autoFocus
              placeholder="Jump to section, inspect a project, or run an action..."
              className="w-full bg-transparent py-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <kbd className="font-mono text-[10px] text-muted-foreground border border-border rounded px-1.5 py-0.5">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
              No matching command found.
            </Command.Empty>

            <Command.Group
              heading="Navigation"
              className="px-2 py-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground"
            >
              {[
                { label: "About Me & Resume", hash: "#about" },
                { label: "Technologies Known", hash: "#technologies" },
                { label: "Skills & Expertise", hash: "#skills" },
                { label: "Projects & Architectures", hash: "#projects" },
                { label: "Experience, Education & Certs", hash: "#experience" },
                { label: "Contact", hash: "#contact" },
              ].map((item) => (
                <Command.Item
                  key={item.hash}
                  onSelect={() => navigateTo(item.hash)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground cursor-pointer aria-selected:bg-secondary"
                >
                  <User className="h-4 w-4 text-primary" />
                  <span>{item.label}</span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="Inspect Case Studies"
              className="mt-1 px-2 py-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground"
            >
              {PROJECTS.map((project) => (
                <Command.Item
                  key={project.id}
                  onSelect={() => {
                    onOpenChange(false);
                    onSelectProject(project);
                  }}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm text-foreground cursor-pointer aria-selected:bg-secondary"
                >
                  <div className="flex items-center gap-3">
                    <FolderGit2 className="h-4 w-4 text-primary" />
                    <span>{project.title}</span>
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {project.category}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="Quick Actions"
              className="mt-1 px-2 py-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground"
            >
              <Command.Item
                onSelect={() => {
                  onOpenChange(false);
                  onCopyEmail();
                }}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground cursor-pointer aria-selected:bg-secondary"
              >
                <Copy className="h-4 w-4 text-primary" />
                <span>Copy Email ({PROFILE.email})</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  onOpenChange(false);
                  window.open(PROFILE.resumePdf, "_blank", "noopener,noreferrer");
                }}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground cursor-pointer aria-selected:bg-secondary"
              >
                <FileDown className="h-4 w-4 text-primary" />
                <span>Open Resume PDF</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  onOpenChange(false);
                  window.open(PROFILE.github, "_blank", "noopener,noreferrer");
                }}
                className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm text-foreground cursor-pointer aria-selected:bg-secondary"
              >
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-primary" />
                  <span>Open GitHub Profile</span>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  onToggleTheme();
                  onOpenChange(false);
                }}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground cursor-pointer aria-selected:bg-secondary"
              >
                {isDark ? (
                  <Sun className="h-4 w-4 text-primary" />
                ) : (
                  <Moon className="h-4 w-4 text-primary" />
                )}
                <span>Switch to {isDark ? "Light" : "Dark"} Mode</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
