import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  buildNodeModel,
  buildOrthogonalTracePoints,
  buildPolylineCurve,
  buildTraceAssembly,
                     
                     
} from './builders.js';
import { createMaterialLibrary } from './materials.js';
import { createProceduralTextures } from './textures.js';
import { PALETTE_PRESETS, PORTFOLIO_NODES,                                     } from './types.js';

                                       
                                         
                        
                                          
                                              
                                            
                      
 

                       
                     
                     
                       
                                   
                                        
                         
                     
                    
 

                        
                   
                       
                 
                
 

function detectSoftwareGl()          {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function createPortfolioScene(options   
                         
                                              
                                              
                            
 )                       {
  const { container, onSelect, onHover } = options;
  const isSoftwareGl = detectSoftwareGl();

  let currentPalette                =
    PALETTE_PRESETS.find((p) => p.id === options.initialPaletteId) || PALETTE_PRESETS[0];

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(currentPalette.bg);
  scene.fog = new THREE.FogExp2(currentPalette.fog, 0.0145);

  const getWidth = () => Math.max(1, container.clientWidth);
  const getHeight = () => Math.max(1, container.clientHeight);

  const camera = new THREE.PerspectiveCamera(35, getWidth() / getHeight(), 0.1, 160);
  const defaultCamPos = new THREE.Vector3(-13.5, 16.5, 16.2);
  const defaultTarget = new THREE.Vector3(-0.2, 0.2, 0.0);
  camera.position.copy(defaultCamPos);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(getWidth(), getHeight());
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  // WebGL context loss safety
  const handleContextLost = (e       ) => e.preventDefault();
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

  // Mandatory studio reflection environment via RoomEnvironment on all devices
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();

  // Post-processing composer (GPU only for smooth software WebGL verification)
  let bloomEnabled = true;
  let composer                        = null;
  let bloomPass                         = null;
  if (!isSoftwareGl) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    // Tuned high threshold so ONLY emissive LED filaments & pulses softly glow—no blown-out blobs!
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(getWidth(), getHeight()),
      0.3,
      0.36,
      0.88,
    );
    composer.addPass(bloomPass);
  }

  // Smooth interactive OrbitControls (drag to inspect, scroll to zoom!)
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(defaultTarget);
  controls.enableDamping = false;
  controls.enableRotate = false;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.update();

  // Balanced 3-point warm/cool studio lighting rig (1 shadow caster for crisp grounded shadows)
  const hemiLight = new THREE.HemisphereLight('#c4dcf4', '#0b111a', 0.85);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff4e2', 1.85);
  keyLight.position.set(16, 24, 14);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 64;
  const shadowBound = 16.5;
  keyLight.shadow.camera.left = -shadowBound;
  keyLight.shadow.camera.right = shadowBound;
  keyLight.shadow.camera.top = shadowBound;
  keyLight.shadow.camera.bottom = -shadowBound;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#7dd3fc', 0.92);
  rimLight.position.set(-18, 12, -16);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight('#b9d0ea', 0.42);
  fillLight.position.set(-14, 8, 16);
  scene.add(fillLight);

  const coreLight = new THREE.PointLight(currentPalette.coreLight, 3.8, 12, 1.8);
  coreLight.position.set(0, 1.85, 0);
  scene.add(coreLight);

  // Subtle studio softbox reflection panels on real GPUs
  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    const softbox1 = new THREE.RectAreaLight('#fff7eb', 1.4, 12, 6);
    softbox1.position.set(10, 10, 10);
    softbox1.lookAt(0, 0.5, 0);
    scene.add(softbox1);

    const softbox2 = new THREE.RectAreaLight('#93c5fd', 1.1, 12, 6);
    softbox2.position.set(-12, 8, -8);
    softbox2.lookAt(0, 0.5, 0);
    scene.add(softbox2);
  }

  // Procedural Textures & PBR Materials
  const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
  const mats = createMaterialLibrary(textures, currentPalette);

  // Subtle razor-sharp architectural dot-crosshair floor plane
  const dotGround = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 54),
    new THREE.MeshBasicMaterial({
      map: textures.dotGrid,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  dotGround.rotation.x = -Math.PI / 2;
  dotGround.position.y = -0.012;
  scene.add(dotGround);

  // Shadow-catching matte floor slab
  const shadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.ShadowMaterial({ opacity: 0.34 }),
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = -0.018;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  const gridHelper = new THREE.GridHelper(54, 27, currentPalette.gridMajor, currentPalette.gridMinor);
  gridHelper.position.y = -0.04;
  (gridHelper.material                  ).transparent = true;
  (gridHelper.material                  ).opacity = 0.42;
  scene.add(gridHelper);

  // Sparse atmospheric floating dust motes for depth
  const dustCount = 110;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const r = 4 + Math.random() * 19;
    const theta = Math.random() * Math.PI * 2;
    dustPos[i * 3] = Math.cos(theta) * r;
    dustPos[i * 3 + 1] = 0.6 + Math.random() * 7.5;
    dustPos[i * 3 + 2] = Math.sin(theta) * r;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: '#a8c6e8',
    size: 0.055,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // Build all 8 stations, contact shadow discs, PCB bus traces, and animated pulses
  const hooks                = {
    spinTargets: [],
    counterSpinTargets: [],
    rotateSlowTargets: [],
    oscillateTargets: [],
    bobTargets: [],
    signalRings: [],
  };

  const nodeRuntimes                = [];
  const pickables               = [];
  const pulses                 = [];
  const traceMats                               = [];
  const haloMats                            = [];

  let hoveredNode                     = null;
  let activeNode                     = null;

  // Smooth camera transition state (canceled cleanly on arrival or user drag)
  let camTransition   
                             
                              
                    
    = {
    targetPos: defaultCamPos.clone(),
    targetLook: defaultTarget.clone(),
    active: false,
  };

  controls.addEventListener('start', () => {
    camTransition.active = false;
  });

  function updateLabelsUI() {
    nodeRuntimes.forEach((n) => {
      if (!n.el) return;
      const isActive = activeNode === n;
      const isHovered = hoveredNode === n;
      n.el.classList.toggle('is-active', isActive);
      n.el.classList.toggle('is-hovered', isHovered);
      n.el.classList.toggle('is-dimmed', Boolean(activeNode && activeNode !== n));
    });
  }

  function focusNodeInternal(runtime                    ) {
    activeNode = runtime;
    if (runtime) {
      const [nx, ny, nz] = runtime.config.pos;
      const [ox, oy, oz] = runtime.config.focusOffset;
      const [tx, ty, tz] = runtime.config.focusTargetOffset;
      camTransition.targetPos.set(nx + ox, ny + oy, nz + oz);
      camTransition.targetLook.set(nx + tx, ny + ty, nz + tz);
      camTransition.active = true;
      onSelect(runtime.config);
    } else {
      camTransition.targetPos.copy(defaultCamPos);
      camTransition.targetLook.copy(defaultTarget);
      camTransition.active = true;
      onSelect(null);
    }
    updateLabelsUI();
  }

  PORTFOLIO_NODES.forEach((config, i) => {
    const model = buildNodeModel(config.builder, mats, hooks);
    model.position.set(config.pos[0], config.pos[1], config.pos[2]);
    model.traverse((child) => {
      if ((child              ).isMesh) {
        const mesh = child              ;
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = !isSoftwareGl;
        mesh.userData.nodeIndex = i;
        pickables.push(mesh);
      }
    });
    scene.add(model);

    // Soft radial contact shadow disc directly beneath each node so it feels physically grounded
    const csSize = (config.haloRadius || 2.1) * 2.15;
    const contactDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(csSize, csSize),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      }),
    );
    contactDisc.rotation.x = -Math.PI / 2;
    contactDisc.position.set(config.pos[0], 0.002, config.pos[2]);
    scene.add(contactDisc);

    // Hover & active ground highlight ring
    const hr = config.haloRadius || 2.1;
    const haloMat = new THREE.MeshBasicMaterial({
      color: currentPalette.primary,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const haloRing = new THREE.Mesh(new THREE.RingGeometry(hr, hr + 0.075, 48), haloMat);
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.set(config.pos[0], 0.015, config.pos[2]);
    scene.add(haloRing);
    haloMats.push(haloMat);

    const runtime              = {
      config,
      model,
      haloRing,
      haloMat,
      hoverScale: 1,
      hoverLift: 0,
    };

    // Semantic floating DOM label button
    if (config.label) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hud-label';
      btn.textContent = config.label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        focusNodeInternal(runtime);
      });
      btn.addEventListener('pointerenter', () => {
        hoveredNode = runtime;
        updateLabelsUI();
        onHover?.(runtime.config);
      });
      btn.addEventListener('pointerleave', () => {
        if (hoveredNode === runtime) {
          hoveredNode = null;
          updateLabelsUI();
          onHover?.(null);
        }
      });
      container.appendChild(btn);
      runtime.el = btn;
    }

    // 3D Raised PCB Bus Traces connecting Core to every peripheral station
    if (config.id !== 'about-core') {
      const laneOffset = (i % 2 === 0 ? 1 : -1) * 0.28;
      const pts = buildOrthogonalTracePoints(config.pos, laneOffset);
      const isSecondary = config.id === 'contact' || config.id === 'work';
      const { group: traceGroup, traceMat } = buildTraceAssembly(pts, mats, isSecondary);
      scene.add(traceGroup);
      runtime.traceMat = traceMat;
      traceMats.push(traceMat);

      // Elongated capsule light-packet pulse gliding along the bus trace
      const curve = buildPolylineCurve(pts);
      const pulseMat = isSecondary ? mats.secondaryGlow : mats.primaryGlow;
      const pulseMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.036, 0.28, 4, 8),
        pulseMat,
      );
      pulseMesh.rotation.x = Math.PI / 2;
      scene.add(pulseMesh);
      pulses.push({
        mesh: pulseMesh,
        curve,
        offset: i * 0.145,
        speed: 0.14 + (i % 3) * 0.025,
      });
    }

    nodeRuntimes.push(runtime);
  });

  // Pre-warm shaders once on real GPUs
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Raycasting with throttled pointermove
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos                                  = null;
  let lastMoveTime = 0;

  function updatePointer(e              ) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  const onPointerMove = (e              ) => {
    const now = performance.now();
    if (now - lastMoveTime < 28) return;
    lastMoveTime = now;

    updatePointer(e);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    const nextHover =
      hit && typeof hit.object.userData.nodeIndex === 'number'
        ? nodeRuntimes[hit.object.userData.nodeIndex]
        : null;
    if (nextHover !== hoveredNode) {
      hoveredNode = nextHover;
      renderer.domElement.style.cursor = hoveredNode ? 'pointer' : 'grab';
      updateLabelsUI();
      onHover?.(hoveredNode?.config || null);
    }
  };

  const onPointerLeave = () => {
    if (hoveredNode) {
      hoveredNode = null;
      renderer.domElement.style.cursor = 'grab';
      updateLabelsUI();
      onHover?.(null);
    }
  };

  const onPointerDown = (e              ) => {
    downPos = { x: e.clientX, y: e.clientY };
    renderer.domElement.style.cursor = 'grabbing';
  };

  const onPointerUp = (e              ) => {
    renderer.domElement.style.cursor = hoveredNode ? 'pointer' : 'grab';
    if (!downPos) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 6) return;

    updatePointer(e);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    if (hit && typeof hit.object.userData.nodeIndex === 'number') {
      const target = nodeRuntimes[hit.object.userData.nodeIndex];
      focusNodeInternal(target);
    }
  };

  renderer.domElement.style.cursor = 'grab';
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerleave', onPointerLeave);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  // Pre-allocated math helpers outside render loop (zero per-frame GC!)
  const _projVec = new THREE.Vector3();
  const _pulsePos = new THREE.Vector3();
  const _pulseTan = new THREE.Vector3();
  const _lookTarget = new THREE.Vector3();

  const clock = new THREE.Clock();
  let frameId = 0;
  let disposed = false;

  function afterDraw(cb            ) {
    if (disposed) return;
    const gl = renderer.getContext()                          ;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } else {
      frameId = window.setTimeout(cb, 80);
    }
  }

  function renderFrame() {
    if (disposed) return;
    if (document.body.classList.contains("is-standard")) return;
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    // Smooth damped camera fly-to transitions
    if (camTransition.active) {
      if (isSoftwareGl) {
        camera.position.copy(camTransition.targetPos);
        controls.target.copy(camTransition.targetLook);
        camTransition.active = false;
      } else {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camTransition.targetPos.x, 4.6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camTransition.targetPos.y, 4.6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camTransition.targetPos.z, 4.6, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camTransition.targetLook.x, 5.2, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camTransition.targetLook.y, 5.2, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camTransition.targetLook.z, 5.2, dt);
        if (
          camera.position.distanceTo(camTransition.targetPos) < 0.03 &&
          controls.target.distanceTo(camTransition.targetLook) < 0.03
        ) {
          camTransition.active = false;
        }
      }
    }

    // Node hover elevation, halo rings, and trace brightness
    nodeRuntimes.forEach((n) => {
      const isHovered = hoveredNode === n;
      const isActive = activeNode === n;
      const targetScale = isHovered ? 1.045 : 1;
      const targetLift = isHovered ? 0.14 : 0;
      n.hoverScale = isSoftwareGl ? targetScale : THREE.MathUtils.damp(n.hoverScale, targetScale, 9, dt);
      n.hoverLift = isSoftwareGl ? targetLift : THREE.MathUtils.damp(n.hoverLift, targetLift, 9, dt);
      n.model.scale.setScalar(n.hoverScale);
      n.model.position.y = n.hoverLift;

      const targetOpacity = isActive ? 0.72 : isHovered ? 0.56 : 0;
      n.haloMat.opacity = isSoftwareGl
        ? targetOpacity
        : THREE.MathUtils.damp(n.haloMat.opacity, targetOpacity, 8, dt);
      if (n.haloMat.opacity > 0.01) {
        const ringScale = isActive ? 1.02 + Math.sin(t * 2.4) * 0.025 : 1.03;
        n.haloRing.scale.setScalar(ringScale);
      }

      if (n.traceMat) {
        const targetIntensity = isActive || isHovered ? 1.65 : 0.85;
        n.traceMat.emissiveIntensity = isSoftwareGl
          ? targetIntensity
          : THREE.MathUtils.damp(n.traceMat.emissiveIntensity, targetIntensity, 8, dt);
      }
    });

    // Subtle mechanical animations inside dioramas
    for (const obj of hooks.spinTargets) {
      obj.rotation.y += dt * 0.95;
    }
    for (const obj of hooks.counterSpinTargets) {
      obj.rotation.y -= dt * 1.4;
      obj.rotation.x += dt * 0.55;
    }
    for (const obj of hooks.rotateSlowTargets) {
      obj.rotation.z += dt * 0.35;
    }
    for (const b of hooks.bobTargets) {
      if (b.amp > 0) b.obj.position.y = b.baseY + Math.sin(t * b.speed + b.phase) * b.amp;
    }
    if (hooks.turretSwing) {
      hooks.turretSwing.obj.rotation.y = hooks.turretSwing.baseY + Math.sin(t * 0.38) * 0.42;
    }
    for (const sr of hooks.signalRings) {
      const cycle = (t * 0.48 + sr.phase) % 1;
      sr.mesh.position.y = 1.72 + cycle * 1.45;
      sr.mesh.scale.setScalar(0.85 + cycle * 3.1);
      sr.mat.opacity = Math.sin(cycle * Math.PI) * 0.42;
    }

    // Subtle ambient breathing on central processor light
    coreLight.intensity = 3.6 + Math.sin(t * 1.8) * 0.4;

    // Gentle drift of atmospheric motes
    dustPoints.rotation.y = t * 0.015;

    // Elongated data-packet pulses cruising along PCB bus traces
    for (const p of pulses) {
      const u = (t * p.speed + p.offset) % 1;
      p.curve.getPointAndTangent(u, _pulsePos, _pulseTan);
      p.mesh.position.set(_pulsePos.x, 0.042, _pulsePos.z);
      _lookTarget.copy(_pulsePos).add(_pulseTan);
      p.mesh.lookAt(_lookTarget.x, 0.042, _lookTarget.z);
      p.mesh.rotateX(Math.PI / 2);
    }

    controls.update();

    if (composer && bloomEnabled && !isSoftwareGl) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }

    // Project floating HTML corner-bracket labels
    const w = getWidth();
    const h = getHeight();
    nodeRuntimes.forEach((n) => {
      if (!n.el) return;
      _projVec.set(
        n.config.pos[0],
        (n.config.labelY || 2.6) * n.hoverScale + n.hoverLift,
        n.config.pos[2],
      );
      _projVec.project(camera);
      const visible = _projVec.z >= -1 && _projVec.z < 1;
      n.el.style.display = visible ? 'block' : 'none';
      if (visible) {
        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;
        n.el.style.left = `${sx}px`;
        n.el.style.top = `${sy}px`;
      }
    });

    if (isSoftwareGl) afterDraw(renderFrame);
    else frameId = requestAnimationFrame(renderFrame);
  }

  renderFrame();

  const onResize = () => {
    const w = getWidth();
    const h = getHeight();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (composer) composer.setSize(w, h);
    if (bloomPass) bloomPass.resolution.set(w, h);
  };
  window.addEventListener('resize', onResize, { passive: true });

  return {
    focusNode(id               ) {
      if (!id) {
        focusNodeInternal(null);
        return;
      }
      const match = nodeRuntimes.find((n) => n.config.id === id);
      if (match) focusNodeInternal(match);
    },
    resetView() {
      focusNodeInternal(null);
    },
    setPalette(paletteId        ) {
      const next = PALETTE_PRESETS.find((p) => p.id === paletteId);
      if (!next) return;
      currentPalette = next;
      scene.background = new THREE.Color(next.bg);
      scene.fog = new THREE.FogExp2(next.fog, 0.0145);
      coreLight.color.set(next.coreLight);
      mats.applyPalette(next);
      haloMats.forEach((m) => m.color.set(next.primary));
      hooks.signalRings.forEach((sr) => sr.mat.color.set(next.secondary));
      nodeRuntimes.forEach((n) => {
        if (!n.traceMat) return;
        const isSecondary = n.config.id === 'contact' || n.config.id === 'work';
        n.traceMat.color.set(isSecondary ? next.secondary : next.primary);
        n.traceMat.emissive.set(isSecondary ? next.secondary : next.primary);
      });
      document.documentElement.style.setProperty('--accent-primary', next.primary);
      document.documentElement.style.setProperty('--accent-secondary', next.secondary);
    },
    setBloomEnabled(enabled         ) {
      bloomEnabled = enabled;
    },
    setAutoRotate(enabled         ) {
      controls.autoRotate = enabled && !isSoftwareGl;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      nodeRuntimes.forEach((n) => {
        if (n.el) n.el.remove();
      });
      controls.dispose();
      envRT.dispose();
      textures.dispose();
      mats.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      if (composer) composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
