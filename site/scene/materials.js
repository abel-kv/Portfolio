import * as THREE from 'three';
                                                       
                                             

                                  
                                   
                                         
                                          
                                       
                                     
                                     
                                    
                                       
                                     
                                    
                                       
                                      
                                          
                                            
                                              
                                     
                                          
                                            
                                    
                                        
                                       
                                        
                                           
                                            
                                            
                                          
                                           
                                              
                                                 
                      
 

export function createMaterialLibrary(
  tex                      ,
  initialPalette               ,
)                  {
  const disposables                   = [];
  const track =                           (m   )    => {
    disposables.push(m);
    return m;
  };

  // Distinct roughness/metalness contrast between adjacent parts per studio PBR principles
  const hull = track(
    new THREE.MeshStandardMaterial({
      color: '#101620',
      roughnessMap: tex.brushedRoughness,
      bumpMap: tex.brushedBump,
      bumpScale: 0.006,
      metalness: 0.58,
      roughness: 0.42,
    }),
  );

  const matteSlate = track(
    new THREE.MeshStandardMaterial({
      color: '#1a2230',
      metalness: 0.22,
      roughness: 0.72,
    }),
  );

  const darkChassis = track(
    new THREE.MeshStandardMaterial({
      color: '#1c2636',
      metalness: 0.48,
      roughness: 0.48,
    }),
  );

  const gunmetal = track(
    new THREE.MeshStandardMaterial({
      color: '#324155',
      roughnessMap: tex.brushedRoughness,
      metalness: 0.76,
      roughness: 0.34,
    }),
  );

  const silver = track(
    new THREE.MeshPhysicalMaterial({
      color: '#b8c7d8',
      roughnessMap: tex.brushedRoughness,
      bumpMap: tex.brushedBump,
      bumpScale: 0.004,
      metalness: 0.88,
      roughness: 0.24,
      clearcoat: 0.18,
      clearcoatRoughness: 0.25,
    }),
  );

  const chrome = track(
    new THREE.MeshStandardMaterial({
      color: '#dbe6f2',
      metalness: 0.96,
      roughness: 0.12,
    }),
  );

  const brass = track(
    new THREE.MeshStandardMaterial({
      color: initialPalette.primary,
      roughnessMap: tex.brushedRoughness,
      metalness: 0.86,
      roughness: 0.26,
    }),
  );

  const warmWood = track(
    new THREE.MeshStandardMaterial({
      color: '#3a2d24',
      metalness: 0.05,
      roughness: 0.68,
    }),
  );

  const rubber = track(
    new THREE.MeshStandardMaterial({
      color: '#0e1116',
      metalness: 0.08,
      roughness: 0.88,
    }),
  );

  // Subtle smoked glass without heavy transmission pass cost
  const glass = track(
    new THREE.MeshPhysicalMaterial({
      color: '#9ec5e6',
      metalness: 0.08,
      roughness: 0.08,
      transparent: true,
      opacity: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const edgePrimary = track(
    new THREE.LineBasicMaterial({
      color: initialPalette.primary,
      transparent: true,
      opacity: 0.36,
    }),
  );

  const edgeSubtle = track(
    new THREE.LineBasicMaterial({
      color: '#6b85a3',
      transparent: true,
      opacity: 0.42,
    }),
  );

  // Controlled emissives so bloom halos ONLY thin filaments & pulses, never washing out shapes
  const primaryGlow = track(
    new THREE.MeshStandardMaterial({
      color: initialPalette.primary,
      emissive: new THREE.Color(initialPalette.primary),
      emissiveIntensity: 1.55,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  const secondaryGlow = track(
    new THREE.MeshStandardMaterial({
      color: initialPalette.secondary,
      emissive: new THREE.Color(initialPalette.secondary),
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  const subtleWhiteGlow = track(
    new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: new THREE.Color('#fff2d6'),
      emissiveIntensity: 1.25,
      roughness: 0.25,
      metalness: 0.05,
    }),
  );

  const cpuDie = track(
    new THREE.MeshStandardMaterial({
      map: tex.cpuDie,
      emissiveMap: tex.cpuDie,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.38,
      roughness: 0.32,
      metalness: 0.72,
    }),
  );

  const serverFront = track(
    new THREE.MeshStandardMaterial({
      map: tex.serverFront,
      emissiveMap: tex.serverFrontEmissive,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 1.15,
      roughness: 0.42,
      metalness: 0.55,
    }),
  );

  const serverConsole = track(
    new THREE.MeshStandardMaterial({
      map: tex.serverConsoleUi,
      emissiveMap: tex.serverConsoleUi,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.12,
    }),
  );

  const grate = track(
    new THREE.MeshStandardMaterial({
      map: tex.perforatedGrate,
      roughness: 0.58,
      metalness: 0.62,
    }),
  );

  const dishPanel = track(
    new THREE.MeshStandardMaterial({
      map: tex.dishPanel,
      emissiveMap: tex.dishPanel,
      emissive: new THREE.Color(initialPalette.secondary),
      emissiveIntensity: 0.58,
      roughness: 0.22,
      metalness: 0.65,
    }),
  );

  const worldMap = track(
    new THREE.MeshStandardMaterial({
      map: tex.worldMap,
      emissiveMap: tex.worldMapEmissive,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  const ideScreen = track(
    new THREE.MeshStandardMaterial({
      map: tex.ideScreen,
      emissiveMap: tex.ideScreen,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.68,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );

  const resumeScreen = track(
    new THREE.MeshStandardMaterial({
      map: tex.resumeScreen,
      emissiveMap: tex.resumeScreen,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.65,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );

  const skillsPendant = track(
    new THREE.MeshStandardMaterial({
      map: tex.skillsPendant,
      emissiveMap: tex.skillsPendant,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.62,
      roughness: 0.2,
      metalness: 0.12,
    }),
  );

  const turntableDial = track(
    new THREE.MeshStandardMaterial({
      map: tex.turntableDial,
      roughnessMap: tex.brushedRoughness,
      roughness: 0.36,
      metalness: 0.72,
    }),
  );

  const keyboardTop = track(
    new THREE.MeshStandardMaterial({
      map: tex.keyboardTop,
      roughness: 0.6,
      metalness: 0.2,
    }),
  );

  const diamondFloor = track(
    new THREE.MeshStandardMaterial({
      color: '#18212e',
      bumpMap: tex.diamondPlateBump,
      bumpScale: 0.018,
      roughness: 0.56,
      metalness: 0.58,
    }),
  );

  const certMaterials = tex.certPlaques.map((map) =>
    track(
      new THREE.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.52,
        roughness: 0.22,
        metalness: 0.35,
      }),
    ),
  );

  return {
    hull,
    matteSlate,
    darkChassis,
    gunmetal,
    silver,
    chrome,
    brass,
    warmWood,
    rubber,
    glass,
    edgePrimary,
    edgeSubtle,
    primaryGlow,
    secondaryGlow,
    subtleWhiteGlow,
    cpuDie,
    serverFront,
    serverConsole,
    grate,
    dishPanel,
    worldMap,
    ideScreen,
    resumeScreen,
    skillsPendant,
    turntableDial,
    keyboardTop,
    diamondFloor,
    certMaterials,
    applyPalette(p               ) {
      brass.color.set(p.primary);
      edgePrimary.color.set(p.primary);
      primaryGlow.color.set(p.primary);
      primaryGlow.emissive.set(p.primary);
      secondaryGlow.color.set(p.secondary);
      secondaryGlow.emissive.set(p.secondary);
      dishPanel.emissive.set(p.secondary);
    },
    dispose() {
      disposables.forEach((m) => m.dispose());
    },
  };
}
