import { PerspectiveCamera, Scene, Vector2, WebGLRenderer } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { gradePass } from "./Grade";

export interface ComposerHandle {
  composer: EffectComposer;
  resize: (w: number, h: number) => void;
  dispose: () => void;
  setBloomEnabled: (b: boolean) => void;
}

export function buildComposer(
  renderer: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  { bloom = true } = {},
): ComposerHandle {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(
    new Vector2(window.innerWidth, window.innerHeight),
    0.65,
    0.5,
    0.82,
  );
  bloomPass.enabled = bloom;
  composer.addPass(bloomPass);

  const grade = new ShaderPass(gradePass);
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  return {
    composer,
    resize(w, h) {
      composer.setSize(w, h);
      bloomPass.setSize(w, h);
    },
    setBloomEnabled(b) {
      bloomPass.enabled = b;
    },
    dispose() {
      bloomPass.dispose();
      composer.dispose?.();
    },
  };
}
