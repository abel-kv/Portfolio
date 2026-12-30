import { useEffect, useRef, useState } from "react";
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
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    setPreviewOpen(false);
  }, [project]);

  useEffect(() => {
    if (!project) return;
    const opener = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (previewOpen) setPreviewOpen(false);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus({ preventScroll: true });
    };
  }, [project, previewOpen, onClose]);

  return createPortal(
    <>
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
            <div className="drawer-actions">
              <a className="drawer-link" href={project.url} target="_blank" rel="noopener">
                Open repository ↗
              </a>
              {project.liveUrl && (
                <button
                  type="button"
                  className="drawer-link drawer-link--secondary"
                  onClick={() => setPreviewOpen(true)}
                >
                  View live site
                </button>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {project?.liveUrl && previewOpen && (
          <motion.div
            key="live-preview"
            className="live-preview-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={`${project.name} live preview`}
            data-lenis-prevent
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewOpen(false)}
          >
            <motion.div
              className="live-preview-modal"
              initial={{ scale: 0.94, opacity: 0, y: 14 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 14 }}
              transition={{ duration: 0.25, ease: [0.19, 1, 0.22, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="live-preview-bar">
                <div className="live-preview-meta">
                  <span className="serif live-preview-title">{project.name}</span>
                  <span className="mono live-preview-url">{project.liveUrl}</span>
                </div>
                <div className="live-preview-controls">
                  <a
                    className="live-preview-open mono"
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener"
                  >
                    Open tab ↗
                  </a>
                  <button
                    type="button"
                    className="live-preview-close"
                    onClick={() => setPreviewOpen(false)}
                    aria-label="Close live preview"
                  >
                    ×
                  </button>
                </div>
              </div>
              <iframe
                className="live-preview-frame"
                src={project.liveUrl}
                title={`${project.name} live site`}
                loading="lazy"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>,
    document.body,
  );
}
