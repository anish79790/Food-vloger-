import * as THREE from 'three';
import {
  createHardwoodTextureSet,
  createHeadlightPoolTexture,
  createKeyboardTexture,
  createKitchenBacksplashTexture,
  createLawnTextureSet,
  createLicensePlateTexture,
  createLinenTextureSet,
  createMonitorScreenTexture,
  createPavingTextureSet,
  createPlasterTextureSet,
  createQuiltedFabricSet,
  createRugTexture,
  createSecondaryMonitorTexture,
  createSmartTvTexture,
  createTreeFoliageBarkSets,
  createVillaNameplateTexture,
  createWallPosterTexture,
  createWalnutTextureSet,
} from './textures';

export interface WorldCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  disabled?: boolean;
}

export interface FullHomeBundle {
  group: THREE.Group;
  spawnPos: THREE.Vector3;
  deskPos: THREE.Vector3;
  bedPos: THREE.Vector3;
  fridgePos: THREE.Vector3;
  fridgeDoorPivot: THREE.Group;
  wardrobePos: THREE.Vector3;
  wardrobeLeftPivot: THREE.Group;
  wardrobeRightPivot: THREE.Group;
  bedroomDoorPos: THREE.Vector3;
  bedroomDoorPivot: THREE.Group;
  bedroomDoorCollider: WorldCollider;
  frontDoorPos: THREE.Vector3;
  frontDoorPivot: THREE.Group;
  frontDoorCollider: WorldCollider;
  backGatePos: THREE.Vector3;
  backGateLeftPivot: THREE.Group;
  backGateRightPivot: THREE.Group;
  backGateCollider: WorldCollider;
  carParkPos: THREE.Vector3;
  gateCenterPos: THREE.Vector3;
  gateLeftPivot: THREE.Group;
  gateRightPivot: THREE.Group;
  gateCollider: WorldCollider;
  fanBlades: THREE.Group;
  livingFanBlades: THREE.Group;
  ringLightPos: THREE.Vector3;
  lampLightPos: THREE.Vector3;
  livingLightPos: THREE.Vector3;
  colliders: WorldCollider[];
  bumpMaterials: THREE.MeshStandardMaterial[];
  exteriorLampMaterials: THREE.MeshBasicMaterial[];
  gardenTreeGroup: THREE.Group;
  gardenTreeSpots: readonly [number, number, number][];
  gardenBenchMesh: THREE.Mesh;
}

export interface CarRig {
  root: THREE.Group;
  frontLeftSteer: THREE.Group;
  frontRightSteer: THREE.Group;
  wheelMeshes: THREE.Object3D[];
  headlightGlow: THREE.Mesh;
  headlightMat: THREE.MeshBasicMaterial;
  brakeLightMat: THREE.MeshBasicMaterial;
}

function createRoundedBoxGeometry(
  w: number,
  h: number,
  d: number,
  radius = 0.045
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const r = Math.min(radius, w * 0.44, h * 0.44);
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.015, d - r * 0.6),
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: r * 0.32,
    bevelThickness: r * 0.28,
  });
  geo.center();
  return geo;
}

/** Build an organic multi-tier Indian Neem tree (textured rough bark + root flare + 7 clustered botanical canopies) */
function createOrganicNeemTree(
  x: number,
  z: number,
  scale: number,
  trunkMat: THREE.Material,
  foliageMat: THREE.Material
): THREE.Group {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);

  // Flared root base & gnarled tapered trunk
  const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.38 * scale, 0.52 * scale, 9), trunkMat);
  rootFlare.position.y = 0.24 * scale;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * scale, 0.25 * scale, 2.55 * scale, 9), trunkMat);
  trunk.position.y = 1.32 * scale;
  trunk.castShadow = true;
  tree.add(rootFlare, trunk);

  // 4 organic outward branching limbs
  const branchSpecs: [number, number, number, number, number][] = [
    [0.44, 2.38, 0.24, 0.16, -0.46],
    [-0.42, 2.42, 0.14, 0.18, 0.48],
    [0.06, 2.4, -0.44, -0.42, -0.08],
    [-0.14, 2.46, 0.42, 0.4, 0.15],
  ];
  branchSpecs.forEach(([bx, by, bz, rx, rz]) => {
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.065 * scale, 0.115 * scale, 1.38 * scale, 7), trunkMat);
    limb.position.set(bx * scale, by * scale, bz * scale);
    limb.rotation.set(rx, 0, rz);
    tree.add(limb);
  });

  // 7 layered irregular botanical foliage puffs with subtle natural scale & rotation
  const clusters: [number, number, number, number, number][] = [
    [0, 3.68, 0, 1.5, 0.72],
    [1.0, 3.16, 0.42, 1.15, 0.68],
    [-0.96, 3.22, 0.34, 1.18, 0.7],
    [0.2, 3.18, -0.96, 1.2, 0.68],
    [-0.28, 4.18, -0.16, 1.06, 0.64],
    [0.72, 3.74, -0.58, 0.96, 0.66],
    [-0.68, 3.66, -0.52, 0.98, 0.68],
  ];
  const clusterGeo = new THREE.IcosahedronGeometry(1, 2);
  clusters.forEach(([cx, cy, cz, rad, yFlat], idx) => {
    const puff = new THREE.Mesh(clusterGeo, foliageMat);
    puff.position.set(cx * scale, cy * scale, cz * scale);
    puff.scale.set(rad * scale, rad * yFlat * scale, rad * (idx % 2 === 0 ? 1.06 : 0.94) * scale);
    puff.rotation.set(idx * 0.45, idx * 0.92, idx * 0.28);
    tree.add(puff);
  });

  return tree;
}

/**
 * Full Seamless Multi-Room Modern Indian Villa (Green Park Villa #14)
 * - ZERO ceiling Z-fighting (10cm cavity between interior ceiling Y=3.70 & outer roof slab Y=3.80..4.16)
 * - Real transparent glass windows looking straight onto garden, working main gate & neighboring villas
 * - Detailed Bedroom Studio, TV Lounge with walnut slat feature wall, Modular Indian Kitchen & Dining
 * - Interactive double-leaf wrought-iron & teak Main Gate + Carport Parking
 */
export function createFullHomeCompound(
  maxAnisotropy: number,
  shadowTex: THREE.Texture
): FullHomeBundle {
  const group = new THREE.Group();
  const colliders: WorldCollider[] = [];
  const bumpMaterials: THREE.MeshStandardMaterial[] = [];
  const exteriorLampMaterials: THREE.MeshBasicMaterial[] = [];

  const addWall = (
    w: number,
    h: number,
    d: number,
    cx: number,
    cy: number,
    cz: number,
    mat: THREE.Material,
    solid = true,
    castShadow = true
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (solid) {
      colliders.push({
        minX: cx - w / 2,
        maxX: cx + w / 2,
        minZ: cz - d / 2,
        maxZ: cz + d / 2,
      });
    }
    return mesh;
  };

  // PBR Texture Sets (lightweight MeshStandardMaterial for cool mobile GPU performance!)
  const floorSet = createHardwoodTextureSet(maxAnisotropy);
  const wallSet = createPlasterTextureSet(maxAnisotropy, '#e4dcd0');
  const exteriorWallSet = createPlasterTextureSet(maxAnisotropy, '#d8cab8');
  const accentWallSet = createPlasterTextureSet(maxAnisotropy, '#38414f');
  const walnutSet = createWalnutTextureSet(maxAnisotropy, 84, 51, 30);
  const darkWalnutSet = createWalnutTextureSet(maxAnisotropy, 52, 32, 20);
  const quiltedSet = createQuiltedFabricSet(maxAnisotropy, '#2c4157', '#1a2736');
  const linenSet = createLinenTextureSet(maxAnisotropy, '#f2ede3');
  const lawnSet = createLawnTextureSet(maxAnisotropy, 5);
  const pavingSet = createPavingTextureSet(maxAnisotropy, 4, 6);

  const rugTex = createRugTexture(maxAnisotropy);
  const monitorTex = createMonitorScreenTexture(maxAnisotropy);
  const secMonitorTex = createSecondaryMonitorTexture(maxAnisotropy);
  const keyboardTex = createKeyboardTexture(maxAnisotropy);
  const tvTex = createSmartTvTexture(maxAnisotropy);
  const poster1Tex = createWallPosterTexture(maxAnisotropy, 'OLD DELHI CHAAT', '#c2410c', '#fbbf24');
  const poster2Tex = createWallPosterTexture(maxAnisotropy, 'MUMBAI NIGHTS', '#1e3a8a', '#f97316');
  const treePbr = createTreeFoliageBarkSets(maxAnisotropy);
  const foliageTex = treePbr.foliage.map;
  const nameplateTex = createVillaNameplateTexture(maxAnisotropy);
  const backsplashTex = createKitchenBacksplashTexture(maxAnisotropy);

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorSet.map,
    bumpMap: floorSet.bumpMap,
    bumpScale: 0.012,
    roughness: 0.45,
    metalness: 0.06,
  });
  const livingTileMat = new THREE.MeshStandardMaterial({
    color: 0xe2dbd0,
    roughness: 0.34,
    metalness: 0.06,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallSet.map,
    bumpMap: wallSet.bumpMap,
    bumpScale: 0.01,
    roughness: 0.9,
  });
  const extWallMat = new THREE.MeshStandardMaterial({
    map: exteriorWallSet.map,
    bumpMap: exteriorWallSet.bumpMap,
    bumpScale: 0.012,
    roughness: 0.88,
  });
  const stoneCladMat = new THREE.MeshStandardMaterial({
    color: 0x6b6359,
    roughness: 0.86,
  });
  const accentWallMat = new THREE.MeshStandardMaterial({
    map: accentWallSet.map,
    bumpMap: accentWallSet.bumpMap,
    bumpScale: 0.01,
    roughness: 0.88,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnutSet.map,
    bumpMap: walnutSet.bumpMap,
    bumpScale: 0.01,
    roughness: 0.48,
    metalness: 0.05,
  });
  const darkWalnutMat = new THREE.MeshStandardMaterial({
    map: darkWalnutSet.map,
    bumpMap: darkWalnutSet.bumpMap,
    bumpScale: 0.01,
    roughness: 0.54,
    metalness: 0.05,
  });
  const duvetMat = new THREE.MeshStandardMaterial({
    map: quiltedSet.map,
    bumpMap: quiltedSet.bumpMap,
    bumpScale: 0.018,
    roughness: 0.92,
  });
  const linenMat = new THREE.MeshStandardMaterial({
    map: linenSet.map,
    bumpMap: linenSet.bumpMap,
    bumpScale: 0.008,
    roughness: 0.9,
  });
  const lawnMat = new THREE.MeshStandardMaterial({
    map: lawnSet.map,
    bumpMap: lawnSet.bumpMap,
    bumpScale: 0.014,
    roughness: 0.95,
  });
  const pavingMat = new THREE.MeshStandardMaterial({
    map: pavingSet.map,
    bumpMap: pavingSet.bumpMap,
    bumpScale: 0.014,
    roughness: 0.86,
  });
  bumpMaterials.push(
    floorMat,
    wallMat,
    extWallMat,
    accentWallMat,
    walnutMat,
    darkWalnutMat,
    duvetMat,
    linenMat,
    lawnMat,
    pavingMat
  );

  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xf1ece4, roughness: 0.94 });
  const coveTrayMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd4, roughness: 0.9 });
  const coveLedMat = new THREE.MeshBasicMaterial({ color: 0xffe4b3 });
  const matteBlackMat = new THREE.MeshStandardMaterial({ color: 0x191d24, roughness: 0.42, metalness: 0.55 });
  const brushedAlumMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.86 });
  const brushedBrassMat = new THREE.MeshStandardMaterial({ color: 0xd4a459, roughness: 0.28, metalness: 0.88 });
  const sconceGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe09c });
  exteriorLampMaterials.push(sconceGlowMat);

  // Lightweight Real Transparent Architectural Window Glass (Zero clearcoat shader overhead!)
  const realWindowGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });

  const H = 3.7;

  // =========================================================================
  // 1. HOUSE FLOORS, GLITCH-FREE CEILING & INDIAN VILLA TERRACE ROOF
  // =========================================================================
  // Raised concrete foundation plinth strictly under house footprint (Z ∈ [33.0, 43.3]) — ZERO overlap with porch!
  const housePlinth = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.14, 10.3), stoneCladMat);
  housePlinth.position.set(-2.0, 0.07, 38.15);
  housePlinth.receiveShadow = true;
  group.add(housePlinth);

  // Bedroom Hardwood Floor (Y = 0.15, cleanly above plinth Y = 0.14)
  const bedFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.9, 9.9), floorMat);
  bedFloor.rotation.x = -Math.PI / 2;
  bedFloor.position.set(-6.5, 0.15, 38.0);
  bedFloor.receiveShadow = true;
  group.add(bedFloor);

  // Living Room & Kitchen Vitrified Tile Floor (Y = 0.15)
  const livingFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.9, 9.9), livingTileMat);
  livingFloor.rotation.x = -Math.PI / 2;
  livingFloor.position.set(2.5, 0.15, 38.0);
  livingFloor.receiveShadow = true;
  group.add(livingFloor);

  // GLITCH-FREE INTERIOR CEILING (Y = 3.70) — cleanly 10cm BELOW the exterior roof slab bottom (Y = 3.80)!
  const houseCeiling = new THREE.Mesh(new THREE.PlaneGeometry(17.9, 9.9), ceilingMat);
  houseCeiling.rotation.x = Math.PI / 2;
  houseCeiling.position.set(-2.0, H, 38.0);
  group.add(houseCeiling);

  // Recessed False-Ceiling Cove Trays in Bedroom & Living Room (adds architectural depth & warm LED strip!)
  for (const roomX of [-6.5, 2.5]) {
    const trayN = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 0.55), coveTrayMat);
    trayN.position.set(roomX, H - 0.07, 33.42);
    const trayS = trayN.clone();
    trayS.position.z = 42.58;
    const trayW = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 8.6), coveTrayMat);
    trayW.position.set(roomX - 3.92, H - 0.07, 38.0);
    const trayE = trayW.clone();
    trayE.position.x = roomX + 3.92;
    const ledStripN = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.025, 0.04), coveLedMat);
    ledStripN.position.set(roomX, H - 0.11, 33.72);
    const ledStripS = ledStripN.clone();
    ledStripS.position.z = 42.28;
    group.add(trayN, trayS, trayW, trayE, ledStripN, ledStripS);
  }

  // Exterior Structural Roof Slab (Y = 3.80 to 4.18 -> ZERO Z-fighting with Y = 3.70 ceiling!)
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(19.4, 0.38, 12.6), extWallMat);
  roofSlab.position.set(-2.0, H + 0.29, 37.2);
  roofSlab.castShadow = true;
  roofSlab.receiveShadow = true;
  group.add(roofSlab);

  // Modern Indian Villa Upper Terrace Parapet Wall + Architectural Dark Trim + Rooftop Pergola Frame
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(19.55, 0.14, 12.75), matteBlackMat);
  roofTrim.position.set(-2.0, H + 0.52, 37.2);
  group.add(roofTrim);

  // Terrace Parapet Walls around top roof (non-overlapping exact corners -> zero Z-fighting!)
  const paraH = 0.72;
  const paraY = H + 0.52 + paraH / 2;
  addWall(19.24, paraH, 0.24, -2.0, paraY, 43.35, extWallMat, false, false);
  addWall(0.24, paraH, 12.06, -11.5, paraY, 37.2, extWallMat, false, false);
  addWall(0.24, paraH, 12.06, 7.5, paraY, 37.2, extWallMat, false, false);
  addWall(7.52, paraH, 0.24, -7.86, paraY, 31.05, extWallMat, false, false);
  addWall(5.62, paraH, 0.24, 4.81, paraY, 31.05, extWallMat, false, false);
  // Front Terrace Glass Balcony Rail between parapet wings
  const terraceGlass = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.68, 0.06), realWindowGlassMat);
  terraceGlass.position.set(-1.05, paraY, 31.05);
  const terraceRail = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.06, 0.08), matteBlackMat);
  terraceRail.position.set(-1.05, paraY + 0.36, 31.05);
  group.add(terraceGlass, terraceRail);

  // Solid Outer House Walls: South (Z = 43), West (X = -11), East (X = 7) — exact butt joints, zero overlap!
  addWall(18.26, H, 0.26, -2.0, H / 2, 43.0, wallMat);
  addWall(0.26, H, 9.74, -11.0, H / 2, 38.0, accentWallMat);
  addWall(0.26, H, 9.74, 7.0, H / 2, 38.0, wallMat);

  // Partition Wall between Bedroom & Living Room (X = -2.0) with Interactive Hinged Bedroom Door (Z ∈ [37.05, 38.35])
  addWall(0.22, H, 4.05, -2.0, H / 2, 35.025, wallMat);
  addWall(0.22, H, 4.65, -2.0, H / 2, 40.675, wallMat);
  addWall(0.22, H - 2.38, 1.32, -2.0, 2.38 + (H - 2.38) / 2, 37.7, wallMat, false, false);

  const innerDoorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 1.42), darkWalnutMat);
  innerDoorFrameTop.position.set(-2.0, 2.38, 37.7);
  const innerDoorJambN = new THREE.Mesh(new THREE.BoxGeometry(0.27, 2.36, 0.07), darkWalnutMat);
  innerDoorJambN.position.set(-2.0, 1.2, 37.05);
  const innerDoorJambS = innerDoorJambN.clone();
  innerDoorJambS.position.z = 38.35;
  group.add(innerDoorFrameTop, innerDoorJambN, innerDoorJambS);

  // Hinged Bedroom Studio Door (pivots cleanly at Z = 38.32, swings inward into bedroom when opened!)
  const bedroomDoorPivot = new THREE.Group();
  bedroomDoorPivot.position.set(-2.0, 0.15, 38.31);
  const bdW = 1.22;
  const bdLeaf = new THREE.Mesh(createRoundedBoxGeometry(0.065, 2.22, bdW, 0.014), walnutMat);
  bdLeaf.position.set(0, 1.11, -bdW / 2);
  const bdPanelTop = new THREE.Mesh(createRoundedBoxGeometry(0.075, 0.88, bdW - 0.24, 0.01), darkWalnutMat);
  bdPanelTop.position.set(0, 1.62, -bdW / 2);
  const bdPanelBot = new THREE.Mesh(createRoundedBoxGeometry(0.075, 0.72, bdW - 0.24, 0.01), darkWalnutMat);
  bdPanelBot.position.set(0, 0.62, -bdW / 2);
  // Dual-sided brushed brass lever handles
  for (const side of [-1, 1]) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.045), brushedBrassMat);
    plate.position.set(side * 0.04, 1.02, -bdW + 0.14);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.022, 0.12), brushedBrassMat);
    lever.position.set(side * 0.065, 1.04, -bdW + 0.18);
    bedroomDoorPivot.add(plate, lever);
  }
  bedroomDoorPivot.add(bdLeaf, bdPanelTop, bdPanelBot);
  group.add(bedroomDoorPivot);

  const bedroomDoorCollider: WorldCollider = {
    minX: -2.18,
    maxX: -1.82,
    minZ: 37.04,
    maxZ: 38.36,
    disabled: false,
  };
  colliders.push(bedroomDoorCollider);

  // =========================================================================
  // NORTH EXTERIOR WALL (Z = 33.0) WITH REAL TRANSPARENT WINDOWS & FRONT DOOR
  // =========================================================================
  addWall(2.8, H, 0.26, -9.6, H / 2, 33.0, extWallMat);
  addWall(3.2, 1.05, 0.26, -6.6, 0.525, 33.0, extWallMat);
  addWall(3.2, H - 2.68, 0.26, -6.6, 2.68 + (H - 2.68) / 2, 33.0, extWallMat, false, false);

  addWall(5.1, H, 0.26, -2.45, H / 2, 33.0, extWallMat);
  addWall(1.6, H - 2.48, 0.26, 0.9, 2.48 + (H - 2.48) / 2, 33.0, extWallMat, false, false);

  addWall(1.4, H, 0.26, 2.4, H / 2, 33.0, extWallMat);
  addWall(2.8, 0.98, 0.26, 4.5, 0.49, 33.0, extWallMat);
  addWall(2.8, H - 2.68, 0.26, 4.5, 2.68 + (H - 2.68) / 2, 33.0, extWallMat, false, false);

  addWall(1.1, H, 0.26, 6.45, H / 2, 33.0, extWallMat);

  // Exterior Architectural Wood Louver Accent Panel beside Front Door
  for (let i = 0; i < 7; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.2, 0.08), walnutMat);
    slat.position.set(-3.9 + i * 0.22, 1.75, 32.83);
    group.add(slat);
  }

  const addRealGlassWindow = (cx: number, width: number, sillY: number, topY: number) => {
    const winH = topY - sillY;
    const midY = (sillY + topY) / 2;
    const wg = new THREE.Group();
    wg.position.set(cx, midY, 33.0);

    const sill = new THREE.Mesh(createRoundedBoxGeometry(width + 0.2, 0.075, 0.36, 0.015), walnutMat);
    sill.position.y = -winH / 2;
    const header = new THREE.Mesh(createRoundedBoxGeometry(width + 0.12, 0.065, 0.3, 0.012), darkWalnutMat);
    header.position.y = winH / 2;
    wg.add(sill, header);

    for (const sx of [-width / 2, width / 2]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.07, winH, 0.28), darkWalnutMat);
      jamb.position.x = sx;
      wg.add(jamb);
    }

    const midMullion = new THREE.Mesh(new THREE.BoxGeometry(0.045, winH, 0.06), matteBlackMat);
    const transBar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.04, 0.05), matteBlackMat);
    transBar.position.y = winH * 0.22;
    wg.add(midMullion, transBar);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.08, winH - 0.08), realWindowGlassMat);
    wg.add(glass);

    // Brass Curtain Rod + Pleated Drapes on inside face
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, width + 0.72, 8), brushedBrassMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, winH / 2 + 0.16, 0.19);
    wg.add(rod);

    const drapeMat = new THREE.MeshStandardMaterial({ color: 0x8b3a24, roughness: 0.92 });
    for (const side of [-1, 1]) {
      for (let f = 0; f < 3; f++) {
        const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, winH + 0.85, 7), drapeMat);
        pleat.position.set(side * (width / 2 + 0.08 + f * 0.09), -0.14, 0.2);
        wg.add(pleat);
      }
    }
    group.add(wg);
  };

  addRealGlassWindow(-6.6, 3.2, 1.05, 2.68); // Real Bedroom Window -> Garden & Neighboring Villas
  addRealGlassWindow(4.5, 2.8, 0.98, 2.68);  // Real Living Room Window -> Parked SUV & Main Gate

  // Interactive Hinged Main Front Entrance Door (X = 0.9, Z = 33.0, opening X ∈ [0.15, 1.65])
  // Solid granite threshold sill ("chokhat") bridges cleanly over the porch-to-interior seam with ZERO Z-fighting!
  const frontDoorSill = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.026, 0.34), stoneCladMat);
  frontDoorSill.position.set(0.9, 0.153, 33.0);
  frontDoorSill.receiveShadow = true;

  const frontDoorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.34, 0.3), darkWalnutMat);
  frontDoorFrameL.position.set(0.1, 1.32, 33.0);
  const frontDoorFrameR = frontDoorFrameL.clone();
  frontDoorFrameR.position.x = 1.7;
  const frontDoorHeader = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.09, 0.32), darkWalnutMat);
  frontDoorHeader.position.set(0.9, 2.48, 33.0);

  const frontDoorPivot = new THREE.Group();
  frontDoorPivot.position.set(0.16, 0.166, 33.04);
  const fdW = 1.48;
  const fdLeaf = new THREE.Mesh(createRoundedBoxGeometry(fdW, 2.28, 0.075, 0.016), walnutMat);
  fdLeaf.position.set(fdW / 2, 1.14, 0);
  // Decorative carved Indian teak panels & brushed brass pull bar on both faces
  for (const px of [0.42, 1.06]) {
    const inset = new THREE.Mesh(createRoundedBoxGeometry(0.46, 1.76, 0.088, 0.012), darkWalnutMat);
    inset.position.set(px, 1.15, 0);
    frontDoorPivot.add(inset);
  }
  const brassPeep = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 8), brushedBrassMat);
  brassPeep.rotation.x = Math.PI / 2;
  brassPeep.position.set(fdW / 2, 1.55, 0);
  for (const side of [-1, 1]) {
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 8), brushedBrassMat);
    handleBar.position.set(fdW - 0.16, 1.08, side * 0.07);
    frontDoorPivot.add(handleBar);
  }
  frontDoorPivot.add(fdLeaf, brassPeep);

  const doormat = new THREE.Mesh(
    createRoundedBoxGeometry(1.25, 0.025, 0.68, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x8a5f37, roughness: 0.98 })
  );
  doormat.position.set(0.9, 0.152, 32.22);
  group.add(frontDoorSill, frontDoorFrameL, frontDoorFrameR, frontDoorHeader, frontDoorPivot, doormat);

  const frontDoorCollider: WorldCollider = {
    minX: 0.1,
    maxX: 1.7,
    minZ: 32.84,
    maxZ: 33.18,
    disabled: false,
  };
  colliders.push(frontDoorCollider);

  // Exterior Porch Verandah Pillars, Steps & Sconces (porch slab strictly Z ∈ [30.8, 32.98], Y top = 0.136 -> zero plinth overlap!)
  for (const px of [-1.2, 2.9]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, H + 0.1, 0.32), stoneCladMat);
    pillar.position.set(px, H / 2, 31.35);
    pillar.castShadow = true;
    group.add(pillar);
    colliders.push({ minX: px - 0.18, maxX: px + 0.18, minZ: 31.18, maxZ: 31.52 });
  }
  const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.136, 2.18), livingTileMat);
  porchFloor.position.set(-2.0, 0.068, 31.89);
  porchFloor.receiveShadow = true;
  group.add(porchFloor);

  for (const sx of [-0.25, 2.05]) {
    const sconceBox = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.1), matteBlackMat);
    sconceBox.position.set(sx, 2.15, 32.84);
    const sconceBulb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.04), sconceGlowMat);
    sconceBulb.position.set(sx, 2.15, 32.78);
    group.add(sconceBox, sconceBulb);
  }

  // =========================================================================
  // 2. ROOM 1: BEDROOM CREATOR STUDIO (X ∈ [-11, -2], Z ∈ [33, 43])
  // =========================================================================
  const bedRug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.3),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.96 })
  );
  bedRug.rotation.x = -Math.PI / 2;
  bedRug.position.set(-6.0, 0.165, 37.8);
  group.add(bedRug);

  // Dual-Monitor 4K PC Desk Setup (against West Wall X = -10.35, Z = 36.6)
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-10.22, 0.15, 36.6);
  deskGroup.rotation.y = Math.PI / 2;

  const deskShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.3),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
  );
  deskShadow.rotation.x = -Math.PI / 2;
  deskShadow.position.y = 0.01;
  deskGroup.add(deskShadow);

  const deskTop = new THREE.Mesh(createRoundedBoxGeometry(2.2, 0.055, 0.88, 0.02), walnutMat);
  deskTop.position.set(0, 0.76, 0);
  deskGroup.add(deskTop);

  for (const lx of [-0.94, 0.94]) {
    const legA = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.74, 0.055), matteBlackMat);
    legA.position.set(lx, 0.37, -0.34);
    const legB = legA.clone();
    legB.position.z = 0.34;
    const footBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.74), matteBlackMat);
    footBar.position.set(lx, 0.025, 0);
    deskGroup.add(legA, legB, footBar);
  }

  // Primary 32" 4K Editing Monitor
  const monGroup = new THREE.Group();
  monGroup.position.set(-0.08, 0.79, -0.22);
  const monBase = new THREE.Mesh(createRoundedBoxGeometry(0.32, 0.018, 0.2, 0.01), brushedAlumMat);
  const monNeck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.04), brushedAlumMat);
  monNeck.position.set(0, 0.15, -0.05);
  const monFrame = new THREE.Mesh(createRoundedBoxGeometry(0.86, 0.5, 0.032, 0.012), matteBlackMat);
  monFrame.position.set(0, 0.39, -0.02);
  const monScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.81, 0.45),
    new THREE.MeshStandardMaterial({ map: monitorTex, emissive: 0xffffff, emissiveMap: monitorTex, emissiveIntensity: 0.82, roughness: 0.2 })
  );
  monScreen.position.set(0, 0.39, 0.002);
  monGroup.add(monBase, monNeck, monFrame, monScreen);
  deskGroup.add(monGroup);

  // Secondary Vertical Analytics Monitor
  const secMon = new THREE.Group();
  secMon.position.set(-0.74, 0.79, -0.14);
  secMon.rotation.y = 0.34;
  const secFrame = new THREE.Mesh(createRoundedBoxGeometry(0.34, 0.54, 0.028, 0.01), matteBlackMat);
  secFrame.position.set(0, 0.38, 0);
  const secScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.49),
    new THREE.MeshStandardMaterial({ map: secMonitorTex, emissive: 0xffffff, emissiveMap: secMonitorTex, emissiveIntensity: 0.75, roughness: 0.2 })
  );
  secScreen.position.set(0, 0.38, 0.018);
  secMon.add(secFrame, secScreen);
  deskGroup.add(secMon);

  // Tempered-Glass Gaming/Editing PC Tower
  const tower = new THREE.Group();
  tower.position.set(0.76, 0.79, -0.14);
  const towerBody = new THREE.Mesh(createRoundedBoxGeometry(0.24, 0.48, 0.44, 0.015), matteBlackMat);
  towerBody.position.y = 0.24;
  const gpuGlow = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.03, 0.24), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  gpuGlow.position.set(-0.115, 0.22, 0.04);
  const fanGlow = new THREE.Mesh(new THREE.CircleGeometry(0.052, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  fanGlow.rotation.y = -Math.PI / 2;
  fanGlow.position.set(-0.123, 0.34, -0.09);
  tower.add(towerBody, gpuGlow, fanGlow);
  deskGroup.add(tower);

  // Keyboard, Mousepad, Mouse, Boom Mic & Ring Light
  const deskPad = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.008, 0.34), new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.92 }));
  deskPad.position.set(-0.08, 0.792, 0.16);
  const keyboard = new THREE.Mesh(
    createRoundedBoxGeometry(0.4, 0.022, 0.14, 0.008),
    new THREE.MeshStandardMaterial({ map: keyboardTex, emissive: 0xffd28a, emissiveMap: keyboardTex, emissiveIntensity: 0.3, roughness: 0.45 })
  );
  keyboard.position.set(-0.16, 0.808, 0.17);
  const mouse = new THREE.Mesh(createRoundedBoxGeometry(0.068, 0.03, 0.115, 0.02), matteBlackMat);
  mouse.position.set(0.2, 0.81, 0.17);
  const micArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 6), matteBlackMat);
  micArm.position.set(-0.62, 1.05, 0.18);
  micArm.rotation.z = -0.35;
  const micCap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 8), matteBlackMat);
  micCap.position.set(-0.46, 1.24, 0.24);
  const ringStand = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 1.65, 6), matteBlackMat);
  ringStand.position.set(1.32, 0.82, -0.18);
  const ringHalo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 22), new THREE.MeshBasicMaterial({ color: 0xfff3d6 }));
  ringHalo.position.set(1.32, 1.84, -0.18);
  deskGroup.add(deskPad, keyboard, mouse, micArm, micCap, ringStand, ringHalo);

  // Ergonomic Swivel Chair
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-0.08, 0, 0.78);
  chairGroup.rotation.y = 0.26;
  const chairLeather = new THREE.MeshStandardMaterial({ color: 0x1c212b, roughness: 0.56 });
  const chairPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.42, 8), brushedAlumMat);
  chairPiston.position.y = 0.24;
  const seatCush = new THREE.Mesh(createRoundedBoxGeometry(0.54, 0.095, 0.52, 0.045), chairLeather);
  seatCush.position.y = 0.47;
  const backCush = new THREE.Mesh(createRoundedBoxGeometry(0.48, 0.72, 0.085, 0.05), chairLeather);
  backCush.position.set(0, 0.86, 0.24);
  backCush.rotation.x = 0.1;
  chairGroup.add(chairPiston, seatCush, backCush);
  deskGroup.add(chairGroup);

  // Acoustic Foam Panels behind PC
  const foamMat = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.96 });
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const tile = new THREE.Mesh(createRoundedBoxGeometry(0.36, 0.36, 0.04, 0.015), foamMat);
      tile.position.set(-0.68 + c * 0.42, 1.72 + r * 0.42, -0.58);
      deskGroup.add(tile);
    }
  }
  group.add(deskGroup);
  colliders.push({ minX: -10.95, maxX: -9.45, minZ: 35.1, maxZ: 38.2 });

  // --- PLUSH BED & NIGHTSTAND (South-Center of Bedroom, Z = 41.15) ---
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-5.8, 0.15, 41.15);
  bedGroup.rotation.y = Math.PI;

  const bedShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 3.4),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
  );
  bedShadow.rotation.x = -Math.PI / 2;
  bedShadow.position.y = 0.012;
  bedGroup.add(bedShadow);

  const bedFrame = new THREE.Mesh(createRoundedBoxGeometry(2.26, 0.24, 2.92, 0.04), walnutMat);
  bedFrame.position.set(0, 0.28, 0);
  const hbFrame = new THREE.Mesh(createRoundedBoxGeometry(2.34, 1.18, 0.11, 0.04), darkWalnutMat);
  hbFrame.position.set(0, 0.78, -1.48);
  bedGroup.add(bedFrame, hbFrame);

  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x4b423b, roughness: 0.88 });
  for (let t = 0; t < 6; t++) {
    const cushion = new THREE.Mesh(createRoundedBoxGeometry(0.34, 0.94, 0.09, 0.04), tuftMat);
    cushion.position.set(-0.88 + t * 0.352, 0.82, -1.41);
    bedGroup.add(cushion);
  }
  const mattress = new THREE.Mesh(createRoundedBoxGeometry(2.08, 0.28, 2.74, 0.08), linenMat);
  mattress.position.set(0, 0.51, 0.02);
  const foldedSheet = new THREE.Mesh(createRoundedBoxGeometry(2.12, 0.09, 0.36, 0.04), linenMat);
  foldedSheet.position.set(0, 0.66, -0.44);
  const duvetTop = new THREE.Mesh(createRoundedBoxGeometry(2.16, 0.16, 1.92, 0.07), duvetMat);
  duvetTop.position.set(0, 0.64, 0.5);
  const throwBlanket = new THREE.Mesh(
    createRoundedBoxGeometry(2.22, 0.07, 0.62, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xa14925, roughness: 0.94 })
  );
  throwBlanket.position.set(0, 0.715, 0.96);
  bedGroup.add(mattress, foldedSheet, duvetTop, throwBlanket);

  for (const sx of [-1.07, 1.07]) {
    const sideDrape = new THREE.Mesh(createRoundedBoxGeometry(0.11, 0.34, 1.88, 0.045), duvetMat);
    sideDrape.position.set(sx, 0.5, 0.5);
    bedGroup.add(sideDrape);
  }
  const footDrape = new THREE.Mesh(createRoundedBoxGeometry(2.16, 0.32, 0.12, 0.05), duvetMat);
  footDrape.position.set(0, 0.51, 1.44);
  bedGroup.add(footDrape);

  for (const px of [-0.52, 0.52]) {
    const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), linenMat);
    pillow.scale.set(1.06, 0.36, 0.62);
    pillow.position.set(px, 0.78, -1.16);
    pillow.rotation.x = 0.38;
    bedGroup.add(pillow);
  }
  [0xb45309, 0x3f6254].forEach((col, i) => {
    const cush = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }));
    cush.scale.set(1.0, 0.85, 0.42);
    cush.position.set(i === 0 ? -0.36 : 0.36, 0.8, -0.86);
    cush.rotation.set(0.28, i === 0 ? 0.18 : -0.18, 0);
    bedGroup.add(cush);
  });

  // Nightstand + Ceramic Table Lamp
  const nightGroup = new THREE.Group();
  nightGroup.position.set(1.52, 0, -1.18);
  const nightCab = new THREE.Mesh(createRoundedBoxGeometry(0.62, 0.56, 0.52, 0.025), walnutMat);
  nightCab.position.y = 0.32;
  const lampBase = new THREE.Mesh(
    new THREE.LatheGeometry([
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.09, 0.01),
      new THREE.Vector2(0.11, 0.12),
      new THREE.Vector2(0.05, 0.26),
    ], 12),
    new THREE.MeshStandardMaterial({ color: 0xd6cfc4, roughness: 0.28, metalness: 0.15 })
  );
  lampBase.position.set(0, 0.6, 0);
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.22, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xfbf3e4, emissive: 0xffb85c, emissiveIntensity: 1.25, side: THREE.DoubleSide })
  );
  lampShade.position.set(0, 0.98, 0);
  nightGroup.add(nightCab, lampBase, lampShade);
  bedGroup.add(nightGroup);
  group.add(bedGroup);
  colliders.push({ minX: -7.75, maxX: -4.55, minZ: 39.5, maxZ: 42.9 });

  // =========================================================================
  // REALISTIC HOLLOW 3D INTERACTIVE DOUBLE-DOOR WARDROBE (BEDROOM ALMIRAH)
  // (Recessed interior, warm top LED bar, hanging rod w/ kurta/hoodie/shirts,
  //  folded clothes stacks, DSLR camera bag, drawers, shoes & swinging mirror doors!)
  // =========================================================================
  const wardGroup = new THREE.Group();
  wardGroup.position.set(-9.8, 0.15, 42.42);
  const wardInnerMat = new THREE.MeshStandardMaterial({ color: 0xd9c8b4, roughness: 0.72 });
  const wardLedMat = new THREE.MeshBasicMaterial({ color: 0xffe6b3 });

  // Outer Walnut Shell + Recessed Warm-Oak Interior Cavity (opens toward -Z into Bedroom!)
  const wBack = new THREE.Mesh(new THREE.BoxGeometry(1.94, 2.52, 0.06), darkWalnutMat);
  wBack.position.set(0, 1.26, 0.34);
  const wBackIn = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 2.42), wardInnerMat);
  wBackIn.rotation.y = Math.PI;
  wBackIn.position.set(0, 1.26, 0.305);
  const wSideL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.52, 0.72), darkWalnutMat);
  wSideL.position.set(-0.94, 1.26, 0);
  const wSideR = wSideL.clone();
  wSideR.position.x = 0.94;
  const wTop = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 0.72), darkWalnutMat);
  wTop.position.set(0, 2.49, 0);
  const wBot = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.08, 0.72), darkWalnutMat);
  wBot.position.set(0, 0.04, 0);
  const wDivider = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.42, 0.64), walnutMat);
  wDivider.position.set(0, 1.26, 0.02);
  // Top warm cabinet LED strip
  const wLed = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.02, 0.04), wardLedMat);
  wLed.position.set(0, 2.44, -0.18);
  wardGroup.add(wBack, wBackIn, wSideL, wSideR, wTop, wBot, wDivider, wLed);

  // LEFT BAY (X ∈ [-0.90, -0.02]): Top Luggage Shelf + Chrome Hanging Rod + 5 Hanging Garments + Bottom Shoes!
  const topShelfL = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.035, 0.62), walnutMat);
  topShelfL.position.set(-0.46, 2.02, 0.02);
  const travelBag = new THREE.Mesh(
    createRoundedBoxGeometry(0.56, 0.26, 0.36, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 })
  );
  travelBag.position.set(-0.46, 2.18, 0.04);
  const hangRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.88, 8), brushedAlumMat);
  hangRod.rotation.z = Math.PI / 2;
  hangRod.position.set(-0.46, 1.88, 0.0);
  wardGroup.add(topShelfL, travelBag, hangRod);

  // 5 Hanging Outfits on Wooden Hangers (Denim Jacket, Amber Kurta, Olive Hoodie, Crisp White Shirt, Maroon Tee)
  const hangerClothes: [number, number, number][] = [
    [-0.78, 0x1d4ed8, 0.68], // Denim Jacket
    [-0.62, 0xd97706, 0.82], // Desi Amber Kurta
    [-0.46, 0x3f6212, 0.66], // Olive Hoodie
    [-0.3, 0xf1f5f9, 0.64],  // White Shirt
    [-0.14, 0x9f1239, 0.6],  // Maroon Tee
  ];
  hangerClothes.forEach(([hx, col, len]) => {
    const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 6), brushedAlumMat);
    hook.position.set(hx, 1.84, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.38), walnutMat);
    bar.position.set(hx, 1.79, 0);
    const garment = new THREE.Mesh(
      createRoundedBoxGeometry(0.075, len, 0.42, 0.024),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.82 })
    );
    garment.position.set(hx, 1.78 - len / 2, 0.01);
    wardGroup.add(hook, bar, garment);
  });

  // Shoe Rack Floor in Left Bay: Pair of White/Red Sneakers & Brown Loafers
  const sneakerMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 });
  const soleAccent = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
  const loaferMat = new THREE.MeshStandardMaterial({ color: 0x5c361d, roughness: 0.45 });
  for (const sx of [-0.74, -0.58]) {
    const shoe = new THREE.Mesh(createRoundedBoxGeometry(0.11, 0.09, 0.27, 0.03), sneakerMat);
    shoe.position.set(sx, 0.135, -0.02);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.025, 0.28), soleAccent);
    stripe.position.set(sx, 0.1, -0.02);
    wardGroup.add(shoe, stripe);
  }
  for (const sx of [-0.34, -0.18]) {
    const loafer = new THREE.Mesh(createRoundedBoxGeometry(0.105, 0.075, 0.27, 0.025), loaferMat);
    loafer.position.set(sx, 0.125, -0.02);
    wardGroup.add(loafer);
  }

  // RIGHT BAY (X ∈ [0.02, 0.90]): Folded Clothes Shelves + Vlogger Camera Bag + Cologne + 2 Built-In Drawers!
  for (const sy of [0.82, 1.32, 1.82]) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.035, 0.62), walnutMat);
    sh.position.set(0.46, sy, 0.02);
    wardGroup.add(sh);
  }
  // Top Shelf (Y = 1.84): Neatly Folded T-Shirt & Jeans Stacks
  const foldColorsA = [0x2563eb, 0xf59e0b, 0x0f766e, 0xe2e8f0];
  foldColorsA.forEach((col, i) => {
    const folded = new THREE.Mesh(
      createRoundedBoxGeometry(0.32, 0.068, 0.36, 0.02),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.88 })
    );
    folded.position.set(0.25, 1.88 + i * 0.072, 0.02);
    wardGroup.add(folded);
  });
  const foldColorsB = [0x1e293b, 0x334155, 0x475569];
  foldColorsB.forEach((col, i) => {
    const jean = new THREE.Mesh(
      createRoundedBoxGeometry(0.34, 0.08, 0.38, 0.02),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 })
    );
    jean.position.set(0.65, 1.885 + i * 0.084, 0.02);
    wardGroup.add(jean);
  });

  // Middle Shelf (Y = 1.34): Vlogger DSLR Camera Bag, Spare Lens & Cologne Bottle
  const camBag = new THREE.Mesh(
    createRoundedBoxGeometry(0.36, 0.24, 0.26, 0.035),
    new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.72 })
  );
  camBag.position.set(0.28, 1.46, 0.0);
  const spareLens = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.045, 0.14, 12), matteBlackMat);
  spareLens.position.set(0.58, 1.41, -0.04);
  const cologne = new THREE.Mesh(
    createRoundedBoxGeometry(0.075, 0.12, 0.045, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.3 })
  );
  cologne.position.set(0.76, 1.4, -0.06);
  wardGroup.add(camBag, spareLens, cologne);

  // Lower Shelf (Y = 0.84): More Folded Hoodies + Watch Box
  for (let i = 0; i < 3; i++) {
    const hoodieFold = new THREE.Mesh(
      createRoundedBoxGeometry(0.36, 0.08, 0.38, 0.02),
      new THREE.MeshStandardMaterial({ color: [0x991b1b, 0x15803d, 0x1e3a8a][i], roughness: 0.86 })
    );
    hoodieFold.position.set(0.28, 0.885 + i * 0.084, 0.02);
    wardGroup.add(hoodieFold);
  }
  const watchBox = new THREE.Mesh(createRoundedBoxGeometry(0.26, 0.08, 0.18, 0.015), darkWalnutMat);
  watchBox.position.set(0.68, 0.88, -0.02);
  wardGroup.add(watchBox);

  // 2 Built-in Wooden Drawers under Right Bay (Y ∈ [0.08 .. 0.78])
  for (let d = 0; d < 2; d++) {
    const dy = 0.26 + d * 0.34;
    const drw = new THREE.Mesh(createRoundedBoxGeometry(0.84, 0.3, 0.56, 0.016), walnutMat);
    drw.position.set(0.46, dy, 0.0);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 8), brushedBrassMat);
    knob.rotation.z = Math.PI / 2;
    knob.position.set(0.46, dy + 0.02, -0.295);
    wardGroup.add(drw, knob);
  }

  // Hinged Swinging Left & Right Wardrobe Doors (Pivot on North face Z = 42.06 so they swing OUT cleanly!)
  const wardrobeLeftPivot = new THREE.Group();
  wardrobeLeftPivot.position.set(-10.74, 0.15, 42.06);
  const wDoorL = new THREE.Mesh(createRoundedBoxGeometry(0.92, 2.42, 0.055, 0.016), darkWalnutMat);
  wDoorL.position.set(0.46, 1.26, 0);
  const wInsetL = new THREE.Mesh(createRoundedBoxGeometry(0.72, 2.08, 0.068, 0.012), walnutMat);
  wInsetL.position.set(0.46, 1.26, 0);
  const wPullL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), brushedBrassMat);
  wPullL.position.set(0.84, 1.24, -0.055);
  wardrobeLeftPivot.add(wDoorL, wInsetL, wPullL);

  const wardrobeRightPivot = new THREE.Group();
  wardrobeRightPivot.position.set(-8.86, 0.15, 42.06);
  const wDoorR = new THREE.Mesh(createRoundedBoxGeometry(0.92, 2.42, 0.055, 0.016), darkWalnutMat);
  wDoorR.position.set(-0.46, 1.26, 0);
  const mirrorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 2.12),
    new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.06, metalness: 0.92 })
  );
  mirrorGlass.rotation.y = Math.PI;
  mirrorGlass.position.set(-0.46, 1.26, -0.035);
  const wPullR = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), brushedBrassMat);
  wPullR.position.set(-0.84, 1.24, -0.055);
  wardrobeRightPivot.add(wDoorR, mirrorGlass, wPullR);

  group.add(wardGroup, wardrobeLeftPivot, wardrobeRightPivot);
  colliders.push({ minX: -10.85, maxX: -8.8, minZ: 41.98, maxZ: 42.9 });

  const acBody = new THREE.Mesh(
    createRoundedBoxGeometry(1.18, 0.32, 0.26, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.3, metalness: 0.1 })
  );
  acBody.position.set(-5.8, 3.12, 42.72);
  group.add(acBody);

  // Helper for Modern Ceiling Fans
  const buildCeilingFan = (fx: number, fz: number): THREE.Group => {
    const root = new THREE.Group();
    root.position.set(fx, H, fz);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), brushedBrassMat);
    rod.position.y = -0.22;
    const blades = new THREE.Group();
    blades.position.y = -0.44;
    blades.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.09, 12), darkWalnutMat));
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(createRoundedBoxGeometry(0.92, 0.016, 0.15, 0.02), walnutMat);
      const a = (i * Math.PI * 2) / 3;
      blade.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
      blade.rotation.y = -a;
      blades.add(blade);
    }
    root.add(rod, blades);
    group.add(root);
    return blades;
  };
  const fanBlades = buildCeilingFan(-6.4, 37.8);
  const livingFanBlades = buildCeilingFan(1.8, 38.6);

  // =========================================================================
  // 3. ROOM 2: UPGRADED TV LOUNGE, DINING & MODULAR INDIAN KITCHEN (X ∈ [-2, 7])
  // =========================================================================
  const livRug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 2.5),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.96 })
  );
  livRug.rotation.x = -Math.PI / 2;
  livRug.position.set(0.85, 0.165, 39.55);
  group.add(livRug);

  // Plush L-Shaped Fabric Sofa + Colorful Cushions
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x3b4859, roughness: 0.9 });
  const sofaBase = new THREE.Mesh(createRoundedBoxGeometry(2.65, 0.42, 0.96, 0.06), sofaMat);
  sofaBase.position.set(0.8, 0.38, 41.68);
  const sofaBack = new THREE.Mesh(createRoundedBoxGeometry(2.65, 0.68, 0.24, 0.06), sofaMat);
  sofaBack.position.set(0.8, 0.78, 42.06);
  const sofaChaise = new THREE.Mesh(createRoundedBoxGeometry(0.92, 0.42, 1.6, 0.06), sofaMat);
  sofaChaise.position.set(-0.08, 0.38, 40.98);
  const sofaArmR = new THREE.Mesh(createRoundedBoxGeometry(0.2, 0.56, 0.96, 0.04), sofaMat);
  sofaArmR.position.set(2.04, 0.48, 41.68);
  group.add(sofaBase, sofaBack, sofaChaise, sofaArmR);

  // Throw Pillows on Sofa
  const pillowColors = [0xd97706, 0x0f766e, 0xe11d48, 0xf59e0b];
  pillowColors.forEach((col, i) => {
    const p = new THREE.Mesh(
      createRoundedBoxGeometry(0.36, 0.34, 0.12, 0.05),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 })
    );
    p.position.set(0.05 + i * 0.56, 0.76, 41.82);
    p.rotation.set(-0.22, (i - 1.5) * 0.14, (i % 2 === 0 ? 1 : -1) * 0.08);
    group.add(p);
  });
  colliders.push({ minX: -0.6, maxX: 2.2, minZ: 40.15, maxZ: 42.3 });

  // Walnut Coffee Table with Serving Tray & Ceramic Chai Cups
  const coffeeTop = new THREE.Mesh(createRoundedBoxGeometry(1.32, 0.06, 0.74, 0.025), walnutMat);
  coffeeTop.position.set(1.12, 0.54, 39.68);
  group.add(coffeeTop);
  for (const cx of [0.56, 1.68]) {
    for (const cz of [39.4, 39.96]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.4, 7), matteBlackMat);
      leg.position.set(cx, 0.34, cz);
      group.add(leg);
    }
  }
  const tray = new THREE.Mesh(createRoundedBoxGeometry(0.46, 0.025, 0.3, 0.01), darkWalnutMat);
  tray.position.set(1.08, 0.585, 39.66);
  const cupMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.085, 10), cupMat);
  cup1.position.set(0.98, 0.64, 39.65);
  const cup2 = cup1.clone();
  cup2.position.set(1.16, 0.64, 39.69);
  group.add(tray, cup1, cup2);
  colliders.push({ minX: 0.42, maxX: 1.82, minZ: 39.25, maxZ: 40.1 });

  // Upgraded Entertainment Wall: Vertical Walnut Slats + 65" Smart TV + Soundbar + Potted Plant
  for (let s = 0; s < 10; s++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.65, 0.06), walnutMat);
    slat.position.set(-1.87, 1.55, 34.0 + s * 0.26);
    group.add(slat);
  }
  const tvConsole = new THREE.Mesh(createRoundedBoxGeometry(0.48, 0.46, 2.35, 0.025), darkWalnutMat);
  tvConsole.position.set(-1.62, 0.44, 35.15);
  const soundbar = new THREE.Mesh(createRoundedBoxGeometry(0.12, 0.08, 1.12, 0.02), matteBlackMat);
  soundbar.position.set(-1.58, 0.72, 35.15);
  const tvBody = new THREE.Mesh(createRoundedBoxGeometry(0.06, 0.98, 1.72, 0.02), matteBlackMat);
  tvBody.position.set(-1.82, 1.58, 35.15);
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.64, 0.9),
    new THREE.MeshStandardMaterial({ map: tvTex, emissive: 0xffffff, emissiveMap: tvTex, emissiveIntensity: 0.85, roughness: 0.18 })
  );
  tvScreen.rotation.y = Math.PI / 2;
  tvScreen.position.set(-1.785, 1.58, 35.15);
  group.add(tvConsole, soundbar, tvBody, tvScreen);

  colliders.push({ minX: -1.95, maxX: -1.32, minZ: 33.8, maxZ: 36.4 });

  // Framed Wall Art above Sofa
  const addArt = (tex: THREE.CanvasTexture, x: number, y: number, z: number, ry: number) => {
    const f = new THREE.Mesh(createRoundedBoxGeometry(0.74, 0.98, 0.04, 0.012), matteBlackMat);
    f.position.set(x, y, z);
    f.rotation.y = ry;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.9), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32 }));
    p.position.z = 0.024;
    f.add(p);
    group.add(f);
  };
  addArt(poster1Tex, 0.25, 2.15, 42.82, Math.PI);
  addArt(poster2Tex, 1.38, 2.15, 42.82, Math.PI);

  // --- DETAILED MODULAR INDIAN KITCHEN (Southeast Corner X ∈ [3.2, 6.8], Z ∈ [39.6, 42.8]) ---
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x1d2129, roughness: 0.22, metalness: 0.22 });
  const tileWallMat = new THREE.MeshStandardMaterial({ map: backsplashTex, roughness: 0.28 });

  // Main South Kitchen Counter + Granite Top + Ceramic Subway Tile Backsplash
  const kitchenCab = new THREE.Mesh(createRoundedBoxGeometry(3.4, 0.88, 0.82, 0.02), darkWalnutMat);
  kitchenCab.position.set(5.1, 0.59, 42.38);
  const kitchenTop = new THREE.Mesh(createRoundedBoxGeometry(3.46, 0.06, 0.88, 0.015), graniteMat);
  kitchenTop.position.set(5.1, 1.05, 42.38);
  const backsplash = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.92), tileWallMat);
  backsplash.rotation.y = Math.PI;
  backsplash.position.set(5.1, 1.54, 42.82);

  // Side Return L-Counter along East Wall (X = 6.45) with Stainless Sink & Chrome Faucet
  const sideCab = new THREE.Mesh(createRoundedBoxGeometry(0.76, 0.88, 1.45, 0.02), darkWalnutMat);
  sideCab.position.set(6.42, 0.59, 41.25);
  const sideTop = new THREE.Mesh(createRoundedBoxGeometry(0.82, 0.06, 1.5, 0.015), graniteMat);
  sideTop.position.set(6.42, 1.05, 41.25);
  const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.58), brushedAlumMat);
  sinkBasin.position.set(6.4, 1.08, 41.22);
  const faucetPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.26, 8), brushedAlumMat);
  faucetPipe.position.set(6.68, 1.22, 41.22);
  const faucetSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), brushedAlumMat);
  faucetSpout.rotation.z = Math.PI / 2;
  faucetSpout.position.set(6.6, 1.34, 41.22);

  // 3-Burner Glass Gas Hob + Brass Cooking Kadhai + Brushed-Steel Chimney Hood
  const gasHob = new THREE.Mesh(createRoundedBoxGeometry(0.86, 0.04, 0.54, 0.01), matteBlackMat);
  gasHob.position.set(4.85, 1.1, 42.36);
  for (const bx of [4.62, 4.85, 5.08]) {
    const burner = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 6, 12), brushedBrassMat);
    burner.rotation.x = Math.PI / 2;
    burner.position.set(bx, 1.13, 42.36);
    group.add(burner);
  }
  const kadhai = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.11, 0.14, 14),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.26, metalness: 0.84 })
  );
  kadhai.position.set(4.62, 1.2, 42.36);

  const chimneyHood = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.48, 0.36, 4), brushedAlumMat);
  chimneyHood.rotation.y = Math.PI / 4;
  chimneyHood.position.set(4.85, 2.02, 42.44);
  const chimneyDuct = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.5, 0.24), brushedAlumMat);
  chimneyDuct.position.set(4.85, 2.95, 42.56);

  // Overhead Modular Cabinets + Masala Spice Jars
  const upperCabL = new THREE.Mesh(createRoundedBoxGeometry(0.95, 0.72, 0.44, 0.02), walnutMat);
  upperCabL.position.set(3.85, 2.38, 42.62);
  const upperCabR = new THREE.Mesh(createRoundedBoxGeometry(1.1, 0.72, 0.44, 0.02), walnutMat);
  upperCabR.position.set(5.95, 2.38, 42.62);
  for (let j = 0; j < 4; j++) {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.13, 8),
      new THREE.MeshStandardMaterial({ color: [0xd97706, 0xdc2626, 0xca8a04, 0x15803d][j], roughness: 0.35 })
    );
    jar.position.set(3.65 + j * 0.14, 1.15, 42.52);
    group.add(jar);
  }

  // =========================================================================
  // REALISTIC HOLLOW 3D INTERACTIVE DOUBLE-DOOR REFRIGERATOR
  // (True recessed inner cavity, LED light bar, glass shelves, crisper drawer,
  //  milk/lassi/tiffin/veggies/ice-cream + swinging inner door bottle racks!)
  // =========================================================================
  const fridgeInnerMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
  const fridgeGlassMat = new THREE.MeshStandardMaterial({
    color: 0xcbe7f8,
    transparent: true,
    opacity: 0.45,
    roughness: 0.12,
    metalness: 0.15,
  });
  const fridgeDrawerMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.38,
    roughness: 0.15,
  });
  const fridgeLedMat = new THREE.MeshBasicMaterial({ color: 0xf0f9ff });
  const fridgeSealMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.75 });

  // Outer Shell & Recessed Cavity centered at X=6.42, Z=39.92 (front opening faces -X at X=6.00)
  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(6.42, 0.15, 39.92);

  // Back Wall (East side, inner depth = 0.72m)
  const fBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.08, 0.86), brushedAlumMat);
  fBack.position.set(0.39, 1.04, 0);
  const fBackInner = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.94), fridgeInnerMat);
  fBackInner.rotation.y = -Math.PI / 2;
  fBackInner.position.set(0.345, 1.04, 0);

  // Left (North) & Right (South) Outer + Inner Side Walls
  const fSideN = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.08, 0.06), brushedAlumMat);
  fSideN.position.set(0, 1.04, -0.4);
  const fSideS = fSideN.clone();
  fSideS.position.z = 0.4;
  const fSideNInner = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.94), fridgeInnerMat);
  fSideNInner.position.set(-0.02, 1.04, -0.368);
  const fSideSInner = fSideNInner.clone();
  fSideSInner.rotation.y = Math.PI;
  fSideSInner.position.z = 0.368;

  // Top Ceiling, Bottom Base, and Freezer-Fridge Horizontal Divider
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.74), brushedAlumMat);
  fTop.position.set(0, 2.045, 0);
  const fBot = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.74), brushedAlumMat);
  fBot.position.set(0, 0.04, 0);
  const fDivider = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.74), fridgeInnerMat);
  fDivider.position.set(0.01, 1.5, 0);

  // Crisp Cool-White Interior LED Light Strips (Upper Freezer + Main Fridge Ceiling)
  const fLedMain = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.48), fridgeLedMat);
  fLedMain.position.set(0.05, 1.455, 0);
  const fLedBack = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.85, 0.05), fridgeLedMat);
  fLedBack.position.set(0.335, 0.98, 0);

  // 3 Tempered Glass Shelves + Brushed-Silver Front Trims inside Main Fridge
  for (const sy of [0.56, 0.9, 1.2]) {
    const glassShelf = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.018, 0.72), fridgeGlassMat);
    glassShelf.position.set(0.0, sy, 0);
    const shelfTrim = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.026, 0.72), brushedAlumMat);
    shelfTrim.position.set(-0.34, sy, 0);
    fridgeGroup.add(glassShelf, shelfTrim);
  }

  // Bottom Transparent Crisper Vegetable Drawer + Fresh Indian Produce Inside!
  const crisperBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 0.68), fridgeDrawerMat);
  crisperBox.position.set(0.0, 0.25, 0);
  const crisperHandle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.24), brushedAlumMat);
  crisperHandle.position.set(-0.32, 0.34, 0);
  fridgeGroup.add(crisperBox, crisperHandle);

  const vegSpecs: [number, number, number, number, number][] = [
    [-0.08, 0.17, -0.18, 0.075, 0xdc2626], // Tomatoes
    [0.08, 0.17, -0.12, 0.072, 0xef4444],
    [-0.02, 0.18, 0.04, 0.085, 0x16a34a],  // Cabbage / Greens
    [0.12, 0.17, 0.16, 0.07, 0xfacc15],    // Lemons
    [-0.12, 0.16, 0.18, 0.068, 0xf97316],  // Oranges
  ];
  vegSpecs.forEach(([vx, vy, vz, vr, col]) => {
    const veg = new THREE.Mesh(
      new THREE.SphereGeometry(vr, 8, 6),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
    );
    veg.position.set(vx, vy, vz);
    fridgeGroup.add(veg);
  });

  // Shelf 1 (Y = 0.57): Stainless Steel Indian Tiffin Dabba + Glass Bowl + Milk Tetra Pack
  const steelBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.12, 12), brushedAlumMat);
  steelBowl.position.set(-0.04, 0.63, -0.18);
  const milkCarton = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.22, 0.09),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 })
  );
  milkCarton.position.set(0.06, 0.68, 0.18);
  const butterDish = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.055, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.35 })
  );
  butterDish.position.set(-0.1, 0.6, 0.06);
  fridgeGroup.add(steelBowl, milkCarton, butterDish);

  // Shelf 2 (Y = 0.91): Chilled Mango Lassi Pitcher & Tall Cold Drink Bottles with Caps!
  const lassiSpecs: [number, number, number][] = [
    [-0.08, -0.22, 0xf59e0b], // Mango Lassi 1
    [-0.08, -0.09, 0xfbbf24], // Mango Lassi 2
    [0.06, -0.16, 0xf97316],  // Orange Juice
    [-0.06, 0.1, 0x10b981],   // Mint Chaas
    [0.08, 0.2, 0xdc2626],    // Cold Cola
  ];
  const capMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
  lassiSpecs.forEach(([bx, bz, col]) => {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.045, 0.2, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.22 })
    );
    body.position.set(bx, 1.01, bz);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.036, 0.045, 8), capMat);
    neck.position.set(bx, 1.13, bz);
    fridgeGroup.add(body, neck);
  });

  // Shelf 3 (Y = 1.21): Egg Tray + Chilled Yogurt Cups + Watermelon Slice
  const eggTray = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.03, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
  );
  eggTray.position.set(-0.04, 1.23, -0.14);
  fridgeGroup.add(eggTray);
  for (let ex = 0; ex < 2; ex++) {
    for (let ez = 0; ez < 3; ez++) {
      const egg = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 7, 6),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 })
      );
      egg.scale.set(1, 1.28, 1);
      egg.position.set(-0.09 + ex * 0.09, 1.26, -0.23 + ez * 0.09);
      fridgeGroup.add(egg);
    }
  }
  const curdCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.055, 0.11, 10),
    new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.35 })
  );
  curdCup.position.set(0.04, 1.27, 0.18);
  fridgeGroup.add(curdCup);

  // Upper Freezer Compartment (Y = 1.54..1.98): Ice Cream Tub + Blue Ice Cube Trays + Frost Back Vent
  const freezerShelf = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.016, 0.72), fridgeGlassMat);
  freezerShelf.position.set(0, 1.74, 0);
  const iceCreamTub = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.14, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.4 })
  );
  iceCreamTub.position.set(-0.04, 1.6, -0.14);
  const iceTray = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.045, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
  );
  iceTray.position.set(0.02, 1.78, 0.14);
  fridgeGroup.add(
    fBack, fBackInner, fSideN, fSideS, fSideNInner, fSideSInner,
    fTop, fBot, fDivider, fLedMain, fLedBack, freezerShelf, iceCreamTub, iceTray
  );

  // Hinged Swinging Refrigerator Door WITH Inner Molded Bottle Balconies & Gasket Seal!
  const fridgeDoorPivot = new THREE.Group();
  fridgeDoorPivot.position.set(5.98, 0.15, 39.5);

  const fridgeDoorLeaf = new THREE.Mesh(createRoundedBoxGeometry(0.075, 2.06, 0.85, 0.02), brushedAlumMat);
  fridgeDoorLeaf.position.set(0, 1.04, 0.425);
  // White rubber magnetic door seal & inner door liner
  const doorInnerLiner = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.96, 0.76), fridgeSealMat);
  doorInnerLiner.position.set(0.042, 1.04, 0.425);
  const fridgeDoorSplit = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.026, 0.84), matteBlackMat);
  fridgeDoorSplit.position.set(-0.005, 1.5, 0.425);
  const fridgeHandleTop = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.34, 0.035), matteBlackMat);
  fridgeHandleTop.position.set(-0.058, 1.74, 0.74);
  const fridgeHandleBot = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.56, 0.035), matteBlackMat);
  fridgeHandleBot.position.set(-0.058, 1.08, 0.74);

  // 3 Inner Door Bottle Racks (Balconies) + Soda Cans / Sauce Bottles that swing OUT with the door!
  for (const ry of [0.55, 1.02, 1.65]) {
    const rackBase = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.68), fridgeInnerMat);
    rackBase.position.set(0.1, ry, 0.425);
    const rackRail = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.08, 0.68), fridgeGlassMat);
    rackRail.position.set(0.15, ry + 0.045, 0.425);
    fridgeDoorPivot.add(rackBase, rackRail);
  }
  // Sauce & Soda cans sitting inside lower door balcony
  for (const [rz, col, h] of [
    [0.24, 0xdc2626, 0.19], // Ketchup
    [0.4, 0x16a34a, 0.17],  // Green Chutney
    [0.56, 0x2563eb, 0.14], // Soda Can
  ] as const) {
    const item = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, h, 8),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 })
    );
    item.position.set(0.1, 0.56 + h / 2, rz);
    fridgeDoorPivot.add(item);
  }

  fridgeDoorPivot.add(fridgeDoorLeaf, doorInnerLiner, fridgeDoorSplit, fridgeHandleTop, fridgeHandleBot);

  group.add(
    kitchenCab, kitchenTop, backsplash, sideCab, sideTop, sinkBasin,
    faucetPipe, faucetSpout, gasHob, kadhai, chimneyHood, chimneyDuct,
    upperCabL, upperCabR, fridgeGroup, fridgeDoorPivot
  );

  // Exact L-shaped kitchen cabinet colliders ONLY — open kitchen floor is 100% freely walkable!
  colliders.push({ minX: 3.38, maxX: 6.9, minZ: 41.94, maxZ: 42.9 });
  colliders.push({ minX: 5.96, maxX: 6.9, minZ: 39.46, maxZ: 42.0 });

  // 4-Seater Walnut Dining Table with 4 Chairs & Ceramic Fruit Bowl
  const diningTop = new THREE.Mesh(createRoundedBoxGeometry(1.62, 0.065, 0.98, 0.025), walnutMat);
  diningTop.position.set(4.55, 0.88, 36.65);
  const fruitBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.1, 0.09, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.24 })
  );
  fruitBowl.position.set(4.55, 0.96, 36.65);
  group.add(diningTop, fruitBowl);
  for (const dx of [3.86, 5.24]) {
    for (const dz of [36.25, 37.05]) {
      const dl = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.74, 7), darkWalnutMat);
      dl.position.set(dx, 0.51, dz);
      group.add(dl);
    }
  }
  // 4 Proper Dining Chairs tucked neatly around the dining table
  for (const [cx, cz, ry] of [
    [4.15, 35.95, 0],
    [4.95, 35.95, 0],
    [4.15, 37.35, Math.PI],
    [4.95, 37.35, Math.PI],
  ] as const) {
    const ch = new THREE.Group();
    ch.position.set(cx, 0.15, cz);
    ch.rotation.y = ry;
    const cSeat = new THREE.Mesh(createRoundedBoxGeometry(0.42, 0.05, 0.42, 0.02), sofaMat);
    cSeat.position.y = 0.46;
    const cBack = new THREE.Mesh(createRoundedBoxGeometry(0.42, 0.46, 0.05, 0.02), darkWalnutMat);
    cBack.position.set(0, 0.71, -0.19);
    const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 6), darkWalnutMat);
    cLeg.position.y = 0.22;
    ch.add(cSeat, cBack, cLeg);
    group.add(ch);
  }
  colliders.push({ minX: 3.65, maxX: 5.45, minZ: 35.65, maxZ: 37.65 });

  // =========================================================================
  // 4. FRONT GARDEN, SIDE WALKWAYS, FURNISHED BACKYARD PATIO, CARPORT & MAIN GATE
  //    (Full 360-degree walkable villa compound: X ∈ [-14.2..12.0], Z ∈ [14.0..54.0]!)
  // =========================================================================
  const frontLawn = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 18.6), lawnMat);
  frontLawn.rotation.x = -Math.PI / 2;
  frontLawn.position.set(-5.3, 0.05, 23.35);
  frontLawn.receiveShadow = true;
  group.add(frontLawn);

  // Lush West & East Side Garden Walkways wrapping around Villa #14 to the Backyard!
  const westSideLawn = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 11.4), lawnMat);
  westSideLawn.rotation.x = -Math.PI / 2;
  westSideLawn.position.set(-12.7, 0.05, 38.0);
  westSideLawn.receiveShadow = true;
  group.add(westSideLawn);

  const westSidePath = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 21.5), pavingMat);
  westSidePath.rotation.x = -Math.PI / 2;
  westSidePath.position.set(-12.6, 0.068, 37.8);
  westSidePath.receiveShadow = true;
  group.add(westSidePath);

  const eastSidePath = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 11.4), pavingMat);
  eastSidePath.rotation.x = -Math.PI / 2;
  eastSidePath.position.set(9.6, 0.068, 38.0);
  eastSidePath.receiveShadow = true;
  group.add(eastSidePath);

  // Complete Lush Backyard Lawn behind Villa #14 (Z ∈ [43.2 .. 53.9], X ∈ [-14.1 .. 11.9])
  const backLawn = new THREE.Mesh(new THREE.PlaneGeometry(26.0, 10.7), lawnMat);
  backLawn.rotation.x = -Math.PI / 2;
  backLawn.position.set(-1.1, 0.05, 48.55);
  backLawn.receiveShadow = true;
  group.add(backLawn);

  // Raised Backyard Stone Patio Deck behind the House
  const backPatioDeck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.12, 5.4), pavingMat);
  backPatioDeck.position.set(-2.0, 0.06, 46.2);
  backPatioDeck.receiveShadow = true;
  group.add(backPatioDeck);

  // Stepping-Stone Path from Backyard Patio to Rear Garden Archway (Z = 54.0 -> South Ring Road!)
  for (let s = 0; s < 4; s++) {
    const stone = new THREE.Mesh(createRoundedBoxGeometry(1.65, 0.05, 0.72, 0.04), stoneCladMat);
    stone.position.set(-1.6, 0.065, 49.55 + s * 1.2);
    stone.receiveShadow = true;
    group.add(stone);
  }

  // Backyard Teak Pergola Frame + Warm Hanging String-Light Bulbs
  for (const px of [-5.8, 1.8]) {
    for (const pz of [44.2, 48.5]) {
      const pPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.85, 0.16), darkWalnutMat);
      pPost.position.set(px, 1.54, pz);
      pPost.castShadow = true;
      group.add(pPost);
      colliders.push({ minX: px - 0.12, maxX: px + 0.12, minZ: pz - 0.12, maxZ: pz + 0.12 });
    }
  }
  for (let b = 0; b < 6; b++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.1, 0.14), walnutMat);
    beam.position.set(-2.0, 3.0, 44.3 + b * 0.82);
    group.add(beam);
  }
  for (let l = 0; l < 5; l++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 6), sconceGlowMat);
    bulb.position.set(-4.8 + l * 1.4, 2.86, 46.35);
    group.add(bulb);
  }

  // Furnished Backyard Outdoor Chai Lounge (Round Patio Table + Brass Kettle + 3 Wicker/Teak Chairs)
  const patioTableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.06, 16), walnutMat);
  patioTableTop.position.set(-2.0, 0.76, 46.4);
  const patioTableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.64, 10), darkWalnutMat);
  patioTableLeg.position.set(-2.0, 0.44, 46.4);
  const patioPot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 10), brushedBrassMat);
  patioPot.position.set(-2.05, 0.87, 46.42);
  group.add(patioTableTop, patioTableLeg, patioPot);
  colliders.push({ minX: -2.75, maxX: -1.25, minZ: 45.65, maxZ: 47.15 });

  const patioChairAngles = [-0.55, 1.55, 3.55];
  patioChairAngles.forEach((ang) => {
    const cg = new THREE.Group();
    const cx = -2.0 + Math.cos(ang) * 1.38;
    const cz = 46.4 + Math.sin(ang) * 1.38;
    cg.position.set(cx, 0.12, cz);
    cg.rotation.y = -ang - Math.PI / 2;
    const seat = new THREE.Mesh(createRoundedBoxGeometry(0.58, 0.08, 0.54, 0.03), walnutMat);
    seat.position.y = 0.46;
    const cushion = new THREE.Mesh(createRoundedBoxGeometry(0.52, 0.06, 0.48, 0.03), linenMat);
    cushion.position.y = 0.52;
    const back = new THREE.Mesh(createRoundedBoxGeometry(0.56, 0.5, 0.07, 0.03), darkWalnutMat);
    back.position.set(0, 0.76, -0.24);
    const legA = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.48), darkWalnutMat);
    legA.position.set(-0.24, 0.22, 0);
    const legB = legA.clone();
    legB.position.x = 0.24;
    cg.add(seat, cushion, back, legA, legB);
    group.add(cg);
  });

  // Outdoor Backyard Stone Barbecue & Planter Counter (East Patio Side)
  const bbqCounter = new THREE.Mesh(createRoundedBoxGeometry(1.75, 0.92, 0.72, 0.03), stoneCladMat);
  bbqCounter.position.set(4.8, 0.52, 44.35);
  const bbqTop = new THREE.Mesh(createRoundedBoxGeometry(1.82, 0.06, 0.78, 0.02), graniteMat);
  bbqTop.position.set(4.8, 1.0, 44.35);
  const bbqGrill = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.44), matteBlackMat);
  bbqGrill.position.set(4.6, 1.05, 44.35);
  group.add(bbqCounter, bbqTop, bbqGrill);
  colliders.push({ minX: 3.85, maxX: 5.75, minZ: 43.9, maxZ: 44.82 });

  const gardenWalk = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 18.0), pavingMat);
  gardenWalk.rotation.x = -Math.PI / 2;
  gardenWalk.position.set(0.9, 0.068, 23.35);
  gardenWalk.receiveShadow = true;
  group.add(gardenWalk);

  // Driveway sits cleanly inside compound up to gate threshold (Z ∈ [14.08..32.88], X ∈ [3.55..11.85])
  const driveway = new THREE.Mesh(new THREE.PlaneGeometry(8.3, 18.8), pavingMat);
  driveway.rotation.x = -Math.PI / 2;
  driveway.position.set(7.7, 0.072, 23.48);
  driveway.receiveShadow = true;
  group.add(driveway);

  // Clean Stone Gate Threshold Apron connecting driveway smoothly to the street (no overlap with asphalt!)
  const gateApron = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.05, 0.8), stoneCladMat);
  gateApron.position.set(6.6, 0.045, 13.95);
  gateApron.receiveShadow = true;
  group.add(gateApron);

  // Sleek Modern Carport Pergola Canopy
  for (const px of [4.2, 11.1]) {
    for (const pz of [19.6, 27.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.05, 0.18), matteBlackMat);
      post.position.set(px, 1.52, pz);
      post.castShadow = true;
      group.add(post);
      colliders.push({ minX: px - 0.14, maxX: px + 0.14, minZ: pz - 0.14, maxZ: pz + 0.14 });
    }
  }
  const carportRoof = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.16, 8.6), darkWalnutMat);
  carportRoof.position.set(7.65, 3.12, 23.6);
  carportRoof.castShadow = true;
  group.add(carportRoof);

  // Organic Multi-Tier Neem Garden Trees with Photorealistic Fissured Bark & Lush Leaf Canopy!
  const trunkMat = new THREE.MeshStandardMaterial({
    map: treePbr.bark.map,
    bumpMap: treePbr.bark.bumpMap,
    bumpScale: 0.045,
    roughness: 0.94,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    map: foliageTex,
    bumpMap: treePbr.foliage.bumpMap,
    bumpScale: 0.032,
    roughness: 0.86,
  });
  bumpMaterials.push(trunkMat, foliageMat);
  const gardenTreeGroup = new THREE.Group();
  const gardenTreeSpots: readonly [number, number, number][] = [
    [-9.2, 23.6, 1.0],
    [-4.8, 18.2, 0.9],
    [-11.2, 17.8, 1.02],
    [-11.4, 51.4, 1.05],
    [9.6, 51.2, 1.02],
    [11.0, 48.2, 0.88],
  ];
  for (const [tx, tz, s] of gardenTreeSpots) {
    gardenTreeGroup.add(createOrganicNeemTree(tx, tz, s, trunkMat, foliageMat));
    colliders.push({ minX: tx - 0.42, maxX: tx + 0.42, minZ: tz - 0.42, maxZ: tz + 0.42 });
  }
  group.add(gardenTreeGroup);

  // Garden borders left clean here — populated with real photogrammetry Poly Haven shrubs, ferns & terracotta planters!

  // Garden Bench & Warm Pathway Bollards (Front + Backyard!)
  const benchSeat = new THREE.Mesh(createRoundedBoxGeometry(1.55, 0.08, 0.48, 0.02), walnutMat);
  benchSeat.position.set(-3.2, 0.5, 24.0);
  benchSeat.rotation.y = Math.PI / 2;
  group.add(benchSeat);

  for (const [bx, bz] of [
    [-0.45, 17.5],
    [-0.45, 22.5],
    [-0.45, 27.5],
    [-11.8, 35.5],
    [-11.8, 42.5],
    [8.2, 35.5],
    [8.2, 42.5],
    [-3.1, 50.8],
    [0.1, 50.8],
  ] as const) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.65, 7), matteBlackMat);
    post.position.set(bx, 0.33, bz);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.14, 7), sconceGlowMat);
    glow.position.set(bx, 0.58, bz);
    group.add(post, glow);
  }

  // Compound Boundary Walls — Exact Non-Overlapping Butt Joints (X ∈ [-14.2..12.0], Z ∈ [14.0..54.0])
  const wallH = 1.85;
  // West & East Side Walls spanning from Front Wall (Z=14.17) all the way back to Rear Wall (Z=53.83)
  addWall(0.32, wallH, 39.66, -14.2, wallH / 2, 34.0, extWallMat);
  addWall(0.32, wallH, 39.66, 12.0, wallH / 2, 34.0, extWallMat);
  // Rear Boundary Wall (Z = 54.0) with a wide 4.0m Open Garden Archway at X ∈ [-3.6..0.4] leading onto South Ring Road!
  addWall(10.56, wallH, 0.32, -9.08, wallH / 2, 54.0, extWallMat);
  addWall(11.56, wallH, 0.32, 6.38, wallH / 2, 54.0, extWallMat);

  // Rear Garden Archway Pillars, Overhead Arch & Interactive Swinging Backyard Garden Gate!
  for (const rx of [-3.65, 0.45]) {
    const rPillar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.35, 0.56), stoneCladMat);
    rPillar.position.set(rx, 1.175, 54.0);
    rPillar.castShadow = true;
    const rGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 7), sconceGlowMat);
    rGlobe.position.set(rx, 2.52, 54.0);
    group.add(rPillar, rGlobe);
    colliders.push({ minX: rx - 0.3, maxX: rx + 0.3, minZ: 53.7, maxZ: 54.3 });
  }
  const rearArchBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.18), matteBlackMat);
  rearArchBar.position.set(-1.6, 2.48, 54.0);
  group.add(rearArchBar);

  const makeBackGateLeaf = (dir: 1 | -1): THREE.Group => {
    const leafW = 1.72;
    const leafH = 1.92;
    const pivot = new THREE.Group();
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.07, 0.07), matteBlackMat);
    topBar.position.set(dir * (leafW / 2), leafH, 0);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.09, 0.07), matteBlackMat);
    botBar.position.set(dir * (leafW / 2), 0.16, 0);
    const outerBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, leafH - 0.2, 0.07), matteBlackMat);
    outerBar.position.set(dir * (leafW - 0.035), leafH / 2 + 0.08, 0);
    const innerBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, leafH - 0.2, 0.07), matteBlackMat);
    innerBar.position.set(dir * 0.035, leafH / 2 + 0.08, 0);
    pivot.add(topBar, botBar, outerBar, innerBar);
    for (let s = 0; s < 6; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.16, 0.14, 0.035), walnutMat);
      slat.position.set(dir * (leafW / 2), 0.34 + s * 0.26, 0);
      pivot.add(slat);
    }
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 6), brushedBrassMat);
    handle.position.set(dir * (leafW - 0.16), 1.08, -0.06);
    pivot.add(handle);
    return pivot;
  };
  const backGateLeftPivot = makeBackGateLeaf(1);
  backGateLeftPivot.position.set(-3.33, 0, 53.94);
  const backGateRightPivot = makeBackGateLeaf(-1);
  backGateRightPivot.position.set(0.13, 0, 53.94);
  group.add(backGateLeftPivot, backGateRightPivot);

  const backGateCollider: WorldCollider = {
    minX: -3.38,
    maxX: 0.18,
    minZ: 53.76,
    maxZ: 54.24,
    disabled: false,
  };
  colliders.push(backGateCollider);

  // Front wall left segment stops strictly before Left Gate Pillar (X ∈ [-14.36..1.83])
  addWall(16.19, wallH, 0.34, -6.265, wallH / 2, 14.0, extWallMat);
  // Front wall right segment sits strictly between Right Gate Pillar & East Wall (X ∈ [11.37..12.16])
  addWall(0.79, wallH, 0.34, 11.765, wallH / 2, 14.0, extWallMat);

  // Decorative Iron Rail Top along Front Left Compound Wall (cleanly above wallH)
  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.08, 0.08), matteBlackMat);
  frontRail.position.set(-6.26, wallH + 0.28, 14.0);
  group.add(frontRail);

  // =========================================================================
  // REAL INTERACTIVE INDIAN VILLA MAIN GATE (X ∈ [2.2, 11.0], Z = 14.0)
  // Stone-clad Pillars + Brass Villa Nameplate + Dual Swinging Iron & Teak Gates!
  // =========================================================================
  for (const gx of [2.2, 11.0]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.55, 0.72), stoneCladMat);
    pillar.position.set(gx, 1.275, 14.0);
    pillar.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.84), darkWalnutMat);
    cap.position.set(gx, 2.61, 14.0);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), sconceGlowMat);
    globe.position.set(gx, 2.89, 14.0);
    group.add(pillar, cap, globe);
    colliders.push({ minX: gx - 0.38, maxX: gx + 0.38, minZ: 13.62, maxZ: 14.38 });
  }

  // Brushed Brass Villa Nameplate on Left Gate Pillar (offset 2cm proud of pillar face -> zero flicker!)
  const plateMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.24),
    new THREE.MeshStandardMaterial({ map: nameplateTex, roughness: 0.35, metalness: 0.4 })
  );
  plateMesh.rotation.y = Math.PI;
  plateMesh.position.set(2.2, 1.62, 13.62);
  group.add(plateMesh);

  // Build Left & Right Swinging Wrought-Iron + Teak-Slat Gate Leaves (Cleanly fitted between pillars, zero clipping!)
  const makeGateLeaf = (dir: 1 | -1): THREE.Group => {
    const leafW = 3.92;
    const leafH = 2.02;
    const pivot = new THREE.Group();
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.08, 0.08), matteBlackMat);
    frameTop.position.set(dir * (leafW / 2), leafH, 0);
    const frameBot = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.1, 0.08), matteBlackMat);
    frameBot.position.set(dir * (leafW / 2), 0.16, 0);
    const sideBarH = leafH - 0.16 - 0.09;
    const sideBarY = 0.21 + sideBarH / 2;
    const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(0.08, sideBarH, 0.08), matteBlackMat);
    frameOuter.position.set(dir * (leafW - 0.04), sideBarY, 0);
    const frameInner = new THREE.Mesh(new THREE.BoxGeometry(0.08, sideBarH, 0.08), matteBlackMat);
    frameInner.position.set(dir * 0.04, sideBarY, 0);
    pivot.add(frameTop, frameBot, frameOuter, frameInner);

    for (let s = 0; s < 8; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.18, 0.14, 0.04), walnutMat);
      slat.position.set(dir * (leafW / 2), 0.34 + s * 0.22, 0);
      pivot.add(slat);
    }
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6), brushedBrassMat);
    handle.position.set(dir * (leafW - 0.24), 1.15, -0.07);
    pivot.add(handle);
    return pivot;
  };

  // Pivot cleanly 6cm inward from pillar inner edges so leaves never clip into stone pillars when swinging 90°!
  const gateLeftPivot = makeGateLeaf(1);
  gateLeftPivot.position.set(2.64, 0, 14.08);
  const gateRightPivot = makeGateLeaf(-1);
  gateRightPivot.position.set(10.56, 0, 14.08);
  group.add(gateLeftPivot, gateRightPivot);

  const gateCollider: WorldCollider = {
    minX: 2.55,
    maxX: 10.65,
    minZ: 13.78,
    maxZ: 14.32,
    disabled: false,
  };
  colliders.push(gateCollider);

  return {
    group,
    spawnPos: new THREE.Vector3(-6.2, 0, 37.6),
    deskPos: new THREE.Vector3(-8.85, 0, 36.6),
    bedPos: new THREE.Vector3(-5.8, 0, 38.8),
    fridgePos: new THREE.Vector3(5.35, 0, 39.92),
    fridgeDoorPivot,
    wardrobePos: new THREE.Vector3(-9.75, 0, 41.25),
    wardrobeLeftPivot,
    wardrobeRightPivot,
    bedroomDoorPos: new THREE.Vector3(-2.0, 0, 37.7),
    bedroomDoorPivot,
    bedroomDoorCollider,
    frontDoorPos: new THREE.Vector3(0.9, 0, 33.0),
    frontDoorPivot,
    frontDoorCollider,
    backGatePos: new THREE.Vector3(-1.6, 0, 54.0),
    backGateLeftPivot,
    backGateRightPivot,
    backGateCollider,
    carParkPos: new THREE.Vector3(7.6, 0, 23.4),
    gateCenterPos: new THREE.Vector3(6.6, 0, 14.0),
    gateLeftPivot,
    gateRightPivot,
    gateCollider,
    fanBlades,
    livingFanBlades,
    ringLightPos: new THREE.Vector3(-9.4, 2.2, 35.6),
    lampLightPos: new THREE.Vector3(-7.3, 1.25, 42.1),
    livingLightPos: new THREE.Vector3(2.4, 2.9, 38.2),
    colliders,
    bumpMaterials,
    exteriorLampMaterials,
    gardenTreeGroup,
    gardenTreeSpots,
    gardenBenchMesh: benchSeat,
  };
}

/**
 * Sculpted Realistic Modern Indian SUV (Mahindra XUV700 / Creta inspired)
 * - Lightweight metallic MeshStandardMaterial (cool mobile GPU performance!)
 * - Creased hood, chrome-slat grille, flared black wheel arches, recessed windshield,
 *   roof rails, rear spoiler, Indian HSRP number plates (DL 01 FV 2026),
 *   5-spoke alloys, steering front wheels & night headlight cones!
 */
export function createDrivableCar(maxAnisotropy: number, shadowTex: THREE.Texture): CarRig {
  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.85, 5.25),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.08;
  root.add(shadow);

  // Calibrated metallic SUV paint (Deep Pearl Midnight Red — looks rich under sun & streetlights without clearcoat shader cost!)
  const paintMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.22,
    metalness: 0.68,
  });
  const roofBlackMat = new THREE.MeshStandardMaterial({ color: 0x11141a, roughness: 0.26, metalness: 0.5 });
  const claddingMat = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.72, metalness: 0.15 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.92 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    metalness: 0.65,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.9 });
  // Headlights & Taillights STRICTLY OFF by default (realistic smoked glass when parked or daytime!)
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0x526074 });
  const brakeLightMat = new THREE.MeshBasicMaterial({ color: 0x591216 });
  const plateTex = createLicensePlateTexture(maxAnisotropy, 'DL 01 FV 2026');
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.4 });

  // Lower Sculpted SUV Chassis + Tapered Hood (Front is -Z)
  const lowerBody = new THREE.Mesh(createRoundedBoxGeometry(1.94, 0.58, 4.42, 0.14), paintMat);
  lowerBody.position.set(0, 0.68, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  root.add(lowerBody);

  // Sculpted Raised Hood Dome with subtle nose slope
  const hoodDeck = new THREE.Mesh(createRoundedBoxGeometry(1.76, 0.16, 1.38, 0.08), paintMat);
  hoodDeck.position.set(0, 0.96, -1.42);
  hoodDeck.rotation.x = 0.06;
  root.add(hoodDeck);

  // Front & Rear SUV Bumpers + Silver Skid Plates + Hex Chrome Grille
  const frontBumper = new THREE.Mesh(createRoundedBoxGeometry(1.96, 0.28, 0.34, 0.08), claddingMat);
  frontBumper.position.set(0, 0.42, -2.14);
  const frontSkid = new THREE.Mesh(createRoundedBoxGeometry(1.16, 0.14, 0.12, 0.03), chromeMat);
  frontSkid.position.set(0, 0.32, -2.26);
  const rearBumper = new THREE.Mesh(createRoundedBoxGeometry(1.96, 0.3, 0.32, 0.08), claddingMat);
  rearBumper.position.set(0, 0.44, 2.14);
  const rearSkid = new THREE.Mesh(createRoundedBoxGeometry(1.18, 0.14, 0.1, 0.03), chromeMat);
  rearSkid.position.set(0, 0.34, 2.26);

  const grilleHousing = new THREE.Mesh(createRoundedBoxGeometry(1.06, 0.3, 0.08, 0.04), claddingMat);
  grilleHousing.position.set(0, 0.72, -2.22);
  root.add(frontBumper, frontSkid, rearBumper, rearSkid, grilleHousing);

  // Vertical Chrome Grille Slats (Authentic Indian SUV Face!)
  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.04), chromeMat);
    slat.position.set(i * 0.13, 0.72, -2.25);
    root.add(slat);
  }

  // Indian HSRP Front & Rear License Plates
  const plateF = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.13), plateMat);
  plateF.rotation.y = Math.PI;
  plateF.position.set(0, 0.46, -2.32);
  const plateR = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.13), plateMat);
  plateR.position.set(0, 0.56, 2.31);
  root.add(plateF, plateR);

  // Flared Matte-Black SUV Wheel-Arch Cladding + Side Footboard Steps
  for (const sx of [-0.96, 0.96]) {
    const step = new THREE.Mesh(createRoundedBoxGeometry(0.14, 0.06, 1.95, 0.02), claddingMat);
    step.position.set(sx * 1.01, 0.32, 0);
    root.add(step);
    for (const wz of [-1.38, 1.38]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.065, 6, 12, Math.PI), claddingMat);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx, 0.42, wz);
      root.add(arch);
    }
  }

  // Dual-Tone Upper Greenhouse Cabin + Blackout Pillars + Rear Roof Spoiler
  const cabinCore = new THREE.Mesh(createRoundedBoxGeometry(1.66, 0.54, 2.28, 0.12), roofBlackMat);
  cabinCore.position.set(0, 1.24, 0.24);
  cabinCore.castShadow = true;
  const roofSpoiler = new THREE.Mesh(createRoundedBoxGeometry(1.56, 0.08, 0.26, 0.03), paintMat);
  roofSpoiler.position.set(0, 1.5, 1.44);
  roofSpoiler.rotation.x = 0.16;
  root.add(cabinCore, roofSpoiler);

  // Sloped Tinted Windshield, Rear Window & Flush Side Windows
  const windshield = new THREE.Mesh(createRoundedBoxGeometry(1.56, 0.52, 0.05, 0.02), glassMat);
  windshield.position.set(0, 1.2, -0.94);
  windshield.rotation.x = 0.54;
  const rearGlass = new THREE.Mesh(createRoundedBoxGeometry(1.5, 0.45, 0.05, 0.02), glassMat);
  rearGlass.position.set(0, 1.22, 1.4);
  rearGlass.rotation.x = -0.36;
  const sideGlassL = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 0.4), glassMat);
  sideGlassL.rotation.y = -Math.PI / 2;
  sideGlassL.position.set(-0.84, 1.24, 0.24);
  const sideGlassR = sideGlassL.clone();
  sideGlassR.rotation.y = Math.PI / 2;
  sideGlassR.position.x = 0.84;
  root.add(windshield, rearGlass, sideGlassL, sideGlassR);

  // Wing Mirrors & Chrome Roof Rails
  for (const sx of [-1.05, 1.05]) {
    const mirror = new THREE.Mesh(createRoundedBoxGeometry(0.18, 0.11, 0.12, 0.03), paintMat);
    mirror.position.set(sx, 1.02, -0.74);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.9, 6), chromeMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx * 0.62, 1.54, 0.26);
    root.add(mirror, rail);
  }

  // Sharp LED Headlights, DRLs, Fog Lamps & Connected Rear Tail Light Bar
  for (const hx of [-0.7, 0.7]) {
    const hl = new THREE.Mesh(createRoundedBoxGeometry(0.38, 0.12, 0.08, 0.03), headlightMat);
    hl.position.set(hx, 0.78, -2.2);
    const fog = new THREE.Mesh(new THREE.CircleGeometry(0.065, 10), headlightMat);
    fog.rotation.y = Math.PI;
    fog.position.set(hx * 1.04, 0.48, -2.31);
    const tl = new THREE.Mesh(createRoundedBoxGeometry(0.46, 0.11, 0.08, 0.03), brakeLightMat);
    tl.position.set(hx, 0.82, 2.2);
    root.add(hl, fog, tl);
  }
  const tailStrip = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.045, 0.04), brakeLightMat);
  tailStrip.position.set(0, 0.82, 2.22);
  root.add(tailStrip);

  // Realistic Soft Headlight Road Projection Pool (Strictly OFF by default; ON only when driving at night or manually toggled!)
  const poolTex = createHeadlightPoolTexture();
  const headlightGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 12.5),
    new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  headlightGlow.rotation.x = -Math.PI / 2;
  headlightGlow.position.set(0, 0.11, -8.4);
  headlightGlow.visible = false;
  root.add(headlightGlow);

  // Articulated 5-Spoke Alloy Wheels
  const wheelMeshes: THREE.Object3D[] = [];
  const tireGeo = new THREE.TorusGeometry(0.3, 0.115, 9, 18);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.19, 12);
  const spokeGeo = new THREE.BoxGeometry(0.21, 0.38, 0.048);

  const makeWheel = () => {
    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.y = Math.PI / 2;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    rim.rotation.z = Math.PI / 2;
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Mesh(spokeGeo, claddingMat);
      sp.rotation.x = (s * Math.PI) / 3;
      spinGroup.add(sp);
    }
    spinGroup.add(tire, rim);
    wheelMeshes.push(spinGroup);
    return spinGroup;
  };

  const frontLeftSteer = new THREE.Group();
  frontLeftSteer.position.set(-0.98, 0.41, -1.38);
  frontLeftSteer.add(makeWheel());

  const frontRightSteer = new THREE.Group();
  frontRightSteer.position.set(0.98, 0.41, -1.38);
  frontRightSteer.add(makeWheel());

  const rearLeft = makeWheel();
  rearLeft.position.set(-0.98, 0.41, 1.38);
  const rearRight = makeWheel();
  rearRight.position.set(0.98, 0.41, 1.38);

  root.add(frontLeftSteer, frontRightSteer, rearLeft, rearRight);

  return {
    root,
    frontLeftSteer,
    frontRightSteer,
    wheelMeshes,
    headlightGlow,
    headlightMat,
    brakeLightMat,
  };
}
