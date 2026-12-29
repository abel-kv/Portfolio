import { useCallback, useEffect, useRef, useState } from "react";
import { InkOverlay } from "./motion/InkOverlay";
import { initReveals } from "./motion/reveal";
import { initSmoothScroll, destroySmoothScroll } from "./motion/scroll";
import { Scene } from "./webgl/Scene";
import { Hero } from "./components/Hero";
import { Master } from "./components/Master";
import { SelectedWork } from "./components/SelectedWork";
import { Kata } from "./components/Kata";
import { Arsenal } from "./components/Arsenal";
import { Interlude } from "./components/Interlude";
import { EngineeringNotes } from "./components/EngineeringNotes";
import { Seals } from "./components/Seals";
import { Contact } from "./components/Contact";
import { CaseDrawer } from "./components/CaseDrawer";
import type { Project } from "./data/portfolio";
import "./styles/sections.css";
import "./styles/ink.css";
import "./styles/craft.css";

export default function App() {
  const [open, setOpen] = useState<Project | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const page = useRef<HTMLElement>(null);

  useEffect(() => {
    initSmoothScroll();
    const stopReveals = initReveals(page.current!);
    return () => {
      stopReveals();
      destroySmoothScroll();
    };
  }, []);

  return (
    <div className="app">
      <InkOverlay />
      <Scene />
      <main ref={page} className="ui-layer">
        <Hero />
        <Master />
        <SelectedWork onOpen={setOpen} />
        <Kata onOpen={setOpen} />
        <Arsenal />
        <Interlude />
        <EngineeringNotes />
        <Seals />
        <Contact />
      </main>
      <CaseDrawer project={open} onClose={close} />
    </div>
  );
}
