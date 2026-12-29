import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import type { Project } from "../data/portfolio";

interface Props {
  project: Project | null;
  onClose: () => void;
}

/** The full write-up of one project. Rendered into the body so nothing on the page can cover it. */
export function CaseDrawer({ project, onClose }: Props) {
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!project) return;
    const opener = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus({ preventScroll: true });
    };
  }, [project, onClose]);

  return createPortal(
    <AnimatePresence>
      {project && (
        <motion.aside
          key="inspector-drawer"
          className="inspector-drawer"
          role="dialog"
          aria-label={project.name}
          data-lenis-prevent
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ duration: 0.55, ease: [0.19, 1, 0.22, 1] }}
        >
          <button ref={close} className="drawer-close" onClick={onClose} aria-label="Close">
            ×
          </button>
          <h3 className="drawer-title serif">{project.name}</h3>
          <p className="drawer-tag mono">{project.tag}</p>
          <p className="drawer-long">{project.long}</p>
          <div className="drawer-stack mono">
            {project.stack.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
          <a className="drawer-link" href={project.url} target="_blank" rel="noopener">
            Open repository ↗
          </a>
        </motion.aside>
      )}
    </AnimatePresence>,
    document.body,
  );
}
