import { createPortfolioScene } from "./scene/createPortfolioScene.js";

export function createNodeMap({ container, onSelect }) {
  if (!container) return null;

  const sceneHandle = createPortfolioScene({
    container,
    initialPaletteId: "obsidian-gold",
    onSelect(node) {
      if (!node) return;
      onSelect?.(node.actionId || node.id);
    },
  });

  return {
    setActive(id) {
      if (!id) sceneHandle.focusNode(null);
    },
    resetView() {
      sceneHandle.resetView();
    },
    setPaletteId(id) {
      sceneHandle.setPalette(id);
    },
    setBloomEnabled(enabled) {
      sceneHandle.setBloomEnabled(enabled);
    },
    setAutoRotate(enabled) {
      sceneHandle.setAutoRotate(enabled);
    },
    setPalette() {},
    dispose() {
      sceneHandle.dispose();
    },
  };
}
