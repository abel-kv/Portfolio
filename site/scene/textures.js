import * as THREE from 'three';

                                       
                                        
                                   
                                        
                               
                                     
                              
                                   
                                           
                                       
                                       
                                 
                                
                                        
                                 
                                    
                                     
                                     
                                   
                                     
                      
 

function makeCanvas(w        , h        )                                                {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d') ;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas                   ,
  anisotropy        ,
  isColor         ,
  repeat                   ,
)                      {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed        ) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function createProceduralTextures(maxAnisotropy        )                       {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));
  const all                        = [];
  const track = (t                     ) => {
    all.push(t);
    return t;
  };

  // 1. Brushed aluminum roughness & bump
  const [brushC, brushCtx] = makeCanvas(256, 256);
  const rand1 = seededRand(11);
  brushCtx.fillStyle = '#888888';
  brushCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = Math.floor(110 + rand1() * 48);
    brushCtx.fillStyle = `rgb(${v},${v},${v})`;
    brushCtx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 420; i++) {
    const y = Math.floor(rand1() * 256);
    const x = Math.floor(rand1() * 200);
    const w = 18 + rand1() * 56;
    const v = Math.floor(95 + rand1() * 80);
    brushCtx.fillStyle = `rgba(${v},${v},${v},0.45)`;
    brushCtx.fillRect(x, y, w, 1);
  }
  const brushedRoughness = track(finalizeTexture(brushC, aniso, false, [2, 2]));
  const brushedBump = track(finalizeTexture(brushC, aniso, false, [2, 2]));

  // 2. Diamond-plate industrial steel bump
  const [dpC, dpCtx] = makeCanvas(256, 256);
  dpCtx.fillStyle = '#555555';
  dpCtx.fillRect(0, 0, 256, 256);
  dpCtx.fillStyle = '#c8c8c8';
  const step = 32;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      dpCtx.save();
      dpCtx.translate(x + step * 0.5, y + step * 0.5);
      dpCtx.rotate(((x + y) / step) % 2 === 0 ? Math.PI / 4 : -Math.PI / 4);
      dpCtx.beginPath();
      dpCtx.ellipse(0, 0, 9, 3, 0, 0, Math.PI * 2);
      dpCtx.fill();
      dpCtx.restore();
    }
  }
  const diamondPlateBump = track(finalizeTexture(dpC, aniso, false, [3, 3]));

  // 3. Razor-sharp architectural dot-matrix + subtle crosshair floor
  const [dotC, dotCtx] = makeCanvas(256, 256);
  dotCtx.clearRect(0, 0, 256, 256);
  // Subtle micro grid hairlines
  dotCtx.strokeStyle = 'rgba(130, 165, 205, 0.08)';
  dotCtx.lineWidth = 1;
  dotCtx.beginPath();
  dotCtx.moveTo(128, 0);
  dotCtx.lineTo(128, 256);
  dotCtx.moveTo(0, 128);
  dotCtx.lineTo(256, 128);
  dotCtx.stroke();
  // Crisp corner sub-dots
  dotCtx.fillStyle = 'rgba(175, 200, 230, 0.24)';
  for (const [dx, dy] of [
    [64, 64],
    [192, 64],
    [64, 192],
    [192, 192],
  ]) {
    dotCtx.beginPath();
    dotCtx.arc(dx, dy, 1.35, 0, Math.PI * 2);
    dotCtx.fill();
  }
  // Primary crosshair + crisp dot at center
  dotCtx.strokeStyle = 'rgba(200, 220, 245, 0.28)';
  dotCtx.lineWidth = 1.25;
  dotCtx.beginPath();
  dotCtx.moveTo(122, 128);
  dotCtx.lineTo(134, 128);
  dotCtx.moveTo(128, 122);
  dotCtx.lineTo(128, 134);
  dotCtx.stroke();
  dotCtx.fillStyle = 'rgba(225, 238, 255, 0.55)';
  dotCtx.beginPath();
  dotCtx.arc(128, 128, 1.9, 0, Math.PI * 2);
  dotCtx.fill();
  const dotGrid = track(finalizeTexture(dotC, aniso, true, [22, 22]));

  // 4. Soft radial contact shadow disc
  const [csC, csCtx] = makeCanvas(256, 256);
  const grad = csCtx.createRadialGradient(128, 128, 18, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0,0,0,0.82)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.42)');
  grad.addColorStop(0.82, 'rgba(0,0,0,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  csCtx.fillStyle = grad;
  csCtx.fillRect(0, 0, 256, 256);
  const contactShadow = track(finalizeTexture(csC, aniso, true));

  // 5. CPU Die / IHS laser-etched top plate texture (crisp dark anodized metal + micro traces + markings)
  const [cpuC, cpuCtx] = makeCanvas(512, 512);
  cpuCtx.fillStyle = '#151b26';
  cpuCtx.fillRect(0, 0, 512, 512);
  // Subtle concentric milled border
  cpuCtx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  cpuCtx.lineWidth = 3;
  cpuCtx.strokeRect(24, 24, 464, 464);
  cpuCtx.strokeStyle = 'rgba(240, 185, 94, 0.48)';
  cpuCtx.lineWidth = 2;
  cpuCtx.strokeRect(44, 44, 424, 424);
  // Internal die silicon layout grid
  cpuCtx.fillStyle = '#0d121a';
  cpuCtx.fillRect(108, 108, 296, 296);
  cpuCtx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  cpuCtx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      cpuCtx.fillStyle = (i + j) % 2 === 0 ? '#111926' : '#0f1621';
      cpuCtx.fillRect(120 + i * 68, 120 + j * 68, 60, 60);
      cpuCtx.strokeRect(120 + i * 68, 120 + j * 68, 60, 60);
    }
  }
  // Radial trace buses from inner die to border
  cpuCtx.strokeStyle = 'rgba(240, 185, 94, 0.55)';
  cpuCtx.lineWidth = 2;
  for (let k = 0; k < 10; k++) {
    const pos = 132 + k * 27;
    cpuCtx.beginPath();
    cpuCtx.moveTo(pos, 46);
    cpuCtx.lineTo(pos, 106);
    cpuCtx.moveTo(pos, 406);
    cpuCtx.lineTo(pos, 466);
    cpuCtx.moveTo(46, pos);
    cpuCtx.lineTo(106, pos);
    cpuCtx.moveTo(406, pos);
    cpuCtx.lineTo(466, pos);
    cpuCtx.stroke();
  }
  // Corner alignment triangles
  cpuCtx.fillStyle = '#f0b95e';
  cpuCtx.beginPath();
  cpuCtx.moveTo(52, 52);
  cpuCtx.lineTo(84, 52);
  cpuCtx.lineTo(52, 84);
  cpuCtx.closePath();
  cpuCtx.fill();
  // Crisp etched wordmark
  cpuCtx.fillStyle = 'rgba(235, 242, 250, 0.88)';
  cpuCtx.font = '600 32px "IBM Plex Mono", monospace';
  cpuCtx.textAlign = 'center';
  cpuCtx.fillText('ABEL · X64', 256, 250);
  cpuCtx.fillStyle = 'rgba(240, 185, 94, 0.85)';
  cpuCtx.font = '500 16px "IBM Plex Mono", monospace';
  cpuCtx.fillText('PORTFOLIO CORE REV 4.2', 256, 282);
  cpuCtx.fillStyle = 'rgba(148, 163, 184, 0.65)';
  cpuCtx.font = '500 13px "IBM Plex Mono", monospace';
  cpuCtx.fillText('SYSTEMS // WEBGL // FULL-STACK', 256, 308);
  const cpuDie = track(finalizeTexture(cpuC, aniso, true));

  // 6. High-density server blade rack front + emissive map
  const [sfC, sfCtx] = makeCanvas(256, 512);
  const [sfeC, sfeCtx] = makeCanvas(256, 512);
  const randS = seededRand(27);
  sfCtx.fillStyle = '#0c1118';
  sfCtx.fillRect(0, 0, 256, 512);
  sfeCtx.fillStyle = '#000000';
  sfeCtx.fillRect(0, 0, 256, 512);
  // Side mounting rails with screw holes
  sfCtx.fillStyle = '#252f3f';
  sfCtx.fillRect(0, 0, 18, 512);
  sfCtx.fillRect(238, 0, 18, 512);
  for (let y = 12; y < 504; y += 22) {
    sfCtx.fillStyle = '#0b1016';
    sfCtx.fillRect(6, y, 6, 6);
    sfCtx.fillRect(244, y, 6, 6);
  }
  // 16 distinct rack U-slots
  for (let u = 0; u < 16; u++) {
    const y = 14 + u * 30;
    const h = 24;
    sfCtx.fillStyle = u % 5 === 0 ? '#1b2433' : '#131a24';
    sfCtx.fillRect(22, y, 212, h);
    sfCtx.strokeStyle = '#080b10';
    sfCtx.lineWidth = 2;
    sfCtx.strokeRect(22, y, 212, h);
    // Drive bays / mesh louvers
    if (u % 5 === 2) {
      // Patch panel with ports
      for (let p = 0; p < 8; p++) {
        sfCtx.fillStyle = '#070a0e';
        sfCtx.fillRect(32 + p * 20, y + 6, 13, 12);
        if (randS() > 0.35) {
          sfeCtx.fillStyle = randS() > 0.2 ? '#7dd3fc' : '#f0b95e';
          sfeCtx.fillRect(34 + p * 20, y + 3, 4, 2);
        }
      }
    } else {
      for (let b = 0; b < 4; b++) {
        const bx = 30 + b * 40;
        sfCtx.fillStyle = '#0b1017';
        sfCtx.fillRect(bx, y + 4, 34, h - 8);
        // Tiny grill slits
        sfCtx.fillStyle = '#202b3c';
        for (let s = 0; s < 5; s++) {
          sfCtx.fillRect(bx + 3, y + 6 + s * 3, 22, 1.5);
        }
        // Handle latch
        sfCtx.fillStyle = '#475569';
        sfCtx.fillRect(bx + 28, y + 6, 3, h - 12);
      }
    }
    // Status micro LEDs on right
    const ledCount = 3;
    for (let l = 0; l < ledCount; l++) {
      const lit = randS() > 0.28;
      if (lit) {
        const col = l === 0 ? '#38bdf8' : l === 1 ? '#f0b95e' : '#34d399';
        sfCtx.fillStyle = col;
        sfCtx.fillRect(198 + l * 10, y + 9, 5, 5);
        sfeCtx.fillStyle = col;
        sfeCtx.fillRect(198 + l * 10, y + 9, 5, 5);
      }
    }
  }
  const serverFront = track(finalizeTexture(sfC, aniso, true));
  const serverFrontEmissive = track(finalizeTexture(sfeC, aniso, true));

  // 7. Perforated raised floor grate
  const [pgC, pgCtx] = makeCanvas(256, 256);
  pgCtx.fillStyle = '#141c27';
  pgCtx.fillRect(0, 0, 256, 256);
  pgCtx.fillStyle = '#070a0f';
  for (let y = 10; y < 246; y += 16) {
    for (let x = 10; x < 246; x += 32) {
      pgCtx.fillRect(x, y, 22, 8);
    }
  }
  pgCtx.strokeStyle = '#253244';
  pgCtx.lineWidth = 4;
  pgCtx.strokeRect(2, 2, 252, 252);
  const perforatedGrate = track(finalizeTexture(pgC, aniso, true, [2, 2]));

  // 8. Server cluster angled console UI
  const [scC, scCtx] = makeCanvas(512, 288);
  scCtx.fillStyle = '#07111b';
  scCtx.fillRect(0, 0, 512, 288);
  scCtx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  scCtx.lineWidth = 2;
  scCtx.strokeRect(10, 10, 492, 268);
  // Header strip
  scCtx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  scCtx.fillRect(18, 18, 476, 30);
  scCtx.fillStyle = '#e0f2fe';
  scCtx.font = '600 15px "IBM Plex Mono", monospace';
  scCtx.fillText('CLUSTER // WORKS REGISTRY', 30, 38);
  scCtx.fillStyle = '#f0b95e';
  scCtx.fillText('08 RACKS ACTIVE', 345, 38);
  // Waveform chart
  scCtx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
  scCtx.lineWidth = 1;
  for (let y = 80; y <= 170; y += 30) {
    scCtx.beginPath();
    scCtx.moveTo(28, y);
    scCtx.lineTo(310, y);
    scCtx.stroke();
  }
  scCtx.strokeStyle = '#38bdf8';
  scCtx.lineWidth = 3;
  scCtx.beginPath();
  const pts = [152, 138, 144, 118, 126, 98, 110, 88, 104, 82, 92, 76];
  pts.forEach((pv, i) => {
    const px = 28 + i * 25.5;
    if (i === 0) scCtx.moveTo(px, pv);
    else scCtx.lineTo(px, pv);
  });
  scCtx.stroke();
  // Bar metrics on right
  const bars = [0.85, 0.62, 0.94, 0.54, 0.78];
  bars.forEach((bv, i) => {
    scCtx.fillStyle = 'rgba(30, 41, 59, 0.8)';
    scCtx.fillRect(340, 74 + i * 24, 140, 12);
    scCtx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#f0b95e';
    scCtx.fillRect(340, 74 + i * 24, Math.floor(140 * bv), 12);
  });
  // Lower project rows
  scCtx.fillStyle = 'rgba(148, 163, 184, 0.7)';
  scCtx.font = '500 13px "IBM Plex Mono", monospace';
  ['TELEMETRY-MESH   [PROD]   60FPS', 'ATELIER-3D       [PROD]   WEBGL', 'PULSE-SCHEDULER  [PROD]   GO/TS'].forEach(
    (line, i) => {
      scCtx.fillStyle = i === 0 ? '#bae6fd' : '#94a3b8';
      scCtx.fillText(line, 28, 212 + i * 22);
    },
  );
  const serverConsoleUi = track(finalizeTexture(scC, aniso, true));

  // 9. Dish RF collector / solar-cell panel texture
  const [dpnC, dpnCtx] = makeCanvas(256, 256);
  dpnCtx.fillStyle = '#09223a';
  dpnCtx.fillRect(0, 0, 256, 256);
  dpnCtx.strokeStyle = '#38bdf8';
  dpnCtx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 32) {
    dpnCtx.beginPath();
    dpnCtx.moveTo(i, 0);
    dpnCtx.lineTo(i, 256);
    dpnCtx.moveTo(0, i);
    dpnCtx.lineTo(256, i);
    dpnCtx.stroke();
  }
  dpnCtx.strokeStyle = '#e0f2fe';
  dpnCtx.lineWidth = 8;
  dpnCtx.strokeRect(4, 4, 248, 248);
  const dishPanel = track(finalizeTexture(dpnC, aniso, true));

  // 10. Crisp world map + emissive mask for Experience Holo Console
  const [wmC, wmCtx] = makeCanvas(1024, 512);
  const [wmeC, wmeCtx] = makeCanvas(1024, 512);
  wmCtx.fillStyle = '#060f19';
  wmCtx.fillRect(0, 0, 1024, 512);
  wmeCtx.fillStyle = '#000000';
  wmeCtx.fillRect(0, 0, 1024, 512);

  // Subtle lat/long grid
  wmCtx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  wmCtx.lineWidth = 1.25;
  for (let x = 0; x <= 1024; x += 64) {
    wmCtx.beginPath();
    wmCtx.moveTo(x, 0);
    wmCtx.lineTo(x, 512);
    wmCtx.stroke();
  }
  for (let y = 0; y <= 512; y += 64) {
    wmCtx.beginPath();
    wmCtx.moveTo(0, y);
    wmCtx.lineTo(1024, y);
    wmCtx.stroke();
  }

  const drawLand = (ctx                          , pts                    , fill        , stroke        ) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  const continents                       = [
    // North America
    [[118, 92], [176, 78], [268, 86], [308, 128], [274, 178], [238, 198], [220, 242], [190, 232], [168, 190], [116, 152]],
    // Greenland
    [[318, 54], [386, 48], [398, 92], [352, 106], [326, 84]],
    // South America
    [[254, 266], [312, 276], [354, 336], [336, 412], [298, 456], [274, 412], [266, 342], [242, 304]],
    // Europe
    [[478, 96], [546, 82], [588, 108], [584, 158], [538, 176], [492, 172], [468, 138]],
    // Africa
    [[486, 198], [576, 196], [626, 254], [612, 326], [568, 404], [528, 398], [498, 312], [468, 256]],
    // Asia
    [[596, 86], [712, 74], [838, 96], [902, 152], [858, 212], [798, 266], [732, 286], [688, 262], [634, 224], [594, 166]],
    // Japan / Islands
    [[872, 196], [898, 188], [892, 232], [868, 236]],
    // Australia
    [[796, 332], [896, 326], [928, 382], [896, 424], [826, 414], [794, 376]],
  ];

  continents.forEach((poly) => {
    drawLand(wmCtx, poly, 'rgba(26, 68, 98, 0.9)', '#7dd3fc');
    drawLand(wmeCtx, poly, 'rgba(20, 62, 92, 0.65)', '#38bdf8');
  });

  // Hub cities & crisp connecting routes
  const hubs                     = [
    [224, 154], // New York
    [146, 168], // SF
    [514, 136], // London
    [548, 152], // Berlin
    [662, 226], // Dubai
    [762, 254], // India
    [838, 220], // Tokyo/East Asia
    [868, 380], // Sydney
  ];
  const links                     = [
    [1, 0],
    [0, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 7],
    [0, 4],
  ];
  for (const [a, b] of links) {
    const [x1, y1] = hubs[a];
    const [x2, y2] = hubs[b];
    const cx = (x1 + x2) * 0.5;
    const cy = Math.min(y1, y2) - 36;
    for (const ctx of [wmCtx, wmeCtx]) {
      ctx.strokeStyle = 'rgba(240, 185, 94, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
    }
  }
  hubs.forEach(([hx, hy]) => {
    for (const ctx of [wmCtx, wmeCtx]) {
      ctx.fillStyle = '#f0b95e';
      ctx.beginPath();
      ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(240, 185, 94, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy, 11, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  // Side telemetry strips
  wmCtx.fillStyle = 'rgba(56, 189, 248, 0.16)';
  for (let i = 0; i < 4; i++) {
    wmCtx.fillRect(24, 96 + i * 74, 58, 38);
    wmCtx.fillRect(942, 96 + i * 74, 58, 38);
    wmCtx.fillStyle = '#7dd3fc';
    wmCtx.fillRect(30, 104 + i * 74, 34 + (i % 2) * 14, 6);
    wmCtx.fillRect(948, 104 + i * 74, 30 + ((i + 1) % 2) * 16, 6);
    wmCtx.fillStyle = 'rgba(56, 189, 248, 0.16)';
  }
  const worldMap = track(finalizeTexture(wmC, aniso, true));
  const worldMapEmissive = track(finalizeTexture(wmeC, aniso, true));

  // 11. Developer IDE screen for About Me desk
  const [ideC, ideCtx] = makeCanvas(512, 256);
  ideCtx.fillStyle = '#0c1118';
  ideCtx.fillRect(0, 0, 512, 256);
  // Sidebar
  ideCtx.fillStyle = '#0f1620';
  ideCtx.fillRect(0, 0, 96, 256);
  ideCtx.fillStyle = '#1e293b';
  for (let i = 0; i < 8; i++) {
    ideCtx.fillRect(14, 32 + i * 24, 48 + (i % 3) * 10, 6);
  }
  // Tab bar
  ideCtx.fillStyle = '#131b27';
  ideCtx.fillRect(96, 0, 416, 28);
  ideCtx.fillStyle = '#f0b95e';
  ideCtx.fillRect(96, 26, 98, 2);
  ideCtx.fillStyle = '#e2e8f0';
  ideCtx.font = '500 12px "IBM Plex Mono", monospace';
  ideCtx.fillText('profile.ts', 110, 18);
  // Code lines
  const codeLines                     = [
    ['export const engineer = {', '#7dd3fc'],
    ['  name: "Abel",', '#f0b95e'],
    ['  focus: ["WebGL", "Full-Stack"],', '#cbd5e1'],
    ['  craft: "Interactive 3D Systems",', '#34d399'],
    ['  openToCollaborate: true,', '#cbd5e1'],
    ['};', '#7dd3fc'],
    ['', '#94a3b8'],
    ['buildExperience({ detail: "max" });', '#38bdf8'],
  ];
  ideCtx.font = '500 13px "IBM Plex Mono", monospace';
  codeLines.forEach(([txt, col], i) => {
    ideCtx.fillStyle = 'rgba(100,116,139,0.5)';
    ideCtx.fillText(String(i + 1).padStart(2, '0'), 110, 58 + i * 22);
    ideCtx.fillStyle = col;
    ideCtx.fillText(txt, 140, 58 + i * 22);
  });
  const ideScreen = track(finalizeTexture(ideC, aniso, true));

  // 12. Resume workstation monitor screen
  const [resC, resCtx] = makeCanvas(512, 320);
  resCtx.fillStyle = '#0a111a';
  resCtx.fillRect(0, 0, 512, 320);
  resCtx.fillStyle = '#f0b95e';
  resCtx.font = '600 20px "IBM Plex Mono", monospace';
  resCtx.fillText('CURRICULUM VITAE', 28, 44);
  resCtx.fillStyle = '#38bdf8';
  resCtx.fillRect(28, 56, 456, 2);
  for (let i = 0; i < 6; i++) {
    resCtx.fillStyle = i % 2 === 0 ? '#e2e8f0' : '#94a3b8';
    resCtx.fillRect(28, 80 + i * 34, i % 2 === 0 ? 180 : 320, 10);
    resCtx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    resCtx.fillRect(28, 96 + i * 34, 410 - (i % 3) * 45, 5);
  }
  const resumeScreen = track(finalizeTexture(resC, aniso, true));

  // 13. Skills robotic cell pendant tablet
  const [skC, skCtx] = makeCanvas(512, 384);
  skCtx.fillStyle = '#08111c';
  skCtx.fillRect(0, 0, 512, 384);
  skCtx.strokeStyle = 'rgba(240, 185, 94, 0.45)';
  skCtx.lineWidth = 4;
  skCtx.strokeRect(12, 12, 488, 360);
  skCtx.fillStyle = '#f0b95e';
  skCtx.font = '600 20px "IBM Plex Mono", monospace';
  skCtx.fillText('SKILL MATRIX // 6-AXIS', 32, 52);
  const skillRows                             = [
    ['THREE.JS / WEBGL', 0.94, '#38bdf8'],
    ['TYPESCRIPT / REACT', 0.96, '#f0b95e'],
    ['GLSL SHADERS', 0.86, '#38bdf8'],
    ['NODE / SYSTEMS', 0.90, '#34d399'],
    ['UI ARCHITECTURE', 0.92, '#f0b95e'],
  ];
  skillRows.forEach(([label, val, col], i) => {
    const y = 96 + i * 52;
    skCtx.fillStyle = '#cbd5e1';
    skCtx.font = '500 15px "IBM Plex Mono", monospace';
    skCtx.fillText(label, 32, y);
    skCtx.fillStyle = '#182436';
    skCtx.fillRect(32, y + 12, 444, 14);
    skCtx.fillStyle = col;
    skCtx.fillRect(32, y + 12, Math.floor(444 * val), 14);
  });
  const skillsPendant = track(finalizeTexture(skC, aniso, true));

  // 14. Precision machined degree-tick dial for Robotics turntable
  const [tdC, tdCtx] = makeCanvas(512, 512);
  tdCtx.fillStyle = '#1e2734';
  tdCtx.fillRect(0, 0, 512, 512);
  tdCtx.translate(256, 256);
  // Concentric brushed grooves
  for (let r = 80; r <= 238; r += 16) {
    tdCtx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    tdCtx.lineWidth = 1.5;
    tdCtx.beginPath();
    tdCtx.arc(0, 0, r, 0, Math.PI * 2);
    tdCtx.stroke();
  }
  // Degree ticks
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI * 2) / 72;
    const major = i % 6 === 0;
    tdCtx.save();
    tdCtx.rotate(a);
    tdCtx.strokeStyle = major ? 'rgba(240, 185, 94, 0.85)' : 'rgba(190, 210, 232, 0.45)';
    tdCtx.lineWidth = major ? 3 : 1.5;
    tdCtx.beginPath();
    tdCtx.moveTo(major ? 196 : 210, 0);
    tdCtx.lineTo(234, 0);
    tdCtx.stroke();
    tdCtx.restore();
  }
  const turntableDial = track(finalizeTexture(tdC, aniso, true));

  // 15. Mechanical keyboard keycap top
  const [kbC, kbCtx] = makeCanvas(256, 96);
  kbCtx.fillStyle = '#1a222e';
  kbCtx.fillRect(0, 0, 256, 96);
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 14; c++) {
      kbCtx.fillStyle = r === 0 && c === 0 ? '#f0b95e' : r === 4 && c > 3 && c < 10 ? '#334155' : '#2c3a4f';
      if (r === 4 && c > 3 && c < 10) {
        if (c === 4) kbCtx.fillRect(10 + c * 17, 10 + r * 16, 17 * 6 - 3, 12);
      } else {
        kbCtx.fillRect(10 + c * 17, 10 + r * 16, 14, 12);
      }
    }
  }
  const keyboardTop = track(finalizeTexture(kbC, aniso, true));

  // 16. Three distinct Certificate plaque textures
  const certData = [
    { title: 'CLOUD', sub: 'ARCHITECT', year: '2025', accent: '#f0b95e' },
    { title: 'WEBGL', sub: 'GRAPHICS', year: '2024', accent: '#38bdf8' },
    { title: 'SECURE', sub: 'SYSTEMS', year: '2023', accent: '#34d399' },
  ];
  const certPlaques = certData.map((item) => {
    const [cc, ctx] = makeCanvas(256, 384);
    ctx.fillStyle = '#0c131d';
    ctx.fillRect(0, 0, 256, 384);
    ctx.strokeStyle = item.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 228, 356);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, 24, 208, 336);
    // Header ribbon
    ctx.fillStyle = item.accent;
    ctx.fillRect(38, 44, 180, 12);
    // Typography
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = '700 28px "IBM Plex Mono", monospace';
    ctx.fillText(item.title, 128, 114);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.fillText(item.sub, 128, 144);
    // Seal circle
    ctx.strokeStyle = item.accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(128, 224, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = item.accent;
    ctx.beginPath();
    ctx.arc(128, 224, 16, 0, Math.PI * 2);
    ctx.fill();
    // Signature lines
    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.fillRect(48, 300, 160, 5);
    ctx.fillRect(72, 316, 112, 4);
    ctx.fillStyle = item.accent;
    ctx.font = '600 18px "IBM Plex Mono", monospace';
    ctx.fillText(item.year, 128, 346);
    return track(finalizeTexture(cc, aniso, true));
  });

  return {
    brushedRoughness,
    brushedBump,
    diamondPlateBump,
    dotGrid,
    contactShadow,
    cpuDie,
    serverFront,
    serverFrontEmissive,
    serverConsoleUi,
    perforatedGrate,
    dishPanel,
    worldMap,
    worldMapEmissive,
    ideScreen,
    resumeScreen,
    skillsPendant,
    turntableDial,
    keyboardTop,
    certPlaques,
    dispose() {
      all.forEach((t) => t.dispose());
    },
  };
}
