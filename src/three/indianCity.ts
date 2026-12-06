import * as THREE from 'three';
import { WorldCollider } from './houseAndCar';
import {
  createAsphaltTextureSet,
  createCartWoodTextureSet,
  createHindiStreetPosterTexture,
  createIndianCurbTexture,
  createIndianPlasterWallSet,
  createIntersectionAsphaltTexture,
  createLawnTextureSet,
  createModernTowerTextureSet,
  createPlasterTextureSet,
  createRoadGantryTexture,
  createRollingShutterSet,
  createShopInteriorTexture,
  createShopSignTexture,
  createSidewalkTextureSet,
  createTreeFoliageBarkSets,
  createWalnutTextureSet,
  getIndianClothingTextures,
} from './textures';

export interface MapBuildingFootprint {
  x: number;
  z: number;
  w: number;
  d: number;
  kind: 'villa' | 'market' | 'tower';
}

export const CITY_LAYOUT = {
  minX: -104,
  maxX: 104,
  minZ: -120,
  maxZ: 96,
  roadWidth: 12,
  ewRoadsZ: [60, 8, -32, -72, -108] as const,
  nsRoadsX: [-68, -24, 24, 68] as const,
  homePos: { x: -2, z: 38 },
  parkRect: { minX: -16, maxX: 16, minZ: -64, maxZ: -40 },
};

/** Exact 1:1 Architectural Building Footprints rendered on both MiniMap & Full City Map */
export const CITY_MAP_BUILDINGS: MapBuildingFootprint[] = [
  // South Colony Villas behind Villa #14 across South Ring Road (Z = 78)
  { x: -89, z: 79, w: 17, d: 12, kind: 'villa' },
  { x: -46, z: 79, w: 17, d: 12, kind: 'villa' },
  { x: 0, z: 79, w: 17, d: 12, kind: 'villa' },
  { x: 46, z: 79, w: 17, d: 12, kind: 'villa' },
  { x: 89, z: 79, w: 17, d: 12, kind: 'villa' },
  // Green Park Villa Colony Neighboring Villas
  { x: -46, z: 31, w: 17, d: 12, kind: 'villa' },
  { x: -89, z: 31, w: 17, d: 12, kind: 'villa' },
  { x: 46, z: 31, w: 17, d: 12, kind: 'villa' },
  { x: 89, z: 31, w: 17, d: 12, kind: 'villa' },
  { x: -46, z: -11, w: 17, d: 12, kind: 'villa' },
  { x: 46, z: -11, w: 17, d: 12, kind: 'villa' },
  // Midtown & Heritage Indian Market Bazaar Shops
  { x: -89, z: -12, w: 16, d: 15, kind: 'market' },
  { x: -6.6, z: -12, w: 11, d: 14, kind: 'market' },
  { x: 6.6, z: -12, w: 11, d: 14, kind: 'market' },
  { x: 89, z: -12, w: 16, d: 15, kind: 'market' },
  { x: -89, z: -52, w: 16, d: 16, kind: 'market' },
  { x: -46, z: -52, w: 16, d: 16, kind: 'market' },
  { x: 46, z: -52, w: 16, d: 16, kind: 'market' },
  { x: 89, z: -52, w: 16, d: 16, kind: 'market' },
  // Cyber Hub Downtown Commercial IT Towers
  { x: -92, z: -90, w: 15, d: 14, kind: 'tower' },
  { x: -48, z: -90, w: 15, d: 14, kind: 'tower' },
  { x: 6, z: -90, w: 16, d: 14, kind: 'tower' },
  { x: 48, z: -90, w: 15, d: 14, kind: 'tower' },
  { x: 92, z: -90, w: 15, d: 14, kind: 'tower' },
  { x: -68, z: -124, w: 20, d: 15, kind: 'tower' },
  { x: -30, z: -124, w: 20, d: 15, kind: 'tower' },
  { x: 12, z: -124, w: 22, d: 15, kind: 'tower' },
  { x: 54, z: -124, w: 20, d: 15, kind: 'tower' },
];

/**
 * GTA V / PUBG-style Road-Snapped GPS Route Calculator:
 * Snaps start & destination to the nearest Avenue / Street centerline so the GPS route
 * follows real city roads instead of slicing diagonally through buildings!
 */
export function computeRoadRoute(
  startX: number,
  startZ: number,
  endX: number,
  endZ: number
): [number, number][] {
  const nearestVal = (val: number, list: readonly number[]) => {
    let best = list[0];
    let bestD = Math.abs(val - best);
    for (const item of list) {
      const d = Math.abs(val - item);
      if (d < bestD) {
        bestD = d;
        best = item;
      }
    }
    return best;
  };

  // Short distance directly on same block -> clean direct segment
  if (Math.hypot(endX - startX, endZ - startZ) < 18) {
    return [
      [startX, startZ],
      [endX, endZ],
    ];
  }

  const startEW = nearestVal(startZ, CITY_LAYOUT.ewRoadsZ);
  const endEW = nearestVal(endZ, CITY_LAYOUT.ewRoadsZ);

  // Pick the N-S avenue that minimizes total Manhattan road travel
  let bestNS: number = CITY_LAYOUT.nsRoadsX[0];
  let bestCost = Infinity;
  for (const rx of CITY_LAYOUT.nsRoadsX) {
    const cost = Math.abs(startX - rx) + Math.abs(endX - rx);
    if (cost < bestCost) {
      bestCost = cost;
      bestNS = rx;
    }
  }

  const pts: [number, number][] = [[startX, startZ]];
  // If starting inside Villa #14 compound, route cleanly out the Main Gate (X=6.6, Z=8)!
  if (startZ > 13.5 && startX > -12.5 && startX < 12.5) {
    pts.push([6.6, Math.min(startZ, 23.4)], [6.6, 8]);
  } else {
    pts.push([startX, startEW]);
  }

  if (startEW === endEW) {
    pts.push([endX, endEW]);
  } else {
    pts.push([bestNS, startEW], [bestNS, endEW], [endX, endEW]);
  }
  pts.push([endX, endZ]);

  // Remove consecutive near-duplicate waypoints for crisp SVG corners
  const cleaned: [number, number][] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = cleaned[cleaned.length - 1];
    if (Math.hypot(pts[i][0] - prev[0], pts[i][1] - prev[1]) > 1.2) {
      cleaned.push(pts[i]);
    }
  }
  return cleaned;
}

export interface IndianCityBundle {
  group: THREE.Group;
  colliders: WorldCollider[];
  bumpMaterials: THREE.MeshStandardMaterial[];
  nightEmissiveMaterials: THREE.MeshStandardMaterial[];
  streetBulbMat: THREE.MeshBasicMaterial;
  streetLightPoolMat: THREE.MeshBasicMaterial;
  treePlaceholderGroup: THREE.Group;
  neemSpots: [number, number, number][];
  benchPlaceholderGroup: THREE.Group;
  benchSpots: [number, number, number][];
  parkedCarPlaceholderGroup: THREE.Group;
  parkedCarSpots: [number, number, number, number][];
  busShelterGroup: THREE.Group;
  lampWorldSpots: [number, number][];
}

/**
 * Builds an organized, glitch-free, GPU-optimized Indian Open-World City:
 *  - ZERO Road Z-Fighting (strictly non-overlapping straight road strips + flush intersection pads)
 *  - Raised stone footpaths & painted Indian yellow-black roadside curbs
 *  - Full South Ring Road & South Colony Villas behind Villa #14 (zero map cutoff!)
 *  - Midtown Indian Market Bazaar + Central City Park + Cyber Hub Downtown Skyline
 *  - Parked roadside Indian cars, footpath benches, & warm night streetlamp glow pools
 */
export function createIndianOpenWorldCity(maxAniso: number): IndianCityBundle {
  const group = new THREE.Group();
  const colliders: WorldCollider[] = [];
  const bumpMaterials: THREE.MeshStandardMaterial[] = [];
  const nightEmissiveMaterials: THREE.MeshStandardMaterial[] = [];

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  // =========================================================================
  // 1. CONTINUOUS HORIZON EARTH GROUND (Y = 0.00, extends cleanly past South Colony!)
  // =========================================================================
  const baseGround = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 420),
    new THREE.MeshStandardMaterial({ color: 0x3b4039, roughness: 0.96 })
  );
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.set(0, 0.0, -14);
  baseGround.receiveShadow = true;
  group.add(baseGround);

  // =========================================================================
  // 2. ZERO-GLITCH NON-OVERLAPPING ROAD NETWORK (Exact Y = 0.04, zero overlap!)
  // =========================================================================
  const rw = CITY_LAYOUT.roadWidth; // 12m
  const halfR = rw / 2; // 6m
  const roadY = 0.04;

  const asphaltSet = createAsphaltTextureSet(maxAniso);
  asphaltSet.map.repeat.set(1, 3);
  asphaltSet.bumpMap.repeat.set(1, 3);
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltSet.map,
    bumpMap: asphaltSet.bumpMap,
    bumpScale: 0.014,
    roughness: 0.84,
    metalness: 0.04,
  });
  bumpMaterials.push(roadMat);

  const interAsphaltSet = createIntersectionAsphaltTexture(maxAniso);
  const intersectionMat = new THREE.MeshStandardMaterial({
    map: interAsphaltSet.map,
    bumpMap: interAsphaltSet.bumpMap,
    bumpScale: 0.014,
    roughness: 0.85,
    metalness: 0.04,
  });
  bumpMaterials.push(intersectionMat);

  // 16 Exact Non-Overlapping Intersection Squares (12m x 12m)
  const interGeo = new THREE.PlaneGeometry(rw, rw);
  for (const rx of CITY_LAYOUT.nsRoadsX) {
    for (const rz of CITY_LAYOUT.ewRoadsZ) {
      const pad = new THREE.Mesh(interGeo, intersectionMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(rx, roadY, rz);
      pad.receiveShadow = true;
      group.add(pad);
    }
  }

  // Non-Overlapping East-West Road Segments BETWEEN N-S Intersections
  const ewSpans: [number, number][] = [
    [-104, -68 - halfR],
    [-68 + halfR, -24 - halfR],
    [-24 + halfR, 24 - halfR],
    [24 + halfR, 68 - halfR],
    [68 + halfR, 104],
  ];
  for (const rz of CITY_LAYOUT.ewRoadsZ) {
    for (const [x1, x2] of ewSpans) {
      const len = x2 - x1;
      const segGeo = new THREE.PlaneGeometry(rw, len);
      const seg = new THREE.Mesh(segGeo, roadMat);
      seg.rotation.x = -Math.PI / 2;
      seg.rotation.z = Math.PI / 2;
      seg.position.set((x1 + x2) / 2, roadY, rz);
      seg.receiveShadow = true;
      group.add(seg);
    }
  }

  // Non-Overlapping North-South Road Segments BETWEEN E-W Intersections (extends south to Z = 96!)
  const nsSpans: [number, number][] = [
    [-120, -108 - halfR],
    [-108 + halfR, -72 - halfR],
    [-72 + halfR, -32 - halfR],
    [-32 + halfR, 8 - halfR],
    [8 + halfR, 60 - halfR],
    [60 + halfR, 96],
  ];
  for (const rx of CITY_LAYOUT.nsRoadsX) {
    for (const [z1, z2] of nsSpans) {
      const len = z2 - z1;
      const segGeo = new THREE.PlaneGeometry(rw, len);
      const seg = new THREE.Mesh(segGeo, roadMat);
      seg.rotation.x = -Math.PI / 2;
      seg.position.set(rx, roadY, (z1 + z2) / 2);
      seg.receiveShadow = true;
      group.add(seg);
    }
  }

  // Crisp White Zebra Crosswalk Stripes at Intersections (1 InstancedMesh, polygonOffset prevents flicker!)
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const stripePositions: [number, number, boolean][] = [];
  for (const rx of CITY_LAYOUT.nsRoadsX) {
    for (const rz of CITY_LAYOUT.ewRoadsZ) {
      for (let s = -4; s <= 4; s += 2) {
        stripePositions.push([rx + s, rz - halfR - 1.2, false]);
        stripePositions.push([rx + s, rz + halfR + 1.2, false]);
        stripePositions.push([rx - halfR - 1.2, rz + s, true]);
        stripePositions.push([rx + halfR + 1.2, rz + s, true]);
      }
    }
  }
  const zebraInst = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.95, 2.2),
    stripeMat,
    stripePositions.length
  );
  stripePositions.forEach(([sx, sz, rot90], i) => {
    dummy.position.set(sx, roadY + 0.008, sz);
    dummy.rotation.set(-Math.PI / 2, 0, rot90 ? Math.PI / 2 : 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    zebraInst.setMatrixAt(i, dummy.matrix);
  });
  zebraInst.computeBoundingSphere();
  group.add(zebraInst);

  // =========================================================================
  // 3. RAISED STONE FOOTPATHS & YELLOW-BLACK INDIAN CURBS AROUND CITY BLOCKS
  // =========================================================================
  const sidewalkSet = createSidewalkTextureSet(maxAniso, 6, 6);
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: sidewalkSet.map,
    bumpMap: sidewalkSet.bumpMap,
    bumpScale: 0.018,
    roughness: 0.88,
  });
  bumpMaterials.push(sidewalkMat);
  const curbTex = createIndianCurbTexture(maxAniso);
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.85 });

  // City Block Footpath Pads (Raised +0.12m cleanly above asphalt!)
  const blockPads: [number, number, number, number][] = [
    // Far South Colony Blocks south of South Ring Road (Z ∈ [66 .. 92])
    [-89, 79, 28, 26],
    [-46, 79, 34, 26],
    [0, 79, 34, 26],
    [46, 79, 34, 26],
    [89, 79, 28, 26],
    // Villa Colony flanking blocks (NOT overlapping your Villa compound X ∈ [-14.2..12.0], Z ∈ [14..54])
    [-46, 34, 34, 40],
    [-89, 34, 28, 40],
    [46, 34, 34, 40],
    [89, 34, 28, 40],
    // Midtown Blocks (Z ∈ [-26 .. 2])
    [-89, -12, 28, 26],
    [-46, -12, 34, 26],
    [0, -12, 34, 26],
    [46, -12, 34, 26],
    [89, -12, 28, 26],
    // Central District Blocks (Z ∈ [-66 .. -38], center is Park handled separately)
    [-89, -52, 28, 26],
    [-46, -52, 34, 26],
    [46, -52, 34, 26],
    [89, -52, 28, 26],
    // Downtown Commercial Blocks (Z ∈ [-102 .. -78])
    [-89, -90, 28, 22],
    [-46, -90, 34, 22],
    [0, -90, 34, 22],
    [46, -90, 34, 22],
    [89, -90, 28, 22],
  ];

  const padInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.14, 1),
    sidewalkMat,
    blockPads.length
  );
  const curbInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.16, 1),
    curbMat,
    blockPads.length * 2
  );
  blockPads.forEach(([bx, bz, bw, bd], i) => {
    dummy.position.set(bx, 0.08, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(bw, 1, bd);
    dummy.updateMatrix();
    padInst.setMatrixAt(i, dummy.matrix);

    // North & South yellow-black Indian painted curb edges along avenues
    dummy.position.set(bx, 0.09, bz - bd / 2 - 0.18);
    dummy.scale.set(bw, 1, 0.36);
    dummy.updateMatrix();
    curbInst.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(bx, 0.09, bz + bd / 2 + 0.18);
    dummy.updateMatrix();
    curbInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  });
  padInst.receiveShadow = true;
  padInst.computeBoundingSphere();
  curbInst.computeBoundingSphere();
  group.add(padInst, curbInst);

  // =========================================================================
  // 4. CENTRAL CITY PARK (X ∈ [-16..16], Z ∈ [-64..-40])
  // =========================================================================
  const parkLawnSet = createLawnTextureSet(maxAniso, 6);
  const parkLawnMat = new THREE.MeshStandardMaterial({
    map: parkLawnSet.map,
    bumpMap: parkLawnSet.bumpMap,
    bumpScale: 0.014,
    roughness: 0.94,
  });
  bumpMaterials.push(parkLawnMat);

  const parkBase = new THREE.Mesh(new THREE.BoxGeometry(34, 0.16, 26), sidewalkMat);
  parkBase.position.set(0, 0.08, -52);
  parkBase.receiveShadow = true;
  const parkGrass = new THREE.Mesh(new THREE.PlaneGeometry(30, 22), parkLawnMat);
  parkGrass.rotation.x = -Math.PI / 2;
  parkGrass.position.set(0, 0.175, -52);
  parkGrass.receiveShadow = true;
  group.add(parkBase, parkGrass);

  // Two-Tier Carved Stone Park Water Fountain
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.68 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.14, metalness: 0.35 });
  const fountainRim = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.6, 0.56, 18), stoneMat);
  fountainRim.position.set(0, 0.44, -52);
  const fountainWater = new THREE.Mesh(new THREE.CircleGeometry(2.95, 18), waterMat);
  fountainWater.rotation.x = -Math.PI / 2;
  fountainWater.position.set(0, 0.66, -52);
  const fountainMidBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 0.65, 0.45, 14), stoneMat);
  fountainMidBowl.position.set(0, 1.38, -52);
  const fountainSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.55, 2.2, 12), stoneMat);
  fountainSpire.position.set(0, 1.5, -52);
  group.add(fountainRim, fountainWater, fountainMidBowl, fountainSpire);
  colliders.push({ minX: -3.7, maxX: 3.7, minZ: -55.7, maxZ: -48.3 });

  // =========================================================================
  // 5. ZONE A: GREEN PARK VILLA COLONY — REALISTIC NEIGHBORING INDIAN VILLAS!
  // =========================================================================
  const villaWallSet = createPlasterTextureSet(maxAniso, '#dfd3c3');
  const villaWallMat = new THREE.MeshStandardMaterial({ map: villaWallSet.map, roughness: 0.88 });
  const villaWoodSet = createWalnutTextureSet(maxAniso, 88, 56, 34);
  const villaWoodMat = new THREE.MeshStandardMaterial({ map: villaWoodSet.map, roughness: 0.55 });
  const villaDarkMat = new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.55, metalness: 0.3 });
  const villaWindowMat = new THREE.MeshStandardMaterial({
    color: 0x2a394d,
    emissive: 0xffd28a,
    emissiveIntensity: 0.0,
    roughness: 0.18,
    metalness: 0.4,
  });
  nightEmissiveMaterials.push(villaWindowMat);

  // Neighboring Indian Villas flanking your Villa #14 + South Colony across South Ring Road!
  const neighborVillas: [number, number, number, number][] = [
    [-46, 29, 0, 0xeadfce],        // Villa #12 (West neighbor)
    [-89, 29, 0, 0xdfd0bc],        // Villa #10 (Far West)
    [46, 29, 0, 0xe8d8c4],         // Villa #16 (East neighbor)
    [89, 29, 0, 0xd8c8b4],         // Villa #18 (Far East)
    [-46, -9, Math.PI, 0xe6d6c3],  // Across the Avenue Villa #11
    [46, -9, Math.PI, 0xdfd3c2],   // Across the Avenue Villa #15
    // South Colony Villas behind Villa #14 facing South Ring Road (Z = 60)
    [-89, 77, 0, 0xe2d5c4],
    [-46, 77, 0, 0xeadfce],
    [0, 77, 0, 0xe5d4be],          // Directly across South Ring Road from Villa #14's backyard!
    [46, 77, 0, 0xded0be],
    [89, 77, 0, 0xe6d8c7],
  ];

  neighborVillas.forEach(([vx, vz, rotY, wallHex]) => {
    const v = new THREE.Group();
    v.position.set(vx, 0.15, vz);
    v.rotation.y = rotY;

    const localPlaster = villaWallMat.clone();
    localPlaster.color.setHex(wallHex);

    // Ground Floor Villa Mass
    const groundFloor = new THREE.Mesh(new THREE.BoxGeometry(16.5, 3.8, 11.2), localPlaster);
    groundFloor.position.set(0, 1.9, 2.2);
    groundFloor.castShadow = true;
    groundFloor.receiveShadow = true;

    // Upper Floor Cantilevered Modern Indian Villa Mass + Terrace Roof
    const upperFloor = new THREE.Mesh(new THREE.BoxGeometry(12.2, 3.4, 9.4), localPlaster);
    upperFloor.position.set(-1.6, 5.5, 2.5);
    upperFloor.castShadow = true;

    // Dark Architectural Roof Slab + Parapet Trim
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.34, 12.4), villaDarkMat);
    roofCap.position.set(0, 3.92, 1.8);
    const topRoof = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.34, 10.4), villaDarkMat);
    topRoof.position.set(-1.6, 7.36, 2.2);

    // Decorative Wood Louver Vertical Feature Panel + Recessed Balcony Glass
    const woodAccent = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.3, 0.16), villaWoodMat);
    woodAccent.position.set(4.8, 5.4, -2.1);
    const balcGlass = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.95, 0.08), villaWindowMat);
    balcGlass.position.set(-1.6, 4.55, -2.5);

    // Ground & Upper Large Villa Glass Windows (glow warmly at night!)
    const winG1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 0.12), villaWindowMat);
    winG1.position.set(-4.6, 1.95, -3.42);
    const winG2 = winG1.clone();
    winG2.position.set(3.8, 1.95, -3.42);
    const winU1 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.8, 0.12), villaWindowMat);
    winU1.position.set(-1.6, 5.65, -2.22);

    // Villa Front Boundary Wall + Pillars + Iron Gate
    const compWallL = new THREE.Mesh(new THREE.BoxGeometry(12.5, 1.65, 0.34), localPlaster);
    compWallL.position.set(-5.8, 0.82, -10.4);
    const compWallR = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.65, 0.34), localPlaster);
    compWallR.position.set(9.2, 0.82, -10.4);
    const compGate = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.6, 0.12), villaDarkMat);
    compGate.position.set(3.5, 0.82, -10.4);

    // Front Villa Lawn Strip inside compound
    const vLawn = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 6.2), parkLawnMat);
    vLawn.rotation.x = -Math.PI / 2;
    vLawn.position.set(-4.5, 0.03, -6.8);

    v.add(
      groundFloor, upperFloor, roofCap, topRoof, woodAccent, balcGlass,
      winG1, winG2, winU1, compWallL, compWallR, compGate, vLawn
    );
    group.add(v);

    // Collider around neighboring villa compound
    colliders.push({
      minX: vx - 12.2,
      maxX: vx + 12.2,
      minZ: vz - 10.6,
      maxZ: vz + 9.0,
    });
  });

  // =========================================================================
  // 6. ZONE B: TRUE 3D ARCHITECTURAL INDIAN MARKET BAZAAR (Real Recessed Shops,
  //    3D Pillars, Glowing Showrooms, Corrugated Shutters, Balconies & Railings!)
  // =========================================================================
  const plasterWallSet = createIndianPlasterWallSet(maxAniso, 2, 2);
  const shutterSet = createRollingShutterSet(maxAniso);
  const bazaarPlasterBase = new THREE.MeshStandardMaterial({
    map: plasterWallSet.map,
    bumpMap: plasterWallSet.bumpMap,
    bumpScale: 0.022,
    roughness: 0.9,
  });
  const shutterMat = new THREE.MeshStandardMaterial({
    map: shutterSet.map,
    bumpMap: shutterSet.bumpMap,
    bumpScale: 0.028,
    roughness: 0.56,
    metalness: 0.42,
  });
  bumpMaterials.push(bazaarPlasterBase, shutterMat);

  const parapetRoofMat = new THREE.MeshStandardMaterial({ color: 0x625a52, roughness: 0.92 });
  const ironGrillMat = new THREE.MeshStandardMaterial({ color: 0x1b3a2e, roughness: 0.48, metalness: 0.55 });
  const alumFrameMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.78 });
  const shopGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.16,
    roughness: 0.08,
    metalness: 0.3,
    depthWrite: false,
  });

  // Dedicated photorealistic interior shelving wall materials for each of the 4 shop types!
  const shopInteriorMats: Record<'clinic' | 'sweets' | 'textile' | 'tech', THREE.MeshStandardMaterial> = {
    clinic: (() => {
      const t = createShopInteriorTexture(maxAniso, 'clinic');
      const m = new THREE.MeshStandardMaterial({
        map: t.map,
        emissive: 0xe6fff5,
        emissiveMap: t.emissiveMap,
        emissiveIntensity: 0.52,
        roughness: 0.55,
      });
      m.userData.minEmissive = 0.48;
      nightEmissiveMaterials.push(m);
      return m;
    })(),
    sweets: (() => {
      const t = createShopInteriorTexture(maxAniso, 'sweets');
      const m = new THREE.MeshStandardMaterial({
        map: t.map,
        emissive: 0xffe4b0,
        emissiveMap: t.emissiveMap,
        emissiveIntensity: 0.5,
        roughness: 0.52,
      });
      m.userData.minEmissive = 0.45;
      nightEmissiveMaterials.push(m);
      return m;
    })(),
    textile: (() => {
      const t = createShopInteriorTexture(maxAniso, 'textile');
      const m = new THREE.MeshStandardMaterial({
        map: t.map,
        emissive: 0xffe8c2,
        emissiveMap: t.emissiveMap,
        emissiveIntensity: 0.48,
        roughness: 0.65,
      });
      m.userData.minEmissive = 0.44;
      nightEmissiveMaterials.push(m);
      return m;
    })(),
    tech: (() => {
      const t = createShopInteriorTexture(maxAniso, 'tech');
      const m = new THREE.MeshStandardMaterial({
        map: t.map,
        emissive: 0xdbeafe,
        emissiveMap: t.emissiveMap,
        emissiveIntensity: 0.56,
        roughness: 0.4,
      });
      m.userData.minEmissive = 0.5;
      nightEmissiveMaterials.push(m);
      return m;
    })(),
  };

  const shopTubeLightMat = new THREE.MeshBasicMaterial({ color: 0xfff7dc });
  const clinicTubeLightMat = new THREE.MeshBasicMaterial({ color: 0xe0f7ff });
  const counterWoodMat = new THREE.MeshStandardMaterial({ map: villaWoodSet.map, roughness: 0.55 });
  const clinicCounterMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
  const clinicGreenMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const techCounterMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.4 });
  const sweetSteelMat = new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.25, metalness: 0.8 });
  const ladduMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 });
  const barfiMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.42, metalness: 0.15 });
  const fabricTexList = getIndianClothingTextures(maxAniso);
  const fabricRollMats = fabricTexList.map(
    (tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 })
  );

  const upperWinMat = new THREE.MeshStandardMaterial({
    color: 0x263447,
    emissive: 0xffd28a,
    emissiveIntensity: 0.08,
    roughness: 0.2,
    metalness: 0.45,
  });
  nightEmissiveMaterials.push(upperWinMat);
  const acBoxMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.48 });
  const acFanMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

  // Unique authentic Indian market shop pairs for every single bazaar building (ZERO copy-pasted duplicates!)
  const bazaarCatalog = [
    {
      wallTint: 0xead8be,
      shopA: { title: 'SHREE TEXTILES', sub: 'SAREES · KURTIS · SUITS', bg: '#7f1d1d', txt: '#fffbeb', acc: '#fbbf24', style: 'textile' as const },
      shopB: { title: 'MOBILE REPAIR', sub: 'DISPLAY · BATTERY · SIM', bg: '#1e3a8a', txt: '#ffffff', acc: '#60a5fa', style: 'tech' as const },
    },
    {
      wallTint: 0xe3d7c6,
      shopA: { title: 'SHARMA SWEETS', sub: 'PURE DESI GHEE MITHAI', bg: '#9a3412', txt: '#fffbeb', acc: '#fde047', style: 'sweets' as const },
      shopB: { title: 'DR. KAPOOR CLINIC', sub: 'GENERAL PHYSICIAN · LAB', bg: '#f8fafc', txt: '#991b1b', acc: '#dc2626', style: 'clinic' as const },
    },
    {
      wallTint: 0xdfd0bc,
      shopA: { title: 'DELHI ELECTRONICS', sub: 'TV · SPEAKERS · CAMERAS', bg: '#0f172a', txt: '#f8fafc', acc: '#38bdf8', style: 'tech' as const },
      shopB: { title: 'ROYAL FOOTWEAR', sub: 'SHOES · SANDALS · MOJRI', bg: '#4c1d95', txt: '#ffffff', acc: '#f59e0b', style: 'textile' as const },
    },
    {
      wallTint: 0xdad5cd,
      shopA: { title: 'VERMA BAKERY', sub: 'FRESH BUNS · CAKES · RUSK', bg: '#78350f', txt: '#fef3c7', acc: '#fbbf24', style: 'sweets' as const },
      shopB: { title: 'BHARAT MEDICAL', sub: '24x7 CHEMIST & PHARMACY', bg: '#065f46', txt: '#ffffff', acc: '#6ee7b7', style: 'clinic' as const },
    },
    {
      wallTint: 0xe8d4b7,
      shopA: { title: 'GUPTA SAREE HOUSE', sub: 'BRIDAL · BANARASI SILK', bg: '#881337', txt: '#fff1f2', acc: '#fcd34d', style: 'textile' as const },
      shopB: { title: 'CYBER PRINT HUB', sub: 'XEROX · PHOTO STUDIO', bg: '#1e293b', txt: '#f8fafc', acc: '#f97316', style: 'tech' as const },
    },
    {
      wallTint: 0xdcd2c2,
      shopA: { title: 'KUMAR KIRANA', sub: 'GROCERY · MASALA · DRYFRUIT', bg: '#14532d', txt: '#f0fdf4', acc: '#facc15', style: 'sweets' as const },
      shopB: { title: 'PUNJAB HARDWARE', sub: 'PAINTS · TOOLS · PLUMBING', bg: '#7c2d12', txt: '#ffffff', acc: '#fb923c', style: 'tech' as const },
    },
    {
      wallTint: 0xe6d6c3,
      shopA: { title: 'NAVRANG JEWELLERS', sub: 'HALLMARK GOLD & SILVER', bg: '#450a0a', txt: '#fef3c7', acc: '#f59e0b', style: 'sweets' as const },
      shopB: { title: 'APEX OPTICALS', sub: 'EYE TEST · SUNGLASSES', bg: '#172554', txt: '#ffffff', acc: '#38bdf8', style: 'clinic' as const },
    },
    {
      wallTint: 0xded5c8,
      shopA: { title: 'BIKANER NAMKEEN', sub: 'BHUJIA · SAMOSA · KACHORI', bg: '#92400e', txt: '#fffbeb', acc: '#fde047', style: 'sweets' as const },
      shopB: { title: 'CITY CHEMIST', sub: 'MEDICINES · HEALTHCARE', bg: '#064e3b', txt: '#ecfdf5', acc: '#34d399', style: 'clinic' as const },
    },
  ];

  const marketSpecs: [number, number, number, number, number, number][] = [
    // Midtown Bazaar & Heritage Market Blocks (wide clear East/West side walls for 12 walk-in shops!)
    [-89, -12, 16, 9.6, 15, 0],
    [-6.6, -12, 11.0, 9.4, 14, 1],
    [6.6, -12, 11.0, 9.2, 14, 2],
    [89, -12, 16, 9.8, 15, 3],
    [-89, -52, 16, 10.2, 16, 4],
    [-46, -52, 16, 10.4, 16, 5],
    [46, -52, 16, 10.4, 16, 6],
    [89, -52, 16, 9.8, 16, 7],
  ];

  const buildShopSideFacade = (
    parent: THREE.Group,
    mw: number,
    mh: number,
    faceZ: number,
    dir: 1 | -1,
    entry: (typeof bazaarCatalog)[number],
    plasterMat: THREE.Material,
    bldgIdx: number
  ) => {
    const gfH = 3.55;
    const recessD = 0.85;
    const baySpan = (mw - 0.9) / 3;

    // 4 Protruding 3D Concrete Pillars dividing ground floor into 3 real architectural shop bays!
    for (let p = 0; p < 4; p++) {
      const px = -mw / 2 + 0.24 + p * ((mw - 0.48) / 3);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, gfH, recessD + 0.14), plasterMat);
      pillar.position.set(px, gfH / 2, faceZ - dir * (recessD / 2));
      pillar.castShadow = true;
      parent.add(pillar);
    }

    // Horizontal Concrete Fascia Beam separating Ground Floor Shops from Upper Balcony
    const beam = new THREE.Mesh(new THREE.BoxGeometry(mw + 0.16, 0.42, recessD + 0.2), plasterMat);
    beam.position.set(0, gfH + 0.18, faceZ - dir * (recessD / 2));
    parent.add(beam);

    // Helper to build a REAL 3D recessed shop showroom inside Bay 0 or Bay 1
    const addOpenShopBay = (
      bayCenterX: number,
      bayW: number,
      shopInfo: (typeof entry)['shopA'] | (typeof entry)['shopB'],
      seed: number
    ) => {
      const innerZ = faceZ - dir * (recessD - 0.08);
      // Photorealistic shop-specific lit shelving wall (Pharmacy / Mithai / Saree Showroom / Mobile Store!)
      const backWall = new THREE.Mesh(
        new THREE.PlaneGeometry(bayW - 0.14, gfH - 0.18),
        shopInteriorMats[shopInfo.style]
      );
      backWall.position.set(bayCenterX, gfH / 2, innerZ);
      backWall.rotation.y = dir === 1 ? 0 : Math.PI;
      parent.add(backWall);

      const tubeLight = new THREE.Mesh(
        new THREE.BoxGeometry(bayW - 0.65, 0.06, 0.12),
        shopInfo.style === 'clinic' || shopInfo.style === 'tech' ? clinicTubeLightMat : shopTubeLightMat
      );
      tubeLight.position.set(bayCenterX, gfH - 0.16, faceZ - dir * 0.34);
      parent.add(tubeLight);

      // Bespoke 3D Shop-Specific Foreground Counter & Props (ZERO generic plastic cubes!)
      if (shopInfo.style === 'clinic') {
        // White-and-emerald Indian Pharmacy / Clinic counter + medicine syrup bottles + glowing 3D medical cross (+)
        const rxCounter = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.75, 0.94, 0.46), clinicCounterMat);
        rxCounter.position.set(bayCenterX, 0.47, faceZ - dir * 0.38);
        const rxStripe = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.72, 0.12, 0.48), clinicGreenMat);
        rxStripe.position.set(bayCenterX, 0.84, faceZ - dir * 0.38);
        parent.add(rxCounter, rxStripe);

        // 3D Glowing Medical Cross (+) mounted cleanly at top-right of clinic glass
        const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.05), clinicGreenMat);
        crossV.position.set(bayCenterX + bayW * 0.3, gfH - 0.72, faceZ - dir * 0.16);
        const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.05), clinicGreenMat);
        crossH.position.set(bayCenterX + bayW * 0.3, gfH - 0.72, faceZ - dir * 0.16);
        parent.add(crossV, crossH);

        // Amber medicine syrup bottles & blister dispenser on pharmacy counter
        const bottleMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.25 });
        for (let m = 0; m < 4; m++) {
          const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.15, 7), bottleMat);
          bottle.position.set(bayCenterX - 0.55 + m * 0.22, 1.02, faceZ - dir * 0.36);
          parent.add(bottle);
        }
      } else if (shopInfo.style === 'sweets') {
        // Brushed stainless-steel & glass Indian Halwai Mithai Counter with 3D laddoo pyramids & silver barfi trays!
        const baseCounter = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.65, 0.88, 0.5), sweetSteelMat);
        baseCounter.position.set(bayCenterX, 0.44, faceZ - dir * 0.38);
        const glassCase = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.72, 0.42, 0.46), shopGlassMat);
        glassCase.position.set(bayCenterX, 1.09, faceZ - dir * 0.38);
        parent.add(baseCounter, glassCase);

        for (let t = 0; t < 3; t++) {
          const tx = bayCenterX - 0.78 + t * 0.78;
          const tray = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.34), sweetSteelMat);
          tray.position.set(tx, 0.91, faceZ - dir * 0.38);
          parent.add(tray);
          if (t === 1) {
            const barfi = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.24), barfiMat);
            barfi.position.set(tx, 0.96, faceZ - dir * 0.38);
            parent.add(barfi);
          } else {
            for (let ld = 0; ld < 4; ld++) {
              const laddu = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), ladduMat);
              laddu.position.set(tx - 0.14 + ld * 0.095, 0.97, faceZ - dir * 0.38);
              parent.add(laddu);
            }
          }
        }
      } else if (shopInfo.style === 'textile') {
        // Warm Teak Saree/Fabric Counter with 3D rolled Banarasi silk bolts!
        const counter = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.7, 0.9, 0.5), counterWoodMat);
        counter.position.set(bayCenterX, 0.45, faceZ - dir * 0.38);
        parent.add(counter);

        for (let r = 0; r < 4; r++) {
          const roll = new THREE.Mesh(
            new THREE.CylinderGeometry(0.075, 0.075, 0.52, 8),
            fabricRollMats[(seed + r) % fabricRollMats.length]
          );
          roll.rotation.z = Math.PI / 2;
          roll.position.set(bayCenterX - 0.72 + r * 0.48, 0.98, faceZ - dir * 0.36);
          parent.add(roll);
        }
      } else {
        // Sleek Modern Mobile & Electronics Showroom Glass Counter with angled illuminated phone stands!
        const counter = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.7, 0.94, 0.48), techCounterMat);
        counter.position.set(bayCenterX, 0.47, faceZ - dir * 0.38);
        const screenGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        parent.add(counter);

        for (let p = 0; p < 4; p++) {
          const stand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.03), screenGlowMat);
          stand.position.set(bayCenterX - 0.68 + p * 0.45, 1.06, faceZ - dir * 0.36);
          stand.rotation.x = dir * -0.25;
          parent.add(stand);
        }
      }

      // Aluminum storefront frame & subtle transparent reflective glass pane
      const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(bayW - 0.24, gfH - 0.35), shopGlassMat);
      glassPane.position.set(bayCenterX, gfH / 2 - 0.05, faceZ - dir * 0.08);
      glassPane.rotation.y = dir === 1 ? 0 : Math.PI;
      const frameMid = new THREE.Mesh(new THREE.BoxGeometry(0.055, gfH - 0.3, 0.055), alumFrameMat);
      frameMid.position.set(bayCenterX + bayW * 0.2, gfH / 2, faceZ - dir * 0.06);
      parent.add(glassPane, frameMid);

      // Projecting 3D Backlit Shop Signboard Lightbox mounted ABOVE this bay!
      const signTex = createShopSignTexture(
        maxAniso,
        shopInfo.title,
        shopInfo.sub,
        shopInfo.bg,
        shopInfo.txt,
        shopInfo.acc
      );
      const signFrontMat = new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: 0xffffff,
        emissiveMap: signTex,
        emissiveIntensity: 0.45,
        roughness: 0.26,
      });
      signFrontMat.userData.minEmissive = 0.42;
      nightEmissiveMaterials.push(signFrontMat);

      const signHousing = new THREE.Mesh(
        new THREE.BoxGeometry(bayW - 0.12, 0.78, 0.22),
        [alumFrameMat, alumFrameMat, alumFrameMat, alumFrameMat, dir === 1 ? signFrontMat : alumFrameMat, dir === -1 ? signFrontMat : alumFrameMat]
      );
      signHousing.position.set(bayCenterX, gfH - 0.22, faceZ + dir * 0.14);
      parent.add(signHousing);
    };

    // Bay 0 (Left): Open Showroom A
    addOpenShopBay(-baySpan, baySpan, entry.shopA, bldgIdx * 3);
    // Bay 1 (Middle): Open Showroom B
    addOpenShopBay(0, baySpan, entry.shopB, bldgIdx * 3 + 2);
    // Bay 2 (Right): Authentic Recessed Corrugated Steel Rolling Shutter Shop Bay!
    const shutterPlane = new THREE.Mesh(new THREE.PlaneGeometry(baySpan - 0.24, gfH - 0.45), shutterMat);
    shutterPlane.position.set(baySpan, (gfH - 0.45) / 2, faceZ - dir * 0.28);
    shutterPlane.rotation.y = dir === 1 ? 0 : Math.PI;
    const shutterHood = new THREE.Mesh(new THREE.BoxGeometry(baySpan - 0.16, 0.36, 0.34), alumFrameMat);
    shutterHood.position.set(baySpan, gfH - 0.22, faceZ - dir * 0.18);
    parent.add(shutterPlane, shutterHood);

    // UPPER FLOORS: Protruding 3D Concrete Balcony Slab + 3D Wrought-Iron Railings + Recessed Windows + Split ACs!
    const balcY = gfH + 0.38;
    const balcDepth = 0.78;
    const balcSlab = new THREE.Mesh(new THREE.BoxGeometry(mw + 0.32, 0.22, balcDepth), plasterMat);
    balcSlab.position.set(0, balcY, faceZ + dir * (balcDepth / 2 - 0.04));
    parent.add(balcSlab);

    // 3D Iron Balcony Railing (top bar, bottom bar, vertical iron bars!)
    const railZ = faceZ + dir * (balcDepth - 0.1);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(mw + 0.12, 0.06, 0.06), ironGrillMat);
    topRail.position.set(0, balcY + 1.05, railZ);
    const midRail = new THREE.Mesh(new THREE.BoxGeometry(mw + 0.12, 0.04, 0.04), ironGrillMat);
    midRail.position.set(0, balcY + 0.54, railZ);
    parent.add(topRail, midRail);

    const postCount = 11;
    for (let k = 0; k < postCount; k++) {
      const kx = -mw / 2 + 0.25 + (k / (postCount - 1)) * (mw - 0.5);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.98, 0.045), ironGrillMat);
      post.position.set(kx, balcY + 0.56, railZ);
      parent.add(post);
    }

    // Upper Floor Recessed Apartment Windows + Concrete Chhajja Sunshades (2 rows if building tall enough)
    const upperRows = mh > 9.7 ? [balcY + 1.45, balcY + 4.05] : [balcY + 1.55];
    upperRows.forEach((wy, rowIdx) => {
      for (let w = 0; w < 3; w++) {
        const wx = -mw * 0.32 + w * (mw * 0.32);
        const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.55, 0.14), ironGrillMat);
        wFrame.position.set(wx, wy, faceZ - dir * 0.02);
        const wGlass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 1.38, 0.16), upperWinMat);
        wGlass.position.set(wx, wy, faceZ - dir * 0.01);
        const chhajja = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 0.44), parapetRoofMat);
        chhajja.position.set(wx, wy + 0.88, faceZ + dir * 0.18);
        parent.add(wFrame, wGlass, chhajja);
      }

      // Wall-mounted 3D Split AC Outdoor Compressor Unit on upper facade
      if (rowIdx === 0) {
        const acX = mw * 0.34;
        const acUnit = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 0.36), acBoxMat);
        acUnit.position.set(acX, wy + 0.95, faceZ + dir * 0.18);
        const acFan = new THREE.Mesh(new THREE.CircleGeometry(0.2, 10), acFanMat);
        acFan.position.set(acX - 0.12, wy + 0.95, faceZ + dir * 0.365);
        acFan.rotation.y = dir === 1 ? 0 : Math.PI;
        parent.add(acUnit, acFan);
      }
    });
  };

  marketSpecs.forEach(([mx, mz, mw, mh, md, catalogIdx]) => {
    const entry = bazaarCatalog[catalogIdx % bazaarCatalog.length];
    const localPlaster = bazaarPlasterBase.clone();
    localPlaster.color.setHex(entry.wallTint);

    const bldg = new THREE.Group();
    bldg.position.set(mx, 0.15, mz);

    // Core structural mass (recessed cleanly on ground floor along Z so 3D shops have genuine alcove depth!)
    const upperH = mh - 3.55;
    const upperBody = new THREE.Mesh(
      new THREE.BoxGeometry(mw, upperH, md),
      [localPlaster, localPlaster, parapetRoofMat, parapetRoofMat, localPlaster, localPlaster]
    );
    upperBody.position.set(0, 3.55 + upperH / 2, 0);
    upperBody.castShadow = true;
    upperBody.receiveShadow = true;

    const groundCore = new THREE.Mesh(
      new THREE.BoxGeometry(mw - 0.1, 3.55, md - 1.7),
      localPlaster
    );
    groundCore.position.set(0, 3.55 / 2, 0);
    groundCore.castShadow = true;
    groundCore.receiveShadow = true;

    // Rooftop Concrete Parapet Wall Ledge
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(mw + 0.45, 0.62, md + 0.45), parapetRoofMat);
    ledge.position.set(0, mh + 0.25, 0);

    bldg.add(upperBody, groundCore, ledge);

    // Build REAL 3D multi-shop facades on BOTH North (-Z) and South (+Z) street-facing fronts!
    buildShopSideFacade(bldg, mw, mh, md / 2, 1, entry, localPlaster, catalogIdx);
    buildShopSideFacade(bldg, mw, mh, -md / 2, -1, entry, localPlaster, catalogIdx + 1);

    group.add(bldg);
    colliders.push({
      minX: mx - mw / 2 - 0.5,
      maxX: mx + mw / 2 + 0.5,
      minZ: mz - md / 2 - 0.5,
      maxZ: mz + md / 2 + 0.5,
    });
  });

  // =========================================================================
  // 7. ZONE C: INDIAN URBAN HIGH-RISE RESIDENTIAL & COMMERCIAL TOWERS (North Zone Z <= -82)
  // (Warm sandstone & terracotta Indian architecture with rooftop Sintex tanks & chhatri crowns!)
  // =========================================================================
  const towerTex = createModernTowerTextureSet(maxAniso);
  const towerMat = new THREE.MeshStandardMaterial({
    map: towerTex.map,
    bumpMap: towerTex.bumpMap,
    bumpScale: 0.024,
    emissive: 0xffd699,
    emissiveMap: towerTex.emissiveMap,
    emissiveIntensity: 0.14,
    roughness: 0.78,
    metalness: 0.06,
  });
  towerMat.userData.minEmissive = 0.12;
  bumpMaterials.push(towerMat);
  nightEmissiveMaterials.push(towerMat);

  const terracottaTrimMat = new THREE.MeshStandardMaterial({ color: 0x9c452d, roughness: 0.85 });
  const sintexTankMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55 });
  const rooftopCoreMat = new THREE.MeshStandardMaterial({ color: 0xd2bca0, roughness: 0.88 });

  const towerSpecs: [number, number, number, number, number][] = [
    [-92, -90, 15, 19, 14],
    [-48, -90, 15, 22, 14],
    [6, -90, 16, 26, 14],
    [48, -90, 15, 23, 14],
    [92, -90, 15, 19, 14],
    // Far North Indian City Skyline Backdrop beyond NH-44 Highway
    [-68, -124, 20, 28, 15],
    [-30, -124, 20, 34, 15],
    [12, -124, 22, 31, 15],
    [54, -124, 20, 27, 15],
  ];

  const towerInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    towerMat,
    towerSpecs.length
  );
  const towerCapInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    rooftopCoreMat,
    towerSpecs.length
  );
  const towerCrownTrimInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    terracottaTrimMat,
    towerSpecs.length
  );
  const towerTankInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.9, 0.9, 1.8, 10),
    sintexTankMat,
    towerSpecs.length * 2
  );
  const indianTowerTints = [0xf2dfc6, 0xead0b3, 0xe5c8a8, 0xeddcc8, 0xe3c39f];
  towerSpecs.forEach(([bx, bz, bw, bh, bd], i) => {
    dummy.position.set(bx, 0.15 + bh / 2, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(bw, bh, bd);
    dummy.updateMatrix();
    towerInst.setMatrixAt(i, dummy.matrix);
    tint.setHex(indianTowerTints[i % indianTowerTints.length]);
    towerInst.setColorAt(i, tint);

    // Warm Indian terracotta cornice parapet collar around roofline
    dummy.position.set(bx, 0.15 + bh + 0.42, bz);
    dummy.scale.set(bw + 0.65, 0.85, bd + 0.65);
    dummy.updateMatrix();
    towerCrownTrimInst.setMatrixAt(i, dummy.matrix);

    // Rooftop staircase & lift mumty room
    dummy.position.set(bx, 0.15 + bh + 1.65, bz);
    dummy.scale.set(bw * 0.46, 2.2, bd * 0.46);
    dummy.updateMatrix();
    towerCapInst.setMatrixAt(i, dummy.matrix);

    // Iconic Indian blue rooftop water storage tanks (2 per tower!)
    dummy.scale.set(1, 1, 1);
    dummy.position.set(bx - bw * 0.24, 0.15 + bh + 1.5, bz + bd * 0.2);
    dummy.updateMatrix();
    towerTankInst.setMatrixAt(i * 2, dummy.matrix);
    dummy.position.set(bx + bw * 0.24, 0.15 + bh + 1.5, bz - bd * 0.2);
    dummy.updateMatrix();
    towerTankInst.setMatrixAt(i * 2 + 1, dummy.matrix);

    colliders.push({
      minX: bx - bw / 2 - 0.5,
      maxX: bx + bw / 2 + 0.5,
      minZ: bz - bd / 2 - 0.5,
      maxZ: bz + bd / 2 + 0.5,
    });
  });
  towerInst.computeBoundingSphere();
  towerCapInst.computeBoundingSphere();
  towerCrownTrimInst.computeBoundingSphere();
  towerTankInst.computeBoundingSphere();
  group.add(towerInst, towerCapInst, towerCrownTrimInst, towerTankInst);

  // =========================================================================
  // 8. REALISTIC MULTI-TIER INSTANCED INDIAN NEEM TREES & BUSHES
  // (Photorealistic weathered bark & tropical neem leaf PBR textures!)
  // =========================================================================
  const neemSpots: [number, number, number][] = [
    // Central Park Shade Trees
    [-11, -44, 1.15], [11, -44, 1.1], [-11, -59, 1.2], [11, -59, 1.08],
    [0, -42, 0.95], [0, -61, 1.0],
    // Villa Colony & South Ring Road Avenue Shade Trees (lush greenery all around Villa #14!)
    [-31, 16, 1.1], [-61, 16, 1.05], [31, 16, 1.15], [61, 16, 1.0],
    [-31, 0, 1.0], [31, 0, 1.05], [-16, 0, 0.95], [16, 0, 1.0],
    [-31, 51, 1.12], [31, 51, 1.1], [-16, 68, 1.08], [16, 68, 1.12],
    [-60, 68, 1.05], [60, 68, 1.08], [-32, 68, 1.0], [32, 68, 1.05],
    // Bazaar & Downtown Footpath Neem Trees
    [-60, -24, 1.1], [60, -24, 1.15], [-31, -39, 1.0], [31, -39, 1.1],
    [-60, -64, 1.05], [60, -64, 1.1], [-17, -79, 1.05], [17, -79, 1.15],
    [-31, -100, 1.0], [31, -100, 1.1], [-76, 16, 1.05], [76, 16, 1.05],
  ];

  const treePbr = createTreeFoliageBarkSets(maxAniso);
  const trunkMat = new THREE.MeshStandardMaterial({
    map: treePbr.bark.map,
    bumpMap: treePbr.bark.bumpMap,
    bumpScale: 0.045,
    roughness: 0.94,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    map: treePbr.foliage.map,
    bumpMap: treePbr.foliage.bumpMap,
    bumpScale: 0.032,
    roughness: 0.86,
  });
  bumpMaterials.push(trunkMat, foliageMat);

  // Tapered Bark Trunks with Root Flare (1 InstancedMesh!)
  const neemTrunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.15, 0.3, 2.7, 9),
    trunkMat,
    neemSpots.length
  );
  // 6 Overlapping Organic Botanical Leaf Canopy Clusters per Neem Tree (1 InstancedMesh!)
  const clustersPerTree = 6;
  const neemCrowns = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1.0, 2),
    foliageMat,
    neemSpots.length * clustersPerTree
  );
  const clusterOffsets: [number, number, number, number, number][] = [
    [0, 3.65, 0, 1.55, 0.72],
    [1.02, 3.15, 0.45, 1.15, 0.68],
    [-0.98, 3.22, 0.35, 1.18, 0.7],
    [0.2, 3.2, -0.96, 1.2, 0.68],
    [-0.25, 4.18, -0.2, 1.08, 0.64],
    [0.65, 3.68, -0.55, 0.98, 0.66],
  ];

  neemSpots.forEach(([tx, tz, s], i) => {
    dummy.position.set(tx, 1.35 * s, tz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    neemTrunks.setMatrixAt(i, dummy.matrix);

    const rotY = (i * 1.13) % (Math.PI * 2);
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    clusterOffsets.forEach(([ox, oy, oz, rad, yFlat], cIdx) => {
      const rx = ox * cosR - oz * sinR;
      const rz = ox * sinR + oz * cosR;
      dummy.position.set(tx + rx * s, oy * s, tz + rz * s);
      dummy.rotation.set(cIdx * 0.4, rotY + cIdx, cIdx * 0.25);
      dummy.scale.set(rad * s, rad * yFlat * s, rad * (cIdx % 2 === 0 ? 1.06 : 0.94) * s);
      dummy.updateMatrix();
      const idx = i * clustersPerTree + cIdx;
      neemCrowns.setMatrixAt(idx, dummy.matrix);
      // Natural sunlit/shaded foliage tone variation preserving real leaf detail!
      tint.setHSL(0.32 + ((i + cIdx) % 4) * 0.015, 0.16, 0.78 + (cIdx % 3) * 0.09);
      neemCrowns.setColorAt(idx, tint);
    });
  });
  neemTrunks.computeBoundingSphere();
  neemCrowns.computeBoundingSphere();
  const treePlaceholderGroup = new THREE.Group();
  treePlaceholderGroup.add(neemTrunks, neemCrowns);
  group.add(treePlaceholderGroup);

  // =========================================================================
  // 9. MODERN CURVED INDIAN STREETLIGHTS + WARM NIGHT ASPHALT LIGHT POOLS!
  // =========================================================================
  // [x, z, dirX, dirZ]
  const lampCoords: [number, number, number, number][] = [];
  for (const rz of CITY_LAYOUT.ewRoadsZ) {
    for (let x = -84; x <= 84; x += 28) {
      if (Math.abs(x - 6) < 10 && rz === 8) continue; // Keep Villa Main Gate entrance clear!
      if (Math.abs(x + 2) < 6 && rz === 60) continue; // Keep Villa Backyard Rear Archway clear!
      lampCoords.push([x, rz - 6.8, 0, 1], [x, rz + 6.8, 0, -1]);
    }
  }
  // Additional streetlamps along North-South Bazaar & Colony Avenues so shops & sidewalks shine at night!
  for (const rx of CITY_LAYOUT.nsRoadsX) {
    for (const z of [-92, -52, -12, 34]) {
      lampCoords.push([rx - 6.2, z, 1, 0], [rx + 6.2, z, -1, 0]);
    }
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.72 });
  const streetBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe8b3 });

  // Bright radial warm glow decal under every streetlamp
  const poolCanvas = document.createElement('canvas');
  poolCanvas.width = 64;
  poolCanvas.height = 64;
  const pCtx = poolCanvas.getContext('2d')!;
  const pGrad = pCtx.createRadialGradient(32, 32, 2, 32, 32, 31);
  pGrad.addColorStop(0, 'rgba(255, 228, 158, 0.90)');
  pGrad.addColorStop(0.45, 'rgba(255, 204, 118, 0.44)');
  pGrad.addColorStop(1, 'rgba(255, 180, 90, 0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 64, 64);
  const poolTex = new THREE.CanvasTexture(poolCanvas);
  const streetLightPoolMat = new THREE.MeshBasicMaterial({
    map: poolTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const lampPoles = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.075, 0.11, 5.6, 6),
    poleMat,
    lampCoords.length
  );
  const lampArms = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.08, 0.08, 1.15),
    poleMat,
    lampCoords.length
  );
  const lampBulbs = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.28, 0.1, 0.46),
    streetBulbMat,
    lampCoords.length
  );
  const lampPools = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(15.5, 15.5),
    streetLightPoolMat,
    lampCoords.length
  );

  const lampWorldSpots: [number, number][] = [];
  lampCoords.forEach(([lx, lz, dx, dz], i) => {
    const yaw = Math.atan2(dx, dz);
    dummy.position.set(lx, 2.8, lz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoles.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx + dx * 0.45, 5.58, lz + dz * 0.45);
    dummy.updateMatrix();
    lampArms.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx + dx * 0.85, 5.5, lz + dz * 0.85);
    dummy.updateMatrix();
    lampBulbs.setMatrixAt(i, dummy.matrix);

    const px = lx + dx * 2.2;
    const pz = lz + dz * 2.2;
    lampWorldSpots.push([px, pz]);
    dummy.position.set(px, roadY + 0.025, pz);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    lampPools.setMatrixAt(i, dummy.matrix);
  });
  lampPoles.computeBoundingSphere();
  lampArms.computeBoundingSphere();
  lampBulbs.computeBoundingSphere();
  lampPools.computeBoundingSphere();
  group.add(lampPoles, lampArms, lampBulbs, lampPools);

  // =========================================================================
  // 10. AUTHENTIC INDIAN CITY REALISM DETAILS (Medians, Highway Gantries,
  //     Bus Shelters, Traffic Signals & Rooftop Sintex Water Tanks!)
  // =========================================================================

  // 10A. Boulevard Road Medians with Concrete Kerbs & Trimmed Green Planters (Instanced -> 2 draw calls!)
  const medianSpecs: [number, number, number, boolean][] = [
    // [cx, cz, length, isEW] — placed strictly in center of long road spans, clear of intersections & Villa Gate!
    [-46, -32, 24, true],
    [0, -32, 28, true],
    [46, -32, 24, true],
    [-46, -72, 24, true],
    [0, -72, 28, true],
    [46, -72, 24, true],
    [-24, -12, 20, false],
    [24, -12, 20, false],
    [-24, -52, 20, false],
    [24, -52, 20, false],
  ];
  const medianCurbInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.24, 1),
    curbMat,
    medianSpecs.length
  );
  const medianPlantInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.42, 1),
    foliageMat,
    medianSpecs.length
  );
  medianSpecs.forEach(([mx, mz, len, isEW], i) => {
    dummy.position.set(mx, 0.16, mz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(isEW ? len : 0.78, 1, isEW ? 0.78 : len);
    dummy.updateMatrix();
    medianCurbInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(mx, 0.46, mz);
    dummy.scale.set(isEW ? len - 1.4 : 0.5, 1, isEW ? 0.5 : len - 1.4);
    dummy.updateMatrix();
    medianPlantInst.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.33, 0.48, 0.27);
    medianPlantInst.setColorAt(i, tint);
  });
  medianCurbInst.computeBoundingSphere();
  medianPlantInst.computeBoundingSphere();
  group.add(medianCurbInst, medianPlantInst);

  // 10B. 2 Overhead Indian NHAI Green Highway Sign Gantries spanning Midtown & Cyber Hub Avenues!
  const steelGantryMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.75 });
  const buildHighwayGantry = (
    gx: number,
    gz: number,
    rotY: number,
    leftTxt: string,
    midTxt: string,
    rightTxt: string
  ) => {
    const g = new THREE.Group();
    g.position.set(gx, 0.04, gz);
    g.rotation.y = rotY;
    const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.2, 8), steelGantryMat);
    pillarL.position.set(-6.6, 3.1, 0);
    const pillarR = pillarL.clone();
    pillarR.position.x = 6.6;
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.35, 0.35), steelGantryMat);
    crossBeam.position.set(0, 6.1, 0);
    const boardTex = createRoadGantryTexture(maxAniso, leftTxt, midTxt, rightTxt);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 1.85, 0.16),
      new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.35 })
    );
    board.position.set(0, 5.8, 0);
    g.add(pillarL, pillarR, crossBeam, board);
    group.add(g);
  };
  buildHighwayGantry(-24, -18, 0, 'WEST BAZAAR', 'CYBER HUB', 'CENTRAL PARK');
  buildHighwayGantry(24, -56, 0, 'CENTRAL PARK', 'NH-44 / IT PARK', 'EAST HERITAGE');

  // 10C. 4 Central Intersection Traffic Signals (Red / Amber / Green Signal Heads!)
  const sigHousingMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.5 });
  const redSigMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const greenSigMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const signalIntersections: [number, number][] = [
    [-17.2, -25.2],
    [17.2, -25.2],
    [-17.2, -65.2],
    [17.2, -65.2],
  ];
  signalIntersections.forEach(([sx, sz], idx) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 0.14, sz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 4.9, 7), poleMat);
    pole.position.y = 2.45;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.12), poleMat);
    arm.position.set(sx < 0 ? -1.2 : 1.2, 4.7, 0);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.28), sigHousingMat);
    box.position.set(sx < 0 ? -2.2 : 2.2, 4.5, 0);
    const activeLight = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 10),
      idx % 2 === 0 ? greenSigMat : redSigMat
    );
    activeLight.position.set(sx < 0 ? -2.2 : 2.2, idx % 2 === 0 ? 4.22 : 4.78, 0.15);
    sg.add(pole, arm, box, activeLight);
    group.add(sg);
  });

  // 10D. 2 Midtown Indian Bus / Metro Shelters on Raised Footpaths
  const shelterBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.35 });
  const shelterGlassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.42,
    roughness: 0.12,
  });
  const busShelterGroup = new THREE.Group();
  for (const [bx, bz, ry] of [
    [-3, -24.8, 0],
    [40, 1.2, Math.PI],
  ] as const) {
    const sh = new THREE.Group();
    sh.position.set(bx, 0.15, bz);
    sh.rotation.y = ry;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 1.75), shelterBlueMat);
    roof.position.set(0, 2.55, 0);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 0.08), shelterGlassMat);
    backWall.position.set(0, 1.25, -0.72);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.46), steelGantryMat);
    bench.position.set(0, 0.56, -0.34);
    for (const px of [-2.0, 2.0]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), poleMat);
      p.position.set(px, 1.25, -0.7);
      sh.add(p);
    }
    sh.add(roof, backWall, bench);
    busShelterGroup.add(sh);
  }
  group.add(busShelterGroup);

  // 10E. Iconic Indian Rooftop Black Sintex Water Tanks & AC Units on Bazaar Buildings (Instanced -> 2 draw calls!)
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55 });
  const acMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
  const tankInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.58, 0.58, 1.35, 10),
    tankMat,
    marketSpecs.length * 2
  );
  const acInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.85, 0.62, 0.42),
    acMat,
    marketSpecs.length * 2
  );
  marketSpecs.forEach(([mx, mz, mw, mh, md], i) => {
    const roofY = 0.15 + mh + 0.58;
    // Two rooftop Sintex overhead tanks per Indian market roof
    dummy.position.set(mx - mw * 0.25, roofY + 0.65, mz - md * 0.22);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    tankInst.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(mx - mw * 0.25 + 1.45, roofY + 0.65, mz - md * 0.22);
    dummy.updateMatrix();
    tankInst.setMatrixAt(i * 2 + 1, dummy.matrix);

    // Outdoor split AC compressor boxes mounted on rooftop edge
    dummy.position.set(mx + mw * 0.28, roofY + 0.3, mz + md * 0.24);
    dummy.updateMatrix();
    acInst.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(mx + mw * 0.28 - 1.2, roofY + 0.3, mz + md * 0.24);
    dummy.updateMatrix();
    acInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  });
  tankInst.computeBoundingSphere();
  acInst.computeBoundingSphere();
  group.add(tankInst, acInst);

  // 10F. Realistic Multi-Part Sculpted Parked Indian Cars (Wheels, Alloy Rims, Windshields, Bumpers & Lights!)
  const parkedCarSpots: [number, number, number, number][] = [
    // [x, z, rotY, paintHex] — parked neatly off the driving lanes, clear of gates & food stalls!
    [-34, 15.2, Math.PI / 2, 0xe2e8f0],
    [34, 15.2, -Math.PI / 2, 0x3b82f6],
    [-54, 1.2, Math.PI / 2, 0xd97706],
    [54, 1.2, -Math.PI / 2, 0x64748b],
    [-42, -25.2, Math.PI / 2, 0xb91c1c],
    [42, -25.2, -Math.PI / 2, 0xf1f5f9],
    [-42, -65.2, Math.PI / 2, 0x0f766e],
    [42, -65.2, -Math.PI / 2, 0x334155],
    [-42, 67.2, Math.PI / 2, 0xe2e8f0],
    [42, 67.2, -Math.PI / 2, 0x2563eb],
    [14, 67.2, Math.PI / 2, 0x9a3412],
    [-14, -79.2, Math.PI / 2, 0x475569],
  ];
  const parkedBodyMat = new THREE.MeshStandardMaterial({ roughness: 0.24, metalness: 0.65 });
  const parkedRoofMat = new THREE.MeshStandardMaterial({ roughness: 0.24, metalness: 0.65 });
  const parkedGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.82 });
  const parkedBumperMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72, metalness: 0.2 });
  const parkedAlloyMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.22, metalness: 0.88 });
  const parkedHeadMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xffeec2, emissiveIntensity: 0.3, roughness: 0.12 });
  const parkedTailMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xdc2626, emissiveIntensity: 0.35, roughness: 0.22 });

  const parkedCount = parkedCarSpots.length;
  const parkedChassisInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.74, 0.52, 3.92), parkedBodyMat, parkedCount);
  const parkedCabinInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.52, 0.46, 1.98), parkedRoofMat, parkedCount);
  const parkedGlassInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.56, 0.36, 2.08), parkedGlassMat, parkedCount);
  const parkedBumperInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.78, 0.22, 4.04), parkedBumperMat, parkedCount);
  const parkedHeadInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), parkedHeadMat, parkedCount * 2);
  const parkedTailInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), parkedTailMat, parkedCount * 2);

  const tireGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.22, 12);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const parkedTireInst = new THREE.InstancedMesh(tireGeo, parkedBumperMat, parkedCount * 4);
  const parkedRimInst = new THREE.InstancedMesh(rimGeo, parkedAlloyMat, parkedCount * 4);

  const wheelLocalOffsets: [number, number][] = [
    [-0.84, 1.22],
    [0.84, 1.22],
    [-0.84, -1.22],
    [0.84, -1.22],
  ];

  parkedCarSpots.forEach(([cx, cz, ry, hex], i) => {
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);
    const toWorldPos = (lx: number, ly: number, lz: number) => {
      dummy.position.set(cx + lx * cosY + lz * sinY, ly, cz - lx * sinY + lz * cosY);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
    };

    tint.setHex(hex);

    // Lower painted body hull sitting cleanly on suspension height (Y = 0.62)
    toWorldPos(0, 0.62, 0);
    parkedChassisInst.setMatrixAt(i, dummy.matrix);
    parkedChassisInst.setColorAt(i, tint);

    // Upper painted roof cabin (offset slightly back for realistic hood length!)
    toWorldPos(0, 1.08, -0.2);
    parkedCabinInst.setMatrixAt(i, dummy.matrix);
    parkedCabinInst.setColorAt(i, tint);

    // Wrap-around dark tinted glass band
    toWorldPos(0, 1.04, -0.2);
    parkedGlassInst.setMatrixAt(i, dummy.matrix);

    // Lower matte-black bumpers & side skirts
    toWorldPos(0, 0.34, 0);
    parkedBumperInst.setMatrixAt(i, dummy.matrix);

    // Headlights & Taillights
    [-0.58, 0.58].forEach((lx, li) => {
      toWorldPos(lx, 0.68, 1.98);
      parkedHeadInst.setMatrixAt(i * 2 + li, dummy.matrix);
      toWorldPos(lx, 0.68, -1.98);
      parkedTailInst.setMatrixAt(i * 2 + li, dummy.matrix);
    });

    // 4 Real Rubber Wheels & Alloy Hubs grounded flush on road/footpath
    wheelLocalOffsets.forEach(([wx, wz], wi) => {
      toWorldPos(wx, 0.34, wz);
      parkedTireInst.setMatrixAt(i * 4 + wi, dummy.matrix);
      parkedRimInst.setMatrixAt(i * 4 + wi, dummy.matrix);
    });

    const halfX = Math.abs(Math.sin(ry)) > 0.5 ? 2.05 : 1.0;
    const halfZ = Math.abs(Math.sin(ry)) > 0.5 ? 1.0 : 2.05;
    colliders.push({
      minX: cx - halfX,
      maxX: cx + halfX,
      minZ: cz - halfZ,
      maxZ: cz + halfZ,
    });
  });
  const parkedCarPlaceholderGroup = new THREE.Group();
  [
    parkedChassisInst,
    parkedCabinInst,
    parkedGlassInst,
    parkedBumperInst,
    parkedHeadInst,
    parkedTailInst,
    parkedTireInst,
    parkedRimInst,
  ].forEach((inst) => {
    inst.computeBoundingSphere();
    parkedCarPlaceholderGroup.add(inst);
  });
  group.add(parkedCarPlaceholderGroup);

  // 10G. Real Slatted Teak & Cast-Iron Park / Footpath Benches (Instanced -> 4 draw calls!)
  const benchWoodSet = createCartWoodTextureSet(maxAniso);
  const benchWoodMat = new THREE.MeshStandardMaterial({
    map: benchWoodSet.map,
    bumpMap: benchWoodSet.bumpMap,
    bumpScale: 0.015,
    roughness: 0.72,
  });
  bumpMaterials.push(benchWoodMat);

  const benchSpots: [number, number, number][] = [
    [-6.5, -46.5, 0],
    [6.5, -46.5, 0],
    [-6.5, -57.5, Math.PI],
    [6.5, -57.5, Math.PI],
    [-12, -40.8, 0],
    [12, -40.8, 0],
    [-10, 52.8, 0],
    [10, 67.2, Math.PI],
    [-38, 15.8, 0],
    [38, 15.8, 0],
    [-38, -38.8, 0],
    [38, -38.8, 0],
  ];
  const benchSeatInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.78, 0.075, 0.48), benchWoodMat, benchSpots.length);
  const benchBackInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.78, 0.34, 0.06), benchWoodMat, benchSpots.length);
  const benchLegInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.56, 0.48), poleMat, benchSpots.length * 2);
  benchSpots.forEach(([bx, bz, ry], i) => {
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);
    const placePart = (lx: number, ly: number, lz: number, tiltX = 0) => {
      dummy.position.set(bx + lx * cosY + lz * sinY, ly, bz - lx * sinY + lz * cosY);
      dummy.rotation.set(tiltX, ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
    };

    placePart(0, 0.54, 0);
    benchSeatInst.setMatrixAt(i, dummy.matrix);

    placePart(0, 0.82, -0.22, -0.14);
    benchBackInst.setMatrixAt(i, dummy.matrix);

    placePart(-0.76, 0.41, 0);
    benchLegInst.setMatrixAt(i * 2, dummy.matrix);
    placePart(0.76, 0.41, 0);
    benchLegInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  });
  benchSeatInst.computeBoundingSphere();
  benchBackInst.computeBoundingSphere();
  benchLegInst.computeBoundingSphere();
  const benchPlaceholderGroup = new THREE.Group();
  benchPlaceholderGroup.add(benchSeatInst, benchBackInst, benchLegInst);
  group.add(benchPlaceholderGroup);

  // =========================================================================
  // 12. AUTHENTIC INDIAN STREET CHAOS: OVERHEAD BAZAAR CABLES, FESTIVE BUNTING,
  //     BILINGUAL HINDI/ENGLISH WALL POSTERS & YELLOW-BLACK STREET BOLLARDS!
  // =========================================================================
  // 12A. Overhead sagging Indian electric & cable TV wires across bazaar avenues (1 draw call!)
  const wireVerts: number[] = [];
  const addSaggingWire = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, sag: number) => {
    const segs = 6;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const px0 = x1 + (x2 - x1) * t0;
      const pz0 = z1 + (z2 - z1) * t0;
      const py0 = y1 + (y2 - y1) * t0 - Math.sin(t0 * Math.PI) * sag;
      const px1 = x1 + (x2 - x1) * t1;
      const pz1 = z1 + (z2 - z1) * t1;
      const py1 = y1 + (y2 - y1) * t1 - Math.sin(t1 * Math.PI) * sag;
      wireVerts.push(px0, py0, pz0, px1, py1, pz1);
    }
  };
  const bazaarWireSpans: [number, number, number, number, number][] = [
    // Across Midtown Bazaar Road (Z = -32)
    [-16, -25.5, -16, -38.5, 0.72],
    [16, -25.5, 16, -38.5, 0.78],
    [-36, -25.5, -36, -38.5, 0.68],
    [36, -25.5, 36, -38.5, 0.75],
    // Across N-S Bazaar Avenues (X = -24 and X = +24)
    [-30.5, -18, -17.5, -18, 0.7],
    [-30.5, -6, -17.5, -6, 0.65],
    [17.5, -18, 30.5, -18, 0.72],
    [17.5, -6, 30.5, -6, 0.68],
    [-30.5, -46, -17.5, -46, 0.7],
    [17.5, -46, 30.5, -46, 0.74],
    // Along Midtown Bazaar sidewalk poles
    [-16, 1.2, 16, 1.2, 0.85],
    [-16, -25.5, 16, -25.5, 0.88],
  ];
  for (const [x1, z1, x2, z2, sag] of bazaarWireSpans) {
    addSaggingWire(x1, 6.2, z1, x2, 6.2, z2, sag);
    addSaggingWire(x1, 5.75, z1, x2, 5.75, z2, sag * 1.18);
  }
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wireVerts, 3));
  const wireLines = new THREE.LineSegments(
    wireGeo,
    new THREE.LineBasicMaterial({ color: 0x1e232a })
  );
  group.add(wireLines);

  // 12B. Festive Colorful Indian Street Pennant Bunting draped over Bazaar lanes (1 InstancedMesh!)
  const buntingSpans: [number, number, number, number][] = [
    [-16.8, -25.6, -16.8, -38.4],
    [16.8, -25.6, 16.8, -38.4],
    [-30.2, -12, -17.6, -12],
    [17.6, -12, 30.2, -12],
    [-16.8, -65.6, -16.8, -78.4],
    [16.8, -65.6, 16.8, -78.4],
  ];
  const flagsPerSpan = 11;
  const flagGeo = new THREE.ConeGeometry(0.18, 0.34, 3);
  flagGeo.rotateX(Math.PI);
  const flagInst = new THREE.InstancedMesh(
    flagGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }),
    buntingSpans.length * flagsPerSpan
  );
  const buntingColors = [0xf97316, 0xfacc15, 0xef4444, 0x10b981, 0xec4899, 0x3b82f6];
  let flagIdx = 0;
  buntingSpans.forEach(([x1, z1, x2, z2]) => {
    const yaw = Math.atan2(x2 - x1, z2 - z1);
    for (let f = 0; f < flagsPerSpan; f++) {
      const t = (f + 0.5) / flagsPerSpan;
      const fx = x1 + (x2 - x1) * t;
      const fz = z1 + (z2 - z1) * t;
      const fy = 5.45 - Math.sin(t * Math.PI) * 0.65;
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      flagInst.setMatrixAt(flagIdx, dummy.matrix);
      tint.setHex(buntingColors[flagIdx % buntingColors.length]);
      flagInst.setColorAt(flagIdx, tint);
      flagIdx++;
    }
  });
  flagInst.computeBoundingSphere();
  group.add(flagInst);

  // 12C. Bilingual Hindi (Devanagari) + English Street Posters & Shop Wall Boards across Midtown Bazaar!
  const posterSpecs: [number, number, number, number, string, string, string, string][] = [
    // [x, y, z, rotY, hindi, english, bg, accent]
    [-6.6, 4.95, -4.92, 0, 'गरम जलेबी • समोसा', 'DESI GHEE MITHAI · ₹30', '#991b1b', '#facc15'],
    [6.6, 4.95, -4.92, 0, 'सुपर सेल 50% OFF', 'FESTIVE BAZAAR SALE', '#1e3a8a', '#fbbf24'],
    [-6.6, 4.95, -19.08, Math.PI, 'ताज़ा चाय & चाट', 'CHAI · GOLGAPPA · CHAAT', '#065f46', '#fde047'],
    [6.6, 4.95, -19.08, Math.PI, 'धीरे चलें • बाज़ार', 'SLOW · MARKET ZONE', '#b45309', '#fef08a'],
    [-46, 5.1, -43.92, 0, 'शुद्ध शाकाहारी ढाबा', 'TANDOORI NAAN & THALI', '#7c2d12', '#fbbf24'],
    [46, 5.1, -43.92, 0, 'बनारसी साड़ी हाउस', 'SILK & BRIDAL WEAR', '#881337', '#fcd34d'],
    [-89, 5.0, -4.42, 0, 'ताज़ा मसाला मंडी', 'FRESH INDIAN SPICES', '#14532d', '#facc15'],
    [89, 5.0, -4.42, 0, 'मोबाइल रिपेयर 24x7', 'VLOG MIC & CHARGERS', '#0f172a', '#38bdf8'],
  ];
  const posterGeo = new THREE.PlaneGeometry(2.6, 1.55);
  for (const [px, py, pz, ry, hi, en, bg, acc] of posterSpecs) {
    const tex = createHindiStreetPosterTexture(maxAniso, hi, en, bg, acc);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 });
    const mesh = new THREE.Mesh(posterGeo, mat);
    mesh.position.set(px, py, pz);
    mesh.rotation.y = ry;
    group.add(mesh);
  }

  // 12D. Iconic Indian Yellow-and-Black Street Corner Safety Bollards (1 InstancedMesh!)
  const bollardCoords: [number, number][] = [
    [-16.8, 1.2], [16.8, 1.2], [-16.8, -25.2], [16.8, -25.2],
    [-29.8, 1.2], [29.8, 1.2], [-29.8, -25.2], [29.8, -25.2],
    [-29.8, -38.8], [29.8, -38.8], [-29.8, -65.2], [29.8, -65.2],
  ];
  const bollardInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.1, 0.12, 0.78, 8),
    curbMat,
    bollardCoords.length
  );
  bollardCoords.forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0.53, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bollardInst.setMatrixAt(i, dummy.matrix);
  });
  bollardInst.computeBoundingSphere();
  group.add(bollardInst);

  return {
    group,
    colliders,
    bumpMaterials,
    nightEmissiveMaterials,
    streetBulbMat,
    streetLightPoolMat,
    treePlaceholderGroup,
    neemSpots,
    benchPlaceholderGroup,
    benchSpots,
    parkedCarPlaceholderGroup,
    parkedCarSpots,
    busShelterGroup,
    lampWorldSpots,
  };
}
