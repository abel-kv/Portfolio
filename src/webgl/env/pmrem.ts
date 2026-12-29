import { PMREMGenerator, Scene, Texture, WebGLRenderer } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Build a cheap PMREM night environment from Three's RoomEnvironment,
 * tone-mapped dark so PBR surfaces sample subtle cool shadows.
 */
export function buildNightEnv(renderer: WebGLRenderer): Texture {
  const pmrem = new PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new RoomEnvironment();
  const env = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
  return env;
}

export function applyNightEnv(scene: Scene, env: Texture) {
  scene.environment = env;
  scene.environmentIntensity = 0.35;
}
