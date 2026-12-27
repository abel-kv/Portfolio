import * as THREE from 'three';
                                                   
                                             

                                
                                
                                       
                                      
                                                                                                        
                                                                                                  
                                                                                   
                                                       
 

function createRoundedRectShape(w        , h        , r        )              {
  const s = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw, hh);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function createBeveledPlate(w        , d        , h        , r        , bevel = 0.03)                        {
  const shape = createRoundedRectShape(w, d, r);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, h - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  geo.computeVertexNormals();
  return geo;
}

function addEdgeOutline(mesh            , mat                         , threshold = 28) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
  const line = new THREE.LineSegments(edges, mat);
  mesh.add(line);
  return line;
}

/** Instanced tiny hex bolts placed neatly around a list of positions */
function addInstancedBolts(
  parent             ,
  positions                            ,
  mat                ,
  radius = 0.036,
  height = 0.032,
) {
  const geo = new THREE.CylinderGeometry(radius, radius, height, 6);
  const mesh = new THREE.InstancedMesh(geo, mat, positions.length);
  const dummy = new THREE.Object3D();
  positions.forEach(([x, y, z], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, (i * 0.45) % Math.PI, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  parent.add(mesh);
  return mesh;
}

/** Multi-part articulated technician figure with visor helmet, torso pack, armor joints */
function buildTechnicianFigure(
  mats                 ,
  kneeling = false,
  withTablet = false,
)              {
  const g = new THREE.Group();

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.14, 0.19), mats.hull);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.125, 0.46, 10), mats.darkChassis);
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.22), mats.gunmetal);
  const backPack = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.3, 0.11), mats.silver);
  const backStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.02), mats.secondaryGlow);

  // Sculpted visor helmet
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.138, 16, 14), mats.silver);
  helmet.scale.set(0.95, 1.02, 1.06);
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.128, 14, 10, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.28, Math.PI * 0.32),
    mats.primaryGlow,
  );
  visor.position.set(0, 0.01, 0.03);
  const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.08, 10), mats.rubber);
  const headGroup = new THREE.Group();
  headGroup.add(helmet, visor, neckCollar);
  neckCollar.position.y = -0.11;

  // Shoulder pauldrons
  const pauldronGeo = new THREE.SphereGeometry(0.082, 10, 8);
  const pL = new THREE.Mesh(pauldronGeo, mats.gunmetal);
  const pR = new THREE.Mesh(pauldronGeo, mats.gunmetal);
  pL.scale.set(1.1, 0.75, 1.0);
  pR.scale.set(1.1, 0.75, 1.0);

  if (kneeling) {
    pelvis.position.set(0, 0.42, 0);
    torso.position.set(0, 0.69, 0.05);
    torso.rotation.x = 0.22;
    chestPlate.position.set(0, 0.71, 0.07);
    chestPlate.rotation.x = 0.22;
    backPack.position.set(0, 0.72, -0.09);
    backPack.rotation.x = 0.22;
    backStrip.position.set(0, 0.72, -0.15);
    backStrip.rotation.x = 0.22;
    headGroup.position.set(0, 1.03, 0.14);
    headGroup.rotation.x = 0.18;

    pL.position.set(0.2, 0.86, 0.09);
    pR.position.set(-0.2, 0.86, 0.09);

    // Front bent leg
    const thighL = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.34, 0.12), mats.hull);
    thighL.position.set(0.11, 0.36, 0.16);
    thighL.rotation.x = -1.15;
    const kneeL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.brass);
    kneeL.position.set(0.11, 0.31, 0.31);
    const shinL = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.31, 0.1), mats.silver);
    shinL.position.set(0.11, 0.15, 0.31);
    const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.19), mats.rubber);
    bootL.position.set(0.11, 0.035, 0.35);

    // Rear kneeling leg
    const thighR = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.36, 0.12), mats.hull);
    thighR.position.set(-0.11, 0.25, -0.04);
    thighR.rotation.x = 0.42;
    const kneeR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.brass);
    kneeR.position.set(-0.11, 0.07, -0.11);
    const shinR = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.3, 0.1), mats.silver);
    shinR.position.set(-0.11, 0.07, -0.26);
    shinR.rotation.x = Math.PI / 2;

    // Articulated arms reaching forward
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.34, 0.085), mats.silver);
    armL.position.set(0.21, 0.72, 0.22);
    armL.rotation.x = -0.95;
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.34, 0.085), mats.silver);
    armR.position.set(-0.21, 0.72, 0.22);
    armR.rotation.x = -0.95;

    g.add(
      pelvis,
      torso,
      chestPlate,
      backPack,
      backStrip,
      headGroup,
      pL,
      pR,
      thighL,
      kneeL,
      shinL,
      bootL,
      thighR,
      kneeR,
      shinR,
      armL,
      armR,
    );

    if (withTablet) {
      const tabFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.2), mats.gunmetal);
      tabFrame.position.set(0.08, 0.68, 0.38);
      tabFrame.rotation.set(0.55, -0.18, 0);
      const tabScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.15), mats.secondaryGlow);
      tabScreen.position.set(0, 0.017, 0);
      tabScreen.rotation.x = -Math.PI / 2;
      tabFrame.add(tabScreen);
      g.add(tabFrame);
    }
  } else {
    pelvis.position.set(0, 0.82, 0);
    torso.position.set(0, 1.12, 0);
    chestPlate.position.set(0, 1.14, 0.02);
    backPack.position.set(0, 1.14, -0.12);
    backStrip.position.set(0, 1.14, -0.18);
    headGroup.position.set(0, 1.49, 0.02);
    pL.position.set(0.21, 1.31, 0);
    pR.position.set(-0.21, 1.31, 0);

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.76, 0.12), mats.hull);
    legL.position.set(0.095, 0.42, 0);
    const kneeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.135), mats.gunmetal);
    kneeL.position.set(0.095, 0.42, 0.015);
    const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.08, 0.21), mats.rubber);
    bootL.position.set(0.095, 0.04, 0.04);

    const legR = legL.clone();
    legR.position.x = -0.095;
    const kneeR = kneeL.clone();
    kneeR.position.x = -0.095;
    const bootR = bootL.clone();
    bootR.position.x = -0.095;

    // One arm reaching gently forward toward the console
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.42, 0.085), mats.silver);
    armL.position.set(0.23, 1.12, 0.11);
    armL.rotation.set(-0.62, 0, -0.12);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.4, 0.085), mats.silver);
    armR.position.set(-0.23, 1.09, -0.01);
    armR.rotation.set(0.1, 0, 0.14);

    g.add(
      pelvis,
      torso,
      chestPlate,
      backPack,
      backStrip,
      headGroup,
      pL,
      pR,
      legL,
      kneeL,
      bootL,
      legR,
      kneeR,
      bootR,
      armL,
      armR,
    );
  }

  return g;
}

/** 1. CENTER CORE: Precision Multi-Layer CPU Package & Heatsink Hub */
function buildCoreChip(mats                 , hooks               )              {
  const g = new THREE.Group();

  // Base carrier plinth with beveled obsidian edge
  const carrier = new THREE.Mesh(createBeveledPlate(3.35, 3.35, 0.14, 0.18, 0.03), mats.matteSlate);
  addEdgeOutline(carrier, mats.edgeSubtle);
  g.add(carrier);

  // Subtle glowing dielectric perimeter moat (clean thin frame, NOT a flat white pad!)
  const moatThickness = 0.055;
  const moatSpan = 2.98;
  const moatH = 0.05;
  const moatN = new THREE.Mesh(new THREE.BoxGeometry(moatSpan, moatH, moatThickness), mats.primaryGlow);
  moatN.position.set(0, 0.135, -moatSpan * 0.5);
  const moatS = moatN.clone();
  moatS.position.z = moatSpan * 0.5;
  const moatW = new THREE.Mesh(new THREE.BoxGeometry(moatThickness, moatH, moatSpan), mats.primaryGlow);
  moatW.position.set(-moatSpan * 0.5, 0.135, 0);
  const moatE = moatW.clone();
  moatE.position.x = moatSpan * 0.5;
  g.add(moatN, moatS, moatW, moatE);

  // Multi-layer PCB substrate
  const substrate = new THREE.Mesh(createBeveledPlate(2.68, 2.68, 0.18, 0.1, 0.025), mats.hull);
  substrate.position.y = 0.13;
  addEdgeOutline(substrate, mats.edgePrimary);
  g.add(substrate);

  // Instanced gull-wing gold/brass processor pins around all 4 sides
  const pinCountPerSide = 9;
  const pinGeo = new THREE.BoxGeometry(0.065, 0.09, 0.24);
  const pinsMesh = new THREE.InstancedMesh(pinGeo, mats.brass, pinCountPerSide * 4);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let i = 0; i < pinCountPerSide; i++) {
    const offset = (i - (pinCountPerSide - 1) * 0.5) * 0.24;
    // North & South
    dummy.position.set(offset, 0.16, -1.4);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    pinsMesh.setMatrixAt(idx++, dummy.matrix);

    dummy.position.set(offset, 0.16, 1.4);
    dummy.updateMatrix();
    pinsMesh.setMatrixAt(idx++, dummy.matrix);

    // West & East
    dummy.position.set(-1.4, 0.16, offset);
    dummy.rotation.set(0, Math.PI / 2, 0);
    dummy.updateMatrix();
    pinsMesh.setMatrixAt(idx++, dummy.matrix);

    dummy.position.set(1.4, 0.16, offset);
    dummy.updateMatrix();
    pinsMesh.setMatrixAt(idx++, dummy.matrix);
  }
  pinsMesh.instanceMatrix.needsUpdate = true;
  pinsMesh.computeBoundingSphere();
  g.add(pinsMesh);

  // Tiny SMD capacitor bank arrays along the substrate shoulders
  const smdGeo = new THREE.BoxGeometry(0.09, 0.045, 0.055);
  const smdMesh = new THREE.InstancedMesh(smdGeo, mats.silver, 24);
  let si = 0;
  for (let k = -2.5; k <= 2.5; k += 1) {
    const p = k * 0.34;
    for (const [x, z, rot] of [
      [p, -1.16, 0],
      [p, 1.16, 0],
      [-1.16, p, Math.PI / 2],
      [1.16, p, Math.PI / 2],
    ]) {
      dummy.position.set(x, 0.32, z);
      dummy.rotation.set(0, rot, 0);
      dummy.updateMatrix();
      smdMesh.setMatrixAt(si++, dummy.matrix);
    }
  }
  smdMesh.instanceMatrix.needsUpdate = true;
  smdMesh.computeBoundingSphere();
  g.add(smdMesh);

  // Stepped socket frame
  const socketCollar = new THREE.Mesh(createBeveledPlate(2.08, 2.08, 0.14, 0.08, 0.025), mats.gunmetal);
  socketCollar.position.y = 0.3;
  addEdgeOutline(socketCollar, mats.edgeSubtle);
  g.add(socketCollar);

  // Machined aluminum IHS heat spreader frame
  const ihsFrame = new THREE.Mesh(createBeveledPlate(1.74, 1.74, 0.16, 0.07, 0.025), mats.silver);
  ihsFrame.position.y = 0.43;
  g.add(ihsFrame);

  // Thin secondary cyan glowing bevel collar right beneath the die cap
  const dieGlow = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.035, 1.52), mats.secondaryGlow);
  dieGlow.position.y = 0.56;
  g.add(dieGlow);

  // Laser-etched dark silicon die top plate (readable typography & traces, NOT blown out!)
  const dieTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 1.42), [
    mats.darkChassis,
    mats.darkChassis,
    mats.cpuDie,
    mats.darkChassis,
    mats.darkChassis,
    mats.darkChassis,
  ]);
  dieTop.position.y = 0.6;
  g.add(dieTop);

  // Corner mounting lugs + Torx bolts
  const lugPositions                     = [
    [-1.42, -1.42],
    [1.42, -1.42],
    [-1.42, 1.42],
    [1.42, 1.42],
  ];
  const boltCoords                             = [];
  lugPositions.forEach(([lx, lz]) => {
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.24, 6), mats.gunmetal);
    lug.position.set(lx, 0.14, lz);
    g.add(lug);
    boltCoords.push([lx, 0.275, lz]);
    // Tiny corner beacon tip
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.08), mats.primaryGlow);
    beacon.position.set(lx * 0.72, 0.5, lz * 0.72);
    g.add(beacon);
  });
  // Extra retention bolts on the socket collar
  for (const [bx, bz] of [
    [-0.9, -0.9],
    [0.9, -0.9],
    [-0.9, 0.9],
    [0.9, 0.9],
  ]) {
    boltCoords.push([bx, 0.455, bz]);
  }
  addInstancedBolts(g, boltCoords, mats.chrome, 0.045, 0.04);

  // Subtle floating precision wireframe gyro ring gently hovering over the core
  const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.012, 8, 48), mats.primaryGlow);
  holoRing.rotation.x = Math.PI / 2;
  holoRing.position.y = 0.88;
  g.add(holoRing);
  hooks.bobTargets.push({ obj: holoRing, baseY: 0.88, amp: 0.06, speed: 1.6, phase: 0 });
  hooks.rotateSlowTargets.push(holoRing);

  return g;
}

/** 2. WORKS: High-Density 8-Rack Data Center + Overhead Cable Bridge + Holo Console */
function buildServerCluster(mats                 , hooks               )              {
  const g = new THREE.Group();

  // Beveled raised platform
  const pad = new THREE.Mesh(createBeveledPlate(4.7, 3.65, 0.16, 0.14, 0.03), mats.matteSlate);
  addEdgeOutline(pad, mats.edgeSubtle);
  g.add(pad);

  // Perforated cooling grate floor aisle between rack rows
  const aisleGrate = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.025, 0.72), mats.grate);
  aisleGrate.position.set(0, 0.165, -0.28);
  g.add(aisleGrate);

  // Recessed side edge LED strips flanking platform
  const sideLedGeo = new THREE.BoxGeometry(3.9, 0.03, 0.035);
  const ledBack = new THREE.Mesh(sideLedGeo, mats.secondaryGlow);
  ledBack.position.set(0, 0.16, -1.68);
  const ledFront = ledBack.clone();
  ledFront.position.z = 1.68;
  g.add(ledBack, ledFront);

  // 8 detailed server racks in 2 offset rows
  const offsets                     = [
    [-1.44, -1.04],
    [-0.48, -1.04],
    [0.48, -1.04],
    [1.44, -1.04],
    [-1.22, 0.42],
    [-0.26, 0.42],
    [0.7, 0.42],
    [1.62, 0.42],
  ];

  const boltPositions                             = [];

  offsets.forEach(([x, z], i) => {
    const h = 1.98 + (i % 2) * 0.24;
    const rackGroup = new THREE.Group();
    rackGroup.position.set(x, 0.16, z);

    // Main cabinet carcass
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, h, 0.74), mats.hull);
    body.position.y = h * 0.5;
    addEdgeOutline(body, mats.edgeSubtle);

    // Front textured server blade bays + micro LEDs
    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(0.64, h - 0.16), mats.serverFront);
    frontFace.position.set(0, h * 0.5, 0.373);

    // Smoked glass front door overlay with metallic handle latch
    const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.66, h - 0.12), mats.glass);
    doorGlass.position.set(0, h * 0.5, 0.39);
    doorGlass.renderOrder = 2;

    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.03), mats.silver);
    latch.position.set(0.27, h * 0.52, 0.405);

    // Brushed vertical corner frame rails
    const railGeo = new THREE.BoxGeometry(0.045, h + 0.02, 0.05);
    for (const sx of [-0.36, 0.36]) {
      for (const sz of [-0.36, 0.36]) {
        const rail = new THREE.Mesh(railGeo, mats.gunmetal);
        rail.position.set(sx, h * 0.5, sz);
        rackGroup.add(rail);
      }
    }

    // Machined roof cap + cooling fan shroud
    const topCap = new THREE.Mesh(createBeveledPlate(0.78, 0.8, 0.08, 0.04, 0.015), mats.silver);
    topCap.position.y = h;
    const fanRing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 16), mats.rubber);
    fanRing.position.y = h + 0.085;
    const fanBlade = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.015, 0.07), mats.brass);
    fanBlade.position.y = h + 0.105;
    const fanBlade2 = fanBlade.clone();
    fanBlade2.rotation.y = Math.PI / 2;
    const fanGroup = new THREE.Group();
    fanGroup.position.set(0, 0, 0);
    fanGroup.add(fanBlade, fanBlade2);
    hooks.spinTargets.push(fanGroup);

    // Small glowing rack index bar at crown
    const crownLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.025, 0.025),
      i % 2 === 0 ? mats.secondaryGlow : mats.primaryGlow,
    );
    crownLed.position.set(0, h + 0.04, 0.41);

    // Vertical riser conduit into overhead tray on rear racks
    if (i < 4) {
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.46, 8), mats.gunmetal);
      riser.position.set(0, h + 0.26, -0.18);
      rackGroup.add(riser);
    }

    rackGroup.add(body, frontFace, doorGlass, latch, topCap, fanRing, fanGroup, crownLed);
    g.add(rackGroup);
    boltPositions.push([x - 0.3, 0.175, z + 0.42], [x + 0.3, 0.175, z + 0.42]);
  });

  addInstancedBolts(g, boltPositions, mats.chrome, 0.03, 0.025);

  // Overhead cable tray ladder spanning the back row
  const trayY = 2.58;
  const trayRail1 = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.045, 0.05), mats.silver);
  trayRail1.position.set(0, trayY, -1.36);
  const trayRail2 = trayRail1.clone();
  trayRail2.position.z = -1.04;
  g.add(trayRail1, trayRail2);
  for (let r = -1.7; r <= 1.7; r += 0.34) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.34), mats.gunmetal);
    rung.position.set(r, trayY - 0.01, -1.2);
    g.add(rung);
  }
  // Glowing fiber trunk resting in the tray
  const fiberTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 3.7, 8), mats.primaryGlow);
  fiberTrunk.rotation.z = Math.PI / 2;
  fiberTrunk.position.set(0, trayY + 0.02, -1.2);
  g.add(fiberTrunk);

  // Twin-stanchion angled Holo Console Kiosk in front
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(-0.78, 0.16, 1.34);

  const kioskBase = new THREE.Mesh(createBeveledPlate(0.92, 0.46, 0.06, 0.06, 0.015), mats.gunmetal);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.12), mats.silver);
  legL.position.set(-0.28, 0.42, 0);
  const legR = legL.clone();
  legR.position.x = 0.28;

  const screenBezel = new THREE.Mesh(createBeveledPlate(0.96, 0.56, 0.06, 0.04, 0.015), mats.hull);
  screenBezel.position.set(0, 0.92, 0.06);
  screenBezel.rotation.x = 0.95;
  addEdgeOutline(screenBezel, mats.edgePrimary);

  const screenFace = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.46), mats.serverConsole);
  screenFace.rotation.x = -Math.PI / 2;
  screenFace.position.set(0, 0.063, 0);
  screenBezel.add(screenFace);

  const keyBar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.03, 0.16), mats.keyboardTop);
  keyBar.position.set(0, 0.72, 0.27);
  keyBar.rotation.x = 0.35;

  consoleGroup.add(kioskBase, legL, legR, screenBezel, keyBar);
  g.add(consoleGroup);

  // Floor cable conduit curving from console to front rack
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.78, 0.2, 1.18),
    new THREE.Vector3(-0.62, 0.2, 0.98),
    new THREE.Vector3(-0.26, 0.2, 0.85),
    new THREE.Vector3(-0.26, 0.26, 0.72),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 18, 0.028, 8, false), mats.brass);
  g.add(cable);

  return g;
}

/** 3. CONTACT: Precision Deep-Space Parabolic Dish Array + Signal Pulses */
function buildDishArray(mats                 , hooks               )              {
  const g = new THREE.Group();

  // Stepped octagonal foundation plinth
  const plinthBot = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.38, 0.2, 8), mats.matteSlate);
  plinthBot.position.y = 0.1;
  addEdgeOutline(plinthBot, mats.edgeSubtle);
  const plinthTop = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.12, 0.2, 16), mats.hull);
  plinthTop.position.y = 0.29;
  addEdgeOutline(plinthTop, mats.edgePrimary);

  // Subtle recessed azimuth glow ring
  const azRing = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.024, 10, 48), mats.secondaryGlow);
  azRing.rotation.x = Math.PI / 2;
  azRing.position.y = 0.4;

  // Instanced anchor bolts around octagonal base
  const bolts                             = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    bolts.push([Math.cos(a) * 1.14, 0.21, Math.sin(a) * 1.14]);
  }
  addInstancedBolts(g, bolts, mats.brass, 0.042, 0.04);

  g.add(plinthBot, plinthTop, azRing);

  // Rotating azimuth assembly
  const azimuthPivot = new THREE.Group();
  azimuthPivot.position.y = 0.39;

  // Ribbed hydraulic turret pedestal
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.48, 24), mats.silver);
  collar.position.y = 0.24;
  azimuthPivot.add(collar);

  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.12), mats.gunmetal);
    rib.position.set(Math.cos(a) * 0.65, 0.24, Math.sin(a) * 0.65);
    rib.rotation.y = -a;
    azimuthPivot.add(rib);
  }

  // Dual-yoke gimbal fork arms supporting elevation axle
  const yokeBase = new THREE.Mesh(createBeveledPlate(1.06, 0.56, 0.18, 0.08, 0.02), mats.hull);
  yokeBase.position.y = 0.48;
  azimuthPivot.add(yokeBase);

  for (const sx of [-0.42, 0.42]) {
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.76, 0.36), mats.gunmetal);
    fork.position.set(sx, 0.96, 0);
    addEdgeOutline(fork, mats.edgeSubtle);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 16), mats.brass);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(sx, 1.24, 0);
    azimuthPivot.add(fork, hub);
  }

  // Elevation hydraulic piston rods
  for (const sx of [-0.26, 0.26]) {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.48, 10), mats.darkChassis);
    cyl.position.set(sx, 0.88, 0.22);
    cyl.rotation.x = 0.32;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.42, 10), mats.chrome);
    rod.position.set(sx, 1.12, 0.29);
    rod.rotation.x = 0.32;
    azimuthPivot.add(cyl, rod);
  }

  // Sculpted Parabolic Dish Head (LatheGeometry true parabola!)
  const dishPivot = new THREE.Group();
  dishPivot.position.set(0, 1.24, 0);
  dishPivot.rotation.set(0.68, -0.25, 0.14);

  const parabolaPts                  = [];
  const R = 1.44;
  const depth = 0.56;
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const r = t * R;
    const y = t * t * depth;
    parabolaPts.push(new THREE.Vector2(r, y));
  }
  // Outer thick edge profile back down for solid watertight bowl
  for (let i = 18; i >= 0; i--) {
    const t = i / 18;
    const r = t * R;
    const y = t * t * depth - 0.065;
    parabolaPts.push(new THREE.Vector2(r, y));
  }
  const bowlGeo = new THREE.LatheGeometry(parabolaPts, 36);
  const bowl = new THREE.Mesh(bowlGeo, mats.hull);
  dishPivot.add(bowl);

  // Rolled metallic rim flange
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.048, 12, 48), mats.silver);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = depth - 0.02;
  dishPivot.add(rim);

  // Thin crisp secondary glowing perimeter ring inside rim
  const rimLed = new THREE.Mesh(new THREE.TorusGeometry(R - 0.09, 0.015, 8, 48), mats.secondaryGlow);
  rimLed.rotation.x = Math.PI / 2;
  rimLed.position.y = depth - 0.05;
  dishPivot.add(rimLed);

  // 8 rear structural radial ribs + under-bowl wireframe space-frame truss ring
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.08, R * 0.92), mats.gunmetal);
    rib.position.set(Math.cos(a) * R * 0.45, 0.14, Math.sin(a) * R * 0.45);
    rib.rotation.y = -a + Math.PI / 2;
    rib.rotation.x = 0.34;
    dishPivot.add(rib);
  }
  const trussRing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 0.62, 0.28, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#7a96b3',
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    }),
  );
  trussRing.position.y = 0.04;
  dishPivot.add(trussRing);

  // 4 sculpted metallic feed lobes at center + 4 angled solar/RF collector panels
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const lobe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.34), mats.silver);
    lobe.position.set(Math.cos(a) * 0.34, 0.12, Math.sin(a) * 0.34);
    lobe.rotation.y = -a + Math.PI / 2;
    dishPivot.add(lobe);

    const a2 = (i * Math.PI) / 2;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.34), mats.dishPanel);
    panel.position.set(Math.cos(a2) * 0.78, 0.24, Math.sin(a2) * 0.78);
    panel.lookAt(0, 1.35, 0);
    dishPivot.add(panel);
  }

  // Quadripod feedhorn struts converging on Cassegrain sub-reflector & RF beacon
  const focalY = 1.48;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const start = new THREE.Vector3(Math.cos(a) * (R * 0.8), 0.34, Math.sin(a) * (R * 0.8));
    const end = new THREE.Vector3(Math.cos(a) * 0.14, focalY - 0.06, Math.sin(a) * 0.14);
    const strutCurve = new THREE.LineCurve3(start, end);
    const strut = new THREE.Mesh(new THREE.TubeGeometry(strutCurve, 4, 0.024, 6, false), mats.silver);
    dishPivot.add(strut);
  }

  const subReflector = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.1, 0.18, 16), mats.silver);
  subReflector.position.y = focalY;
  const beaconTip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), mats.secondaryGlow);
  beaconTip.position.y = focalY + 0.14;
  const centerCone = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.2, 0.32, 16), mats.gunmetal);
  centerCone.position.y = 0.16;
  dishPivot.add(subReflector, beaconTip, centerCone);

  // Subtle expanding RF signal rings rising from the focal beacon
  for (let i = 0; i < 2; i++) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const sigRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.22, 32), ringMat);
    sigRing.rotation.x = Math.PI / 2;
    sigRing.position.y = focalY + 0.25;
    dishPivot.add(sigRing);
    hooks.signalRings.push({ mesh: sigRing, mat: ringMat, phase: i * 0.5 });
  }

  azimuthPivot.add(dishPivot);
  g.add(azimuthPivot);
  hooks.turretSwing = { obj: azimuthPivot, baseY: -0.25 };

  return g;
}

/** 4. RESUME: Maintenance Bay + Tower PC + Open Double-Door Server Cabinet + Kneeling Tech */
function buildWorkstation(mats                 , hooks               )              {
  const g = new THREE.Group();

  // Beveled diamond-plate deck
  const deck = new THREE.Mesh(createBeveledPlate(3.65, 2.85, 0.12, 0.14, 0.025), mats.diamondFloor);
  addEdgeOutline(deck, mats.edgeSubtle);
  g.add(deck);

  // Retro-futuristic brushed silver tower PC
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-1.05, 0.12, 0.36);

  const towerBody = new THREE.Mesh(createBeveledPlate(0.82, 1.48, 1.18, 0.06, 0.025), mats.silver);
  addEdgeOutline(towerBody, mats.edgeSubtle);
  const frontBezel = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.06, 0.06), mats.hull);
  frontBezel.position.set(0, 0.58, 0.74);
  // Front optical drive bays & intake louver grille
  for (let i = 0; i < 3; i++) {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.04), mats.darkChassis);
    bay.position.set(0, 0.88 - i * 0.14, 0.77);
    towerGroup.add(bay);
  }
  for (let v = 0; v < 5; v++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.03, 0.03), mats.gunmetal);
    slat.position.set(0, 0.42 - v * 0.065, 0.77);
    towerGroup.add(slat);
  }
  const pwrBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), mats.primaryGlow);
  pwrBtn.rotation.x = Math.PI / 2;
  pwrBtn.position.set(0.24, 1.01, 0.775);
  // Side smoked acrylic window revealing glowing GPU bar inside
  const innerGpu = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.65), mats.secondaryGlow);
  innerGpu.position.set(-0.36, 0.54, 0.1);
  const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.68), mats.glass);
  sideWin.rotation.y = -Math.PI / 2;
  sideWin.position.set(-0.42, 0.6, 0.06);
  towerGroup.add(towerBody, frontBezel, pwrBtn, innerGpu, sideWin);

  // Articulated monitor mounted atop tower
  const monPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.34, 10), mats.gunmetal);
  monPost.position.set(0, 1.32, -0.1);
  const monBezel = new THREE.Mesh(createBeveledPlate(0.92, 0.58, 0.055, 0.03, 0.012), mats.hull);
  monBezel.position.set(0.06, 1.66, 0.06);
  monBezel.rotation.set(Math.PI / 2 - 0.12, 0.42, 0);
  addEdgeOutline(monBezel, mats.edgePrimary);
  const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.48), mats.resumeScreen);
  monScreen.position.set(0.08, 1.67, 0.09);
  monScreen.rotation.set(-0.12, 0.42, 0);
  towerGroup.add(monPost, monBezel, monScreen);
  g.add(towerGroup);

  // Recessed glowing floor diagnostic hatch with cross-grating
  const hatchFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.96), mats.gunmetal);
  hatchFrame.position.set(-0.18, 0.13, 0.72);
  const hatchGlow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.03, 0.76), mats.secondaryGlow);
  hatchGlow.position.set(-0.18, 0.145, 0.72);
  const hatchBar1 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.025, 0.05), mats.hull);
  hatchBar1.position.set(-0.18, 0.165, 0.72);
  const hatchBar2 = hatchBar1.clone();
  hatchBar2.rotation.y = Math.PI / 2;
  g.add(hatchFrame, hatchGlow, hatchBar1, hatchBar2);

  // Tall open double-door server cabinet with detailed interior blades
  const cabGroup = new THREE.Group();
  cabGroup.position.set(0.42, 0.12, -0.48);

  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.26, 0.92), mats.hull);
  cabBack.position.set(0, 1.13, 0);
  addEdgeOutline(cabBack, mats.edgeSubtle);
  const cabCrown = new THREE.Mesh(createBeveledPlate(1.32, 1.0, 0.09, 0.04, 0.015), mats.silver);
  cabCrown.position.y = 2.26;
  const internalRack = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 2.02), mats.serverFront);
  internalRack.position.set(0, 1.12, 0.464);

  // Diagnostic card sticking slightly out + status bar
  const diagCard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.36), mats.silver);
  diagCard.position.set(-0.12, 1.44, 0.54);
  const diagLed = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.02), mats.primaryGlow);
  diagLed.position.set(-0.12, 1.44, 0.725);

  // Coiled internal ribbon cables
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.32, 1.82, 0.48),
    new THREE.Vector3(-0.46, 1.54, 0.62),
    new THREE.Vector3(-0.28, 1.24, 0.52),
  ]);
  const ribbon = new THREE.Mesh(new THREE.TubeGeometry(ribbonCurve, 16, 0.022, 6, false), mats.brass);

  // Hinged double doors swung realistically open
  const doorPivotTop = new THREE.Group();
  doorPivotTop.position.set(0.62, 1.66, 0.46);
  doorPivotTop.rotation.y = -0.82;
  const doorTop = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.0, 0.055), mats.silver);
  doorTop.position.set(0.56, 0, 0);
  addEdgeOutline(doorTop, mats.edgeSubtle);
  const ventTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.72, 0.07), mats.grate);
  ventTop.position.set(0.56, 0, 0);
  doorPivotTop.add(doorTop, ventTop);

  const doorPivotBot = new THREE.Group();
  doorPivotBot.position.set(0.62, 0.6, 0.46);
  doorPivotBot.rotation.y = -1.18;
  const doorBot = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.98, 0.055), mats.silver);
  doorBot.position.set(0.56, 0, 0);
  addEdgeOutline(doorBot, mats.edgeSubtle);
  const ventBot = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.68, 0.07), mats.grate);
  ventBot.position.set(0.56, 0, 0);
  doorPivotBot.add(doorBot, ventBot);

  cabGroup.add(cabBack, cabCrown, internalRack, diagCard, diagLed, ribbon, doorPivotTop, doorPivotBot);
  g.add(cabGroup);

  // Portable ruggedized tool case on floor
  const toolCase = new THREE.Mesh(createBeveledPlate(0.56, 0.34, 0.22, 0.04, 0.015), mats.gunmetal);
  toolCase.position.set(1.24, 0.12, 0.92);
  toolCase.rotation.y = -0.35;
  const caseLatch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.04), mats.brass);
  caseLatch.position.set(1.19, 0.24, 1.08);
  caseLatch.rotation.y = -0.35;
  g.add(toolCase, caseLatch);

  // Sculpted kneeling technician inspecting the cabinet with a glowing tablet
  const tech = buildTechnicianFigure(mats, true, true);
  tech.position.set(0.42, 0.12, 0.62);
  tech.rotation.y = Math.PI - 0.18;
  g.add(tech);
  hooks.bobTargets.push({ obj: diagLed, baseY: 1.44, amp: 0.0, speed: 1, phase: 0 });

  return g;
}

/** 5. ABOUT ME: Architectural Studio Desk + Dual Monitors + Ergonomic Chair + Lamp */
function buildDevDesk(mats                 , _hooks               )              {
  const g = new THREE.Group();

  // Beveled floor mat with brass border trim
  const matBase = new THREE.Mesh(createBeveledPlate(3.05, 2.4, 0.07, 0.14, 0.02), mats.matteSlate);
  addEdgeOutline(matBase, mats.edgePrimary);
  g.add(matBase);

  // Low-profile architectural acoustic slat wall along back edge
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.05, 0.06), mats.hull);
  backPanel.position.set(0, 0.59, -0.96);
  g.add(backPanel);
  for (let i = -9; i <= 9; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.98, 0.04), mats.warmWood);
    slat.position.set(i * 0.115, 0.59, -0.915);
    g.add(slat);
  }

  // Cantilevered steel Z-frame desk + warm walnut top slab
  const deskY = 0.84;
  const topSlab = new THREE.Mesh(createBeveledPlate(2.15, 0.98, 0.08, 0.05, 0.015), mats.warmWood);
  topSlab.position.set(0, deskY, -0.26);
  g.add(topSlab);

  for (const sx of [-0.92, 0.92]) {
    const legCol = new THREE.Mesh(new THREE.BoxGeometry(0.075, deskY, 0.09), mats.gunmetal);
    legCol.position.set(sx, deskY * 0.5, -0.26);
    const footBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.82), mats.silver);
    footBar.position.set(sx, 0.095, -0.26);
    g.add(legCol, footBar);
  }
  // Under-desk cable crossbar
  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.06, 0.06), mats.hull);
  crossBar.position.set(0, 0.62, -0.54);
  g.add(crossBar);

  // Rolling 3-drawer pedestal cabinet under right edge
  const drawers = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.62), mats.darkChassis);
  drawers.position.set(0.68, 0.39, -0.28);
  for (let d = 0; d < 3; d++) {
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.03), mats.brass);
    pull.position.set(0.68, 0.54 - d * 0.16, 0.035);
    g.add(pull);
  }
  g.add(drawers);

  // Gas-spring monitor arm + wide primary IDE display
  const armBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.42, 12), mats.silver);
  armBase.position.set(-0.08, deskY + 0.25, -0.58);
  const mainFrame = new THREE.Mesh(createBeveledPlate(1.18, 0.6, 0.045, 0.03, 0.01), mats.hull);
  mainFrame.position.set(-0.06, deskY + 0.52, -0.46);
  mainFrame.rotation.x = Math.PI / 2;
  addEdgeOutline(mainFrame, mats.edgeSubtle);
  const mainScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.51), mats.ideScreen);
  mainScreen.position.set(-0.06, deskY + 0.52, -0.411);

  // Secondary vertical portrait reference monitor
  const subFrame = new THREE.Mesh(createBeveledPlate(0.42, 0.64, 0.04, 0.025, 0.01), mats.hull);
  subFrame.position.set(0.72, deskY + 0.5, -0.34);
  subFrame.rotation.set(Math.PI / 2, -0.38, 0);
  const subScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.55), mats.resumeScreen);
  subScreen.rotation.x = -Math.PI / 2;
  subScreen.position.set(0, 0.043, 0);
  subFrame.add(subScreen);

  // Stitched desk mat, mechanical keyboard & mouse
  const deskPad = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.01, 0.36), mats.rubber);
  deskPad.position.set(-0.08, deskY + 0.085, -0.02);
  const kbBody = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.032, 0.2), mats.silver);
  kbBody.position.set(-0.14, deskY + 0.1, -0.02);
  const kbKeys = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.17), mats.keyboardTop);
  kbKeys.rotation.x = -Math.PI / 2;
  kbKeys.position.set(-0.14, deskY + 0.118, -0.02);
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), mats.gunmetal);
  mouse.scale.set(0.85, 0.52, 1.35);
  mouse.position.set(0.26, deskY + 0.1, 0.0);

  // Studio monitor speakers flanking main display
  for (const sx of [-0.82, 0.26]) {
    if (sx === 0.26) continue;
    const spk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.2), mats.hull);
    spk.position.set(sx, deskY + 0.22, -0.44);
    spk.rotation.y = 0.24;
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.03, 14), mats.brass);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, -0.03, 0.1);
    spk.add(cone);
    g.add(spk);
  }

  // Architect desk lamp with warm glowing bulb head
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.04, 16), mats.gunmetal);
  lampBase.position.set(-0.84, deskY + 0.1, 0.02);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 8), mats.brass);
  lampStem.position.set(-0.84, deskY + 0.31, 0.02);
  lampStem.rotation.z = -0.25;
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.14, 14), mats.hull);
  lampShade.position.set(-0.74, deskY + 0.5, 0.02);
  lampShade.rotation.z = 0.55;
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), mats.subtleWhiteGlow);
  lampBulb.position.set(-0.71, deskY + 0.45, 0.02);

  // Coffee mug + potted geometric succulent
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.1, 14), mats.silver);
  mug.position.set(0.46, deskY + 0.13, 0.05);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.11, 8), mats.matteSlate);
  pot.position.set(0.88, deskY + 0.135, 0.02);
  const plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), new THREE.MeshStandardMaterial({ color: '#3b7a57', roughness: 0.78 }));
  plant.position.set(0.88, deskY + 0.24, 0.02);

  // Ergonomic mesh office chair (5-star caster base, gas lift, seat, armrests, backrest, headrest)
  const chair = new THREE.Group();
  chair.position.set(-0.08, 0.07, 0.54);
  const gasLift = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.38, 12), mats.chrome);
  gasLift.position.y = 0.22;
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.045), mats.silver);
    spoke.position.set(Math.cos(a) * 0.16, 0.06, Math.sin(a) * 0.16);
    spoke.rotation.y = -a;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), mats.rubber);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(Math.cos(a) * 0.3, 0.03, Math.sin(a) * 0.3);
    chair.add(spoke, wheel);
  }
  const seat = new THREE.Mesh(createBeveledPlate(0.54, 0.5, 0.09, 0.08, 0.02), mats.rubber);
  seat.position.y = 0.42;
  const backFrame = new THREE.Mesh(createBeveledPlate(0.48, 0.58, 0.055, 0.08, 0.015), mats.gunmetal);
  backFrame.position.set(0, 0.78, 0.24);
  backFrame.rotation.x = Math.PI / 2 - 0.12;
  const headrest = new THREE.Mesh(createBeveledPlate(0.28, 0.14, 0.05, 0.04, 0.012), mats.rubber);
  headrest.position.set(0, 1.15, 0.28);
  headrest.rotation.x = Math.PI / 2 - 0.12;
  for (const ax of [-0.29, 0.29]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.04), mats.silver);
    post.position.set(ax, 0.54, 0.04);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.28), mats.rubber);
    pad.position.set(ax, 0.65, 0.02);
    chair.add(post, pad);
  }
  chair.add(gasLift, seat, backFrame, headrest);
  chair.rotation.y = 0.22;

  g.add(
    armBase,
    mainFrame,
    mainScreen,
    subFrame,
    deskPad,
    kbBody,
    kbKeys,
    mouse,
    lampBase,
    lampStem,
    lampShade,
    lampBulb,
    mug,
    pot,
    plant,
    chair,
  );

  return g;
}

/** 6. SKILLS: 6-Axis Precision Industrial Robotic Arm + Layered Holo Cube + Pendant */
function buildRoboticArm(mats                 , hooks               )              {
  const g = new THREE.Group();

  // Heavy beveled turntable base with calibrated degree-tick dial top
  const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(1.76, 1.88, 0.14, 48), mats.hull);
  outerRim.position.y = 0.07;
  addEdgeOutline(outerRim, mats.edgeSubtle);
  const dialPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.6, 0.06, 48), [
    mats.gunmetal,
    mats.turntableDial,
    mats.hull,
  ]);
  dialPlate.position.y = 0.15;

  // Crisp subtle glowing ring channel (not blown out!)
  const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.022, 10, 64), mats.secondaryGlow);
  ringGlow.rotation.x = Math.PI / 2;
  ringGlow.position.y = 0.165;

  // Instanced perimeter clamping lugs & bolts
  const bolts                             = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    bolts.push([Math.cos(a) * 1.48, 0.19, Math.sin(a) * 1.48]);
  }
  addInstancedBolts(g, bolts, mats.brass, 0.04, 0.035);
  g.add(outerRim, dialPlate, ringGlow);

  // Turret base assembly
  const baseHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.78, 0.56, 28), mats.hull);
  baseHousing.position.set(-0.32, 0.46, -0.18);
  const turretFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.12, 24), mats.brass);
  turretFlange.position.set(-0.32, 0.76, -0.18);
  const shoulderMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.72, 20), mats.silver);
  shoulderMotor.rotation.x = Math.PI / 2;
  shoulderMotor.position.set(-0.32, 0.94, -0.18);

  // Twin chrome hydraulic actuator cylinders at shoulder
  for (const sz of [-0.46, 0.1]) {
    const hCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.58, 12), mats.gunmetal);
    hCyl.position.set(-0.62, 1.06, sz);
    hCyl.rotation.z = 0.52;
    const hRod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.54, 10), mats.chrome);
    hRod.position.set(-0.46, 1.32, sz);
    hRod.rotation.z = 0.52;
    g.add(hCyl, hRod);
  }

  // Sculpted lower boom arm (ExtrudeGeometry tapered profile)
  const boomShape = new THREE.Shape();
  boomShape.moveTo(-0.22, 0);
  boomShape.lineTo(0.22, 0);
  boomShape.lineTo(0.16, 1.24);
  boomShape.lineTo(-0.16, 1.24);
  boomShape.closePath();
  const boomGeo = new THREE.ExtrudeGeometry(boomShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 2,
  });
  boomGeo.translate(0, 0, -0.14);
  const boom = new THREE.Mesh(boomGeo, mats.hull);
  boom.position.set(-0.32, 0.92, -0.18);
  boom.rotation.z = -0.22;
  addEdgeOutline(boom, mats.edgePrimary);

  // Dual-motor elbow housing with brass accent ring
  const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.46, 20), mats.silver);
  elbow.rotation.x = Math.PI / 2;
  elbow.position.set(-0.04, 2.08, -0.18);
  const elbowRing = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.025, 10, 24), mats.brass);
  elbowRing.position.set(-0.04, 2.08, 0.05);

  // Twin-rail forearm reaching diagonally toward the holographic core cube
  const forearmGroup = new THREE.Group();
  forearmGroup.position.set(-0.04, 2.08, -0.18);
  forearmGroup.rotation.y = -0.44;
  forearmGroup.rotation.z = -0.12;

  const railTop = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.12, 0.24), mats.gunmetal);
  railTop.position.set(0.56, 0.06, 0);
  addEdgeOutline(railTop, mats.edgeSubtle);
  const railBot = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.18), mats.silver);
  railBot.position.set(0.52, -0.09, 0);

  // Rotary wrist flange + 3-finger servo gripper
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.22, 18), mats.silver);
  wrist.rotation.z = Math.PI / 2;
  wrist.position.set(1.16, 0, 0);
  const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 24), mats.primaryGlow);
  wristRing.rotation.y = Math.PI / 2;
  wristRing.position.set(1.26, 0, 0);

  for (let f = 0; f < 3; f++) {
    const fa = (f * Math.PI * 2) / 3 + 0.3;
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.06), mats.brass);
    finger.position.set(1.38, Math.sin(fa) * 0.22, Math.cos(fa) * 0.22);
    finger.rotation.z = -Math.sin(fa) * 0.25;
    finger.rotation.y = Math.cos(fa) * 0.2;
    forearmGroup.add(finger);
  }

  forearmGroup.add(railTop, railBot, wrist, wristRing);

  // Braided hydraulic cable loops (TubeGeometry) arching gracefully between joints
  const hoseCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.82, -0.06),
    new THREE.Vector3(-0.76, 1.56, -0.04),
    new THREE.Vector3(-0.32, 2.26, -0.1),
    new THREE.Vector3(0.32, 2.18, 0.0),
  ]);
  const hose1 = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve1, 24, 0.028, 8, false), mats.rubber);
  const hoseCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.52, 0.82, -0.32),
    new THREE.Vector3(-0.7, 1.52, -0.36),
    new THREE.Vector3(-0.28, 2.16, -0.34),
    new THREE.Vector3(0.28, 2.08, -0.18),
  ]);
  const hose2 = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve2, 24, 0.024, 8, false), mats.brass);

  // LAYERED HOLOGRAPHIC PRECISION CORE CUBE (no blown-out white blob!)
  const holoCubeGroup = new THREE.Group();
  holoCubeGroup.position.set(1.32, 1.72, 0.44);

  // Outer anodized chamfered frame wireframe
  const outerBoxGeo = new THREE.BoxGeometry(0.84, 0.84, 0.84);
  const outerEdges = new THREE.EdgesGeometry(outerBoxGeo);
  const outerCage = new THREE.LineSegments(
    outerEdges,
    new THREE.LineBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.92 }),
  );
  // Dark smoked glass housing so internal core pops clearly
  const cubeGlass = new THREE.Mesh(outerBoxGeo, mats.glass);
  cubeGlass.renderOrder = 3;

  // Metallic corner brackets on all 8 vertices of the cube
  const cornerGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  const corners = new THREE.InstancedMesh(cornerGeo, mats.brass, 8);
  const dummy = new THREE.Object3D();
  let ci = 0;
  for (const cx of [-0.38, 0.38]) {
    for (const cy of [-0.38, 0.38]) {
      for (const cz of [-0.38, 0.38]) {
        dummy.position.set(cx, cy, cz);
        dummy.updateMatrix();
        corners.setMatrixAt(ci++, dummy.matrix);
      }
    }
  }
  corners.instanceMatrix.needsUpdate = true;
  corners.computeBoundingSphere();

  // Inner counter-rotating octahedron energy crystal
  const innerCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.secondaryGlow);
  const innerFrame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.38, 0)),
    new THREE.LineBasicMaterial({ color: '#f0b95e' }),
  );
  holoCubeGroup.add(cubeGlass, outerCage, corners, innerCrystal, innerFrame);
  hooks.spinTargets.push(holoCubeGroup);
  hooks.counterSpinTargets.push(innerCrystal);
  hooks.bobTargets.push({ obj: holoCubeGroup, baseY: 1.72, amp: 0.06, speed: 2.0, phase: 0.8 });

  // Angled Operator Control Pendant Tablet on swivel arm
  const pendantPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.42, 12), mats.gunmetal);
  pendantPost.position.set(0.82, 0.36, 0.72);
  const pendantFrame = new THREE.Mesh(createBeveledPlate(1.28, 0.96, 0.08, 0.06, 0.015), mats.hull);
  pendantFrame.position.set(1.06, 0.62, 1.02);
  pendantFrame.rotation.set(0.55, -0.52, 0.25);
  addEdgeOutline(pendantFrame, mats.edgePrimary);
  const pendantScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.82), mats.skillsPendant);
  pendantScreen.rotation.x = -Math.PI / 2;
  pendantScreen.position.y = 0.082;
  pendantFrame.add(pendantScreen);

  g.add(
    baseHousing,
    turretFlange,
    shoulderMotor,
    boom,
    elbow,
    elbowRing,
    forearmGroup,
    hose1,
    hose2,
    holoCubeGroup,
    pendantPost,
    pendantFrame,
  );
  return g;
}

/** 7. EXPERIENCE: Tactical World-Map Holo Console + Floating Hub Arcs + Operator */
function buildHoloMapConsole(mats                 , hooks               )              {
  const g = new THREE.Group();

  // Stepped octagonal base pad
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.04, 0.1, 8), mats.matteSlate);
  pad.position.y = 0.05;
  addEdgeOutline(pad, mats.edgeSubtle);
  g.add(pad);

  // Sculpted dual A-frame angled legs + leveling feet + cross-brace
  for (const sx of [-0.88, 0.88]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.12, 0.2), mats.silver);
    leg.position.set(sx, 0.6, 0.16);
    leg.rotation.x = 0.22;
    const rearStrut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.92, 0.12), mats.gunmetal);
    rearStrut.position.set(sx, 0.52, -0.32);
    rearStrut.rotation.x = -0.38;
    const foot = new THREE.Mesh(createBeveledPlate(0.28, 1.05, 0.075, 0.04, 0.015), mats.silver);
    foot.position.set(sx, 0.1, 0.02);
    g.add(leg, rearStrut, foot);
  }
  const crossBrace = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.76, 12), mats.gunmetal);
  crossBrace.rotation.z = Math.PI / 2;
  crossBrace.position.set(0, 0.48, -0.05);
  g.add(crossBrace);

  // Angled beveled tactical map table group
  const tablePivot = new THREE.Group();
  tablePivot.position.set(0, 1.24, 0.02);
  tablePivot.rotation.x = 0.52;

  const chassis = new THREE.Mesh(createBeveledPlate(2.74, 1.66, 0.14, 0.08, 0.025), mats.hull);
  addEdgeOutline(chassis, mats.edgePrimary);

  const mapFace = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 1.24), mats.worldMap);
  mapFace.rotation.x = -Math.PI / 2;
  mapFace.position.set(0, 0.144, -0.06);

  // Subtle smoked glass map cover
  const mapGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 1.28), mats.glass);
  mapGlass.rotation.x = -Math.PI / 2;
  mapGlass.position.set(0, 0.165, -0.06);
  mapGlass.renderOrder = 2;

  // Front wrist-rest control strip with illuminated buttons
  const wristBar = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.06, 0.18), mats.darkChassis);
  wristBar.position.set(0, 0.145, 0.68);
  for (let i = -3; i <= 3; i++) {
    const key = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.03, 0.07),
      i === 0 ? mats.primaryGlow : mats.secondaryGlow,
    );
    key.position.set(i * 0.24, 0.18, 0.68);
    tablePivot.add(key);
  }

  // Subtle 3D floating holographic arcs rising gently above the map hubs!
  const arcPairs                                     = [
    [-0.82, -0.22, -0.02, -0.24],
    [-0.02, -0.24, 0.52, -0.04],
    [0.52, -0.04, 0.88, 0.18],
  ];
  arcPairs.forEach(([x1, z1, x2, z2]) => {
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x1, 0.17, z1),
      new THREE.Vector3(mx, 0.56, mz - 0.1),
      new THREE.Vector3(x2, 0.17, z2),
    );
    const arcMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.011, 6, false), mats.primaryGlow);
    tablePivot.add(arcMesh);
  });

  // 3D floating pin markers at key hubs
  const pinCoords                     = [
    [-0.82, -0.22],
    [-0.02, -0.24],
    [0.52, -0.04],
    [0.88, 0.18],
  ];
  pinCoords.forEach(([px, pz], idx) => {
    const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), mats.primaryGlow);
    pin.position.set(px, 0.25, pz);
    tablePivot.add(pin);
    hooks.bobTargets.push({ obj: pin, baseY: 0.25, amp: 0.04, speed: 2.2, phase: idx * 0.9 });
  });

  // Crown readout bar (sleek, NOT blown out!)
  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.14, 0.1), mats.silver);
  headerBar.position.set(0, 0.26, -0.88);
  const headerLed = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.03), mats.secondaryGlow);
  headerLed.position.set(0, 0.26, -0.82);

  tablePivot.add(chassis, mapFace, mapGlass, wristBar, headerBar, headerLed);
  g.add(tablePivot);

  // Standing sculpted operator interacting with the console
  const operator = buildTechnicianFigure(mats, false, false);
  operator.position.set(-0.26, 0.1, 1.02);
  operator.rotation.y = Math.PI - 0.18;
  g.add(operator);

  return g;
}

/** 8. CERTIFICATES: Glass Monolith Credential Vault + Floating Hex Seals */
function buildCertArchive(mats                 , hooks               )              {
  const g = new THREE.Group();

  // Stepped obsidian dais with brass trim inlay
  const daisBot = new THREE.Mesh(createBeveledPlate(2.86, 1.54, 0.14, 0.14, 0.03), mats.matteSlate);
  addEdgeOutline(daisBot, mats.edgeSubtle);
  const daisTop = new THREE.Mesh(createBeveledPlate(2.58, 1.24, 0.1, 0.1, 0.02), mats.hull);
  daisTop.position.y = 0.14;
  addEdgeOutline(daisTop, mats.edgePrimary);
  g.add(daisBot, daisTop);

  // 3 distinct angled credential display monoliths
  const xs = [-0.82, 0, 0.82];
  xs.forEach((x, idx) => {
    const monGroup = new THREE.Group();
    monGroup.position.set(x, 0.24, 0);

    // Subtle upward floor uplight strip
    const uplight = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.022, 0.07),
      idx === 1 ? mats.secondaryGlow : mats.primaryGlow,
    );
    uplight.position.set(0, 0.012, 0.22);

    // Brushed rear stanchion cradle
    const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.22), mats.gunmetal);
    cradle.position.set(0, 0.17, -0.06);

    // Angled display frame
    const frameGroup = new THREE.Group();
    frameGroup.position.set(0, 0.72, 0.0);
    frameGroup.rotation.x = -0.14;

    const frame = new THREE.Mesh(createBeveledPlate(0.68, 1.04, 0.09, 0.04, 0.018), mats.silver);
    frame.rotation.x = Math.PI / 2;
    frame.position.z = -0.045;
    addEdgeOutline(frame, mats.edgeSubtle);

    // Crisp distinct certificate plaque artwork
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.9), mats.certMaterials[idx]);
    plaque.position.z = 0.048;

    // Protective smoked glass front sheet
    const glassCover = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.94), mats.glass);
    glassCover.position.z = 0.065;
    glassCover.renderOrder = 2;

    frameGroup.add(frame, plaque, glassCover);

    // Floating rotating hexagonal credential seal above each monolith
    const hexRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.016, 6, 6),
      idx === 1 ? mats.secondaryGlow : mats.primaryGlow,
    );
    hexRing.position.set(0, 1.48, 0);
    const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), mats.subtleWhiteGlow);
    hexRing.add(coreGem);

    hooks.spinTargets.push(hexRing);
    hooks.bobTargets.push({ obj: hexRing, baseY: 1.48, amp: 0.06, speed: 1.9, phase: idx * 1.1 });

    monGroup.add(uplight, cradle, frameGroup, hexRing);
    g.add(monGroup);
  });

  return g;
}

export function buildNodeModel(
  builderId               ,
  mats                 ,
  hooks               ,
)              {
  switch (builderId) {
    case 'core':
      return buildCoreChip(mats, hooks);
    case 'servers':
      return buildServerCluster(mats, hooks);
    case 'dish':
      return buildDishArray(mats, hooks);
    case 'station':
      return buildWorkstation(mats, hooks);
    case 'devdesk':
      return buildDevDesk(mats, hooks);
    case 'arm':
      return buildRoboticArm(mats, hooks);
    case 'holomap':
      return buildHoloMapConsole(mats, hooks);
    case 'certs':
      return buildCertArchive(mats, hooks);
  }
}

export function buildOrthogonalTracePoints(
  targetPos                          ,
  laneOffset = 0,
)                  {
  const [tx, , tz] = targetPos;
  const y = 0.022;
  const absX = Math.abs(tx);
  const absZ = Math.abs(tz);
  const signX = Math.sign(tx) || 1;
  const signZ = Math.sign(tz) || 1;

  if (absX < 0.6) {
    return [
      new THREE.Vector3(0, y, -1.62),
      new THREE.Vector3(laneOffset, y, -3.5),
      new THREE.Vector3(laneOffset, y, tz + 1.8),
      new THREE.Vector3(tx, y, tz),
    ];
  }
  if (absZ < 0.6) {
    return [
      new THREE.Vector3(1.62 * signX, y, 0),
      new THREE.Vector3(tx * 0.52, y, laneOffset),
      new THREE.Vector3(tx - 1.7 * signX, y, laneOffset),
      new THREE.Vector3(tx, y, tz),
    ];
  }

  const elbowX = tx * 0.54 + laneOffset * 0.3;
  const elbowZ = tz * 0.66 + laneOffset * 0.24;
  return [
    new THREE.Vector3(1.52 * signX, y, 1.52 * signZ),
    new THREE.Vector3(elbowX, y, 1.52 * signZ),
    new THREE.Vector3(elbowX, y, elbowZ),
    new THREE.Vector3(tx, y, elbowZ),
    new THREE.Vector3(tx, y, tz),
  ];
}

                                
                   
                                                                                        
 

export function buildPolylineCurve(points                 )                {
  const segments                                                                                           = [];
  let totalLen = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const len = a.distanceTo(b);
    const dir = new THREE.Vector3().subVectors(b, a).normalize();
    segments.push({ a, b, dir, start: totalLen, len });
    totalLen += len;
  }
  return {
    totalLen,
    getPointAndTangent(u, outPos, outTan) {
      const target = Math.max(0, Math.min(1, u)) * totalLen;
      for (const seg of segments) {
        if (target <= seg.start + seg.len || seg === segments[segments.length - 1]) {
          const t = seg.len > 0 ? (target - seg.start) / seg.len : 0;
          outPos.lerpVectors(seg.a, seg.b, t);
          outTan.copy(seg.dir);
          return;
        }
      }
      outPos.copy(points[points.length - 1]);
      outTan.set(1, 0, 0);
    },
  };
}

/** Builds a real 3D raised PCB bus trace with dark insulated channel & solder vias */
export function buildTraceAssembly(
  points                 ,
  mats                 ,
  isSecondary = false,
)                                                               {
  const group = new THREE.Group();
  const traceMat = (isSecondary ? mats.secondaryGlow : mats.primaryGlow).clone();
  traceMat.emissiveIntensity = 0.85;

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const len = a.distanceTo(b);
    if (len < 0.01) continue;
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const angle = Math.atan2(b.x - a.x, b.z - a.z);

    // Dark recessed channel bed
    const bed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, len + 0.12), mats.matteSlate);
    bed.position.set(mid.x, 0.008, mid.z);
    bed.rotation.y = angle;
    group.add(bed);

    // Crisp raised glowing copper/bus ribbon
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, len), traceMat);
    ribbon.position.set(mid.x, 0.016, mid.z);
    ribbon.rotation.y = angle;
    group.add(ribbon);
  }

  // Brass solder via rings at every interior miter bend
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const viaOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.024, 16), mats.brass);
    viaOuter.position.set(p.x, 0.013, p.z);
    const viaInner = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.028, 12), mats.hull);
    viaInner.position.set(p.x, 0.015, p.z);
    group.add(viaOuter, viaInner);
  }

  return { group, traceMat };
}
