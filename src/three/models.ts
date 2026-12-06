import * as THREE from 'three';
import { FoodOffer } from '../types/game';
import {
  createCartWoodTextureSet,
  createFriedPastryTextureSet,
  createHardwoodTextureSet,
  createKeyboardTexture,
  createLinenTextureSet,
  createMonitorScreenTexture,
  createPhotoAwningTextureSet,
  createPlasterTextureSet,
  createQuiltedFabricSet,
  createRugTexture,
  createSecondaryMonitorTexture,
  createSignboardTexture,
  createWallPosterTexture,
  createWalnutTextureSet,
  createWindowViewTexture,
  getIndianClothingTextures,
} from './textures';

export interface VloggerRig {
  root: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  ringLightMesh: THREE.Mesh;
  micMesh: THREE.Mesh;
}

export interface VendorRig {
  root: THREE.Group;
  stirArm: THREE.Group;
  leftArm: THREE.Group;
  head: THREE.Group;
}

export interface HomeObstacle {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface HomeInteriorBundle {
  group: THREE.Group;
  deskPos: THREE.Vector3;
  bedPos: THREE.Vector3;
  doorPos: THREE.Vector3;
  fanBlades: THREE.Group;
  ringLightPos: THREE.Vector3;
  lampLightPos: THREE.Vector3;
  windowLightPos: THREE.Vector3;
  obstacles: HomeObstacle[];
  bumpMaterials: THREE.MeshStandardMaterial[];
}

export interface StallInstance {
  offer: FoodOffer;
  group: THREE.Group;
  vendor: VendorRig;
  interactPos: THREE.Vector3;
  cameraPos: THREE.Vector3;
  cameraLookAt: THREE.Vector3;
  foodCloseupCamPos: THREE.Vector3;
  foodCloseupLookAt: THREE.Vector3;
  reactionCamPos: THREE.Vector3;
  reactionLookAt: THREE.Vector3;
  lightAnchorPos: THREE.Vector3;
  beaconMesh: THREE.Mesh;
  steamPuffs: THREE.Mesh[];
  lockBadgeMesh: THREE.Mesh;
  prepKind: 'chai' | 'golgappa' | 'sizzle';
  prepProp: THREE.Group;
  pourStream?: THREE.Mesh;
  tawaBun?: THREE.Group;
  servePlate: THREE.Group;
}

/** Helper to create smooth beveled rounded extrusions instead of harsh boxes */
function createRoundedBoxGeometry(
  w: number,
  h: number,
  d: number,
  radius = 0.05
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const r = Math.min(radius, w * 0.45, h * 0.45);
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
    bevelSize: r * 0.35,
    bevelThickness: r * 0.3,
  });
  geo.center();
  return geo;
}

interface HeadStyleOptions {
  mustache?: 'none' | 'classic' | 'handlebar';
  beard?: boolean;
  glasses?: boolean;
  hairStyle?: 'short' | 'parted' | 'bun' | 'cap';
  bindi?: boolean;
}

/** Smooth sculpted human head with realistic cranium, nose, lips, ears, brows, eyes & varied hairstyles */
function createSculptedHead(
  skinMat: THREE.Material,
  hairMat: THREE.Material,
  opts: boolean | HeadStyleOptions = false
): THREE.Group {
  const cfg: HeadStyleOptions =
    typeof opts === 'boolean' ? { mustache: opts ? 'classic' : 'none', hairStyle: 'parted' } : opts;
  const head = new THREE.Group();

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.162, 18, 16), skinMat);
  skull.scale.set(0.92, 1.12, 0.98);
  skull.castShadow = true;
  head.add(skull);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.102, 12, 10), skinMat);
  chin.scale.set(0.94, 0.85, 0.92);
  chin.position.set(0, -0.095, 0.045);
  head.add(chin);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.07, 8), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.014, 0.162);
  head.add(nose);

  // Subtle natural mouth/lips
  const lipMat = new THREE.MeshStandardMaterial({ color: 0x8b4a42, roughness: 0.65 });
  const lips = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.036, 4, 6), lipMat);
  lips.rotation.z = Math.PI / 2;
  lips.position.set(0, -0.075, 0.146);
  head.add(lips);

  const earGeo = new THREE.SphereGeometry(0.034, 8, 8);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.scale.set(0.45, 1.15, 0.75);
  leftEar.position.set(-0.148, -0.01, -0.01);
  const rightEar = leftEar.clone();
  rightEar.position.x = 0.148;
  head.add(leftEar, rightEar);

  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.15 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.9 });

  for (const side of [-1, 1]) {
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.021, 9, 8), eyeWhiteMat);
    eyeW.position.set(side * 0.055, 0.022, 0.136);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 8, 8), irisMat);
    iris.position.set(side * 0.055, 0.022, 0.15);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.035, 4, 6), browMat);
    brow.rotation.z = Math.PI / 2 - side * 0.08;
    brow.position.set(side * 0.055, 0.058, 0.144);
    head.add(eyeW, iris, brow);
  }

  if (cfg.bindi) {
    const bindi = new THREE.Mesh(
      new THREE.SphereGeometry(0.009, 7, 6),
      new THREE.MeshBasicMaterial({ color: 0xdc2626 })
    );
    bindi.position.set(0, 0.068, 0.158);
    head.add(bindi);
  }

  if (cfg.glasses) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.7 });
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.0045, 6, 14), frameMat);
      rim.position.set(side * 0.056, 0.022, 0.16);
      head.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.005, 0.005), frameMat);
    bridge.position.set(0, 0.026, 0.162);
    head.add(bridge);
  }

  const hairBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.171, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairBase.scale.set(0.94, 1.1, 1.01);
  hairBase.rotation.x = -0.26;
  hairBase.position.y = 0.02;
  head.add(hairBase);

  if (cfg.hairStyle === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), hairMat);
    bun.position.set(0, 0.03, -0.175);
    head.add(bun);
  } else if (cfg.hairStyle === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.85 });
    const capCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.176, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.46),
      capMat
    );
    capCrown.position.y = 0.035;
    const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.014, 12, 1, false, -0.9, 1.8), capMat);
    capBrim.position.set(0, 0.085, 0.11);
    capBrim.rotation.x = 0.16;
    head.add(capCrown, capBrim);
  } else if (cfg.hairStyle !== 'short') {
    const hairWave = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.105, 6, 8), hairMat);
    hairWave.rotation.z = Math.PI / 2 + 0.14;
    hairWave.position.set(0.01, 0.132, 0.102);
    head.add(hairWave);
  }

  if (cfg.beard) {
    const beardMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 12, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58),
      hairMat
    );
    beardMesh.scale.set(1.02, 0.96, 1.06);
    beardMesh.position.set(0, -0.052, 0.045);
    head.add(beardMesh);
  }

  if (cfg.mustache === 'classic' || cfg.mustache === 'handlebar') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cfg.mustache === 'handlebar' ? -0.1 : -0.08, cfg.mustache === 'handlebar' ? -0.048 : -0.056, 0.13),
      new THREE.Vector3(-0.04, -0.066, 0.158),
      new THREE.Vector3(0, -0.054, 0.165),
      new THREE.Vector3(0.04, -0.066, 0.158),
      new THREE.Vector3(cfg.mustache === 'handlebar' ? 0.1 : 0.08, cfg.mustache === 'handlebar' ? -0.048 : -0.056, 0.13),
    ]);
    const stache = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.013, 6, false), hairMat);
    head.add(stache);
  }

  return head;
}

/** Smooth Vlogger Character (hidden in First-Person POV, available if user toggles 3rd Person) */
export function createVloggerCharacter(shadowTex: THREE.Texture): VloggerRig {
  const root = new THREE.Group();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  root.add(shadowPlane);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc28355, roughness: 0.54, metalness: 0.02 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x264166, roughness: 0.78, metalness: 0.05 });
  const teeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.84 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x1d2636, roughness: 0.86, metalness: 0.04 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xebeef4, roughness: 0.42, metalness: 0.08 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x181412, roughness: 0.88 });

  const torsoPoints = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.175, 0.02),
    new THREE.Vector2(0.165, 0.16),
    new THREE.Vector2(0.205, 0.42),
    new THREE.Vector2(0.225, 0.56),
    new THREE.Vector2(0.11, 0.64),
    new THREE.Vector2(0.075, 0.66),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPoints, 18), jacketMat);
  torso.scale.set(1.18, 1.0, 0.74);
  torso.position.y = 0.88;
  torso.castShadow = true;
  root.add(torso);

  const tee = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.52, 12), teeMat);
  tee.scale.set(1.0, 1.0, 0.55);
  tee.position.set(0, 1.22, 0.125);
  root.add(tee);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.075, 0.14, 12), skinMat);
  neck.position.y = 1.56;
  root.add(neck);

  const backpack = new THREE.Mesh(
    createRoundedBoxGeometry(0.32, 0.42, 0.16, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.82 })
  );
  backpack.position.set(0, 1.24, -0.2);
  backpack.castShadow = true;
  root.add(backpack);

  const micMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.018, 0.036, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.85 })
  );
  micMesh.position.set(0.07, 1.46, 0.16);
  micMesh.visible = false;
  root.add(micMesh);

  const head = createSculptedHead(skinMat, hairMat, false);
  head.position.set(0, 1.76, 0.01);
  root.add(head);

  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.9, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.074, 0.42, 12), jeansMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.073, 10, 8), jeansMat);
    knee.position.y = -0.42;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.38, 12), jeansMat);
    calf.position.y = -0.61;
    calf.castShadow = true;
    const sneaker = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.12, 6, 10), shoeMat);
    sneaker.rotation.x = Math.PI / 2;
    sneaker.scale.set(1.0, 1.0, 0.82);
    sneaker.position.set(0, -0.83, 0.055);
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.125, 4, 8), soleMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.02, 1.02, 0.32);
    sole.position.set(0, -0.87, 0.055);
    legPivot.add(thigh, knee, calf, sneaker, sole);
    return legPivot;
  };

  const leftLeg = makeLeg(-0.125);
  const rightLeg = makeLeg(0.125);
  root.add(leftLeg, rightLeg);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.29, 1.44, 0);
  const lShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), jacketMat);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.28, 10), jacketMat);
  lUpper.position.y = -0.15;
  const lForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.044, 0.25, 10), skinMat);
  lForearm.position.set(0, -0.4, 0.04);
  lForearm.rotation.x = -0.25;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
  lHand.position.set(0, -0.53, 0.07);
  leftArm.add(lShoulder, lUpper, lForearm, lHand);
  root.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.29, 1.44, 0);
  const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), jacketMat);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.27, 10), jacketMat);
  rUpper.position.set(0, -0.12, 0.07);
  rUpper.rotation.x = -0.45;
  const rForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.044, 0.24, 10), skinMat);
  rForearm.position.set(0, -0.22, 0.24);
  rForearm.rotation.x = -1.2;

  const gimbalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.26, 0.36),
    new THREE.Vector3(0, -0.18, 0.42),
    new THREE.Vector3(0, -0.06, 0.46),
  ]);
  const gimbal = new THREE.Mesh(
    new THREE.TubeGeometry(gimbalCurve, 10, 0.014, 8, false),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.22, metalness: 0.88 })
  );
  const phone = new THREE.Mesh(
    createRoundedBoxGeometry(0.16, 0.085, 0.018, 0.015),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65,
      roughness: 0.14,
      metalness: 0.8,
    })
  );
  phone.position.set(0, -0.02, 0.47);
  const ringLightMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.013, 8, 20),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffe4a0,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  ringLightMesh.position.set(0, -0.02, 0.49);
  ringLightMesh.visible = false;
  rightArm.add(rShoulder, rUpper, rForearm, gimbal, phone, ringLightMesh);
  root.add(rightArm);

  return { root, leftLeg, rightLeg, leftArm, rightArm, ringLightMesh, micMesh };
}

/** Smooth Sculpted Indian Street Vendor Character with Authentic Fabrics, Turbans/Caps, Glasses & Variety */
export function createVendorCharacter(variantIndex: number, shadowTex: THREE.Texture): VendorRig {
  const root = new THREE.Group();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  root.add(shadowPlane);

  const skinTones = [0xc4875a, 0xae6e44, 0x995e39, 0xce9468, 0x8f5634];
  const hairTones = [0x1c1816, 0x26211d, 0x4b4846, 0x171412, 0x2c2520];
  const fabrics = getIndianClothingTextures(4);
  const kurtaTints = [0xffffff, 0xe8f5e9, 0xffe4d6, 0xe0f2fe, 0xfef3c7];

  const skinMat = new THREE.MeshStandardMaterial({ color: skinTones[variantIndex % skinTones.length], roughness: 0.56 });
  const kurtaMat = new THREE.MeshStandardMaterial({
    map: fabrics[variantIndex % fabrics.length],
    color: kurtaTints[variantIndex % kurtaTints.length],
    roughness: 0.84,
  });
  const apronColors = [0xf8fafc, 0xfef3c7, 0xe2e8f0, 0xfff7ed, 0xf1f5f9];
  const apronMat = new THREE.MeshStandardMaterial({
    color: apronColors[variantIndex % apronColors.length],
    roughness: 0.82,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairTones[variantIndex % hairTones.length], roughness: 0.9 });

  const lowerBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.17, 0.84, 14),
    new THREE.MeshStandardMaterial({ color: variantIndex % 2 === 0 ? 0x293548 : 0x3f3a36, roughness: 0.9 })
  );
  lowerBody.position.y = 0.42;
  root.add(lowerBody);

  const kurtaPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.23, 0.02),
    new THREE.Vector2(0.21, 0.25),
    new THREE.Vector2(0.22, 0.48),
    new THREE.Vector2(0.235, 0.62),
    new THREE.Vector2(0.11, 0.7),
    new THREE.Vector2(0.075, 0.72),
  ];
  const kurta = new THREE.Mesh(new THREE.LatheGeometry(kurtaPts, 16), kurtaMat);
  kurta.scale.set(1.12, 1.0, 0.82);
  kurta.position.y = 0.82;
  kurta.castShadow = true;
  root.add(kurta);

  // Halwai Apron or Draped Cotton Gamcha Towel on shoulder for street authenticity!
  const apron = new THREE.Mesh(
    new THREE.CylinderGeometry(0.205, 0.22, 0.58, 12, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
    apronMat
  );
  apron.position.set(0, 1.08, 0.03);
  root.add(apron);

  if (variantIndex % 3 === 1 || variantIndex % 3 === 2) {
    const gamchaMat = new THREE.MeshStandardMaterial({
      color: variantIndex % 2 === 0 ? 0xdc2626 : 0xf59e0b,
      roughness: 0.88,
    });
    const gamcha = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.24), gamchaMat);
    gamcha.position.set(-0.17, 1.32, 0.02);
    gamcha.rotation.z = 0.14;
    root.add(gamcha);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.078, 0.14, 10), skinMat);
  neck.position.y = 1.56;
  root.add(neck);

  const vStyle = variantIndex % 5;
  const head = createSculptedHead(skinMat, hairMat, {
    mustache: vStyle === 2 ? 'handlebar' : 'classic',
    beard: vStyle === 1 || vStyle === 4,
    glasses: vStyle === 1 || vStyle === 3,
    hairStyle: vStyle === 3 ? 'parted' : 'short',
  });
  head.position.set(0, 1.76, 0.01);

  if (vStyle === 0 || vStyle === 4) {
    const turbanColor = vStyle === 0 ? 0xd97706 : 0xb91c1c;
    const turbanMat = new THREE.MeshStandardMaterial({ color: turbanColor, roughness: 0.84 });
    const wrap1 = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.054, 9, 16), turbanMat);
    wrap1.rotation.x = Math.PI / 2 - 0.12;
    wrap1.position.y = 0.1;
    const wrap2 = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.044, 8, 14), turbanMat);
    wrap2.rotation.x = Math.PI / 2 + 0.12;
    wrap2.position.y = 0.155;
    head.add(wrap1, wrap2);
  } else if (vStyle === 2) {
    // Classic White Cotton Street-Food Topi Cap
    const topi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.155, 0.1, 14),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
    );
    topi.position.set(0, 0.14, -0.01);
    head.add(topi);
  }
  root.add(head);

  const stirArm = new THREE.Group();
  stirArm.position.set(0.28, 1.44, 0);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.3, 10), kurtaMat);
  sleeve.position.set(0, -0.14, 0.1);
  sleeve.rotation.x = -0.6;
  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.24, 10), skinMat);
  forearm.position.set(0, -0.24, 0.26);
  forearm.rotation.x = -1.1;
  const ladle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.48, 8),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.22, metalness: 0.9 })
  );
  ladle.position.set(0, -0.28, 0.44);
  ladle.rotation.x = 1.25;
  stirArm.add(sleeve, forearm, ladle);
  root.add(stirArm);

  // Expressive Left Arm (gestures while talking & hands forward serving plate during cutscenes!)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 1.44, 0);
  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.3, 10), kurtaMat);
  lSleeve.position.set(0, -0.14, 0.1);
  lSleeve.rotation.x = -0.55;
  const lForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.24, 10), skinMat);
  lForearm.position.set(0, -0.24, 0.26);
  lForearm.rotation.x = -1.05;
  leftArm.add(lSleeve, lForearm);
  root.add(leftArm);

  return { root, stirArm, leftArm, head };
}

/**
 * PHOTOREALISTIC ARCHITECTURAL HOME BEDROOM STUDIO (Designed for First-Person Immersion!)
 * Full 4 walls, ceiling with recessed warm LEDs, tufted upholstered bed with draped quilted duvet,
 * dual-monitor 4K PC + tempered glass GPU tower + studio monitors + boom mic, AC unit, wardrobe w/ mirror.
 */
export function createRealisticHomeInterior(
  maxAnisotropy: number,
  shadowTex: THREE.Texture
): HomeInteriorBundle {
  const group = new THREE.Group();
  const bumpMaterials: THREE.MeshStandardMaterial[] = [];

  // High-detail procedural PBR texture sets
  const floorSet = createHardwoodTextureSet(maxAnisotropy);
  const wallSet = createPlasterTextureSet(maxAnisotropy, '#d8cfc2');
  const accentWallSet = createPlasterTextureSet(maxAnisotropy, '#3a414d');
  const walnutSet = createWalnutTextureSet(maxAnisotropy, 78, 47, 27);
  const darkWalnutSet = createWalnutTextureSet(maxAnisotropy, 52, 32, 20);
  const quiltedSet = createQuiltedFabricSet(maxAnisotropy, '#2c4157', '#1b2938');
  const linenSet = createLinenTextureSet(maxAnisotropy, '#f2ede3');
  const rugTex = createRugTexture(maxAnisotropy);
  const windowTex = createWindowViewTexture(maxAnisotropy);
  const monitorTex = createMonitorScreenTexture(maxAnisotropy);
  const secMonitorTex = createSecondaryMonitorTexture(maxAnisotropy);
  const keyboardTex = createKeyboardTexture(maxAnisotropy);
  const poster1Tex = createWallPosterTexture(maxAnisotropy, 'OLD DELHI CHAAT', '#c2410c', '#fbbf24');
  const poster2Tex = createWallPosterTexture(maxAnisotropy, 'MUMBAI NIGHTS', '#1e3a8a', '#f97316');

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorSet.map,
    bumpMap: floorSet.bumpMap,
    bumpScale: 0.016,
    roughness: 0.42,
    metalness: 0.08,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallSet.map,
    bumpMap: wallSet.bumpMap,
    bumpScale: 0.01,
    roughness: 0.9,
  });
  const accentWallMat = new THREE.MeshStandardMaterial({
    map: accentWallSet.map,
    bumpMap: accentWallSet.bumpMap,
    bumpScale: 0.012,
    roughness: 0.88,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xeae4da, roughness: 0.94 });
  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnutSet.map,
    bumpMap: walnutSet.bumpMap,
    bumpScale: 0.012,
    roughness: 0.46,
    metalness: 0.06,
  });
  const darkWalnutMat = new THREE.MeshStandardMaterial({
    map: darkWalnutSet.map,
    bumpMap: darkWalnutSet.bumpMap,
    bumpScale: 0.012,
    roughness: 0.52,
    metalness: 0.06,
  });
  const duvetMat = new THREE.MeshStandardMaterial({
    map: quiltedSet.map,
    bumpMap: quiltedSet.bumpMap,
    bumpScale: 0.024,
    roughness: 0.92,
  });
  const linenMat = new THREE.MeshStandardMaterial({
    map: linenSet.map,
    bumpMap: linenSet.bumpMap,
    bumpScale: 0.012,
    roughness: 0.9,
  });
  bumpMaterials.push(floorMat, wallMat, accentWallMat, walnutMat, darkWalnutMat, duvetMat, linenMat);

  const matteBlackMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.42, metalness: 0.55 });
  const brushedAlumMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.88 });
  const brushedBrassMat = new THREE.MeshStandardMaterial({ color: 0xd4a459, roughness: 0.26, metalness: 0.9 });
  const baseboardMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.55 });

  // ===== ROOM SHELL: FLOOR, FULL 4 WALLS, CEILING, BASEBOARDS & CROWN MOLDING =====
  const roomW = 9.6;
  const roomD = 8.4;
  const roomH = 3.65;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  group.add(ceiling);

  // Back wall (dark slate accent wall behind bed & window)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, 0.18), accentWallMat);
  backWall.position.set(0, roomH / 2, -roomD / 2);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Front wall (encloses the room cleanly for 360° First-Person looking!)
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, 0.18), wallMat);
  frontWall.position.set(0, roomH / 2, roomD / 2);
  frontWall.receiveShadow = true;
  group.add(frontWall);

  // Left & Right walls
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, roomH, roomD), wallMat);
  leftWall.position.set(-roomW / 2, roomH / 2, 0);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, roomH, roomD), wallMat);
  rightWall.position.set(roomW / 2, roomH / 2, 0);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Architectural wooden floor skirting baseboards + white ceiling crown moldings
  const addSkirting = (w: number, d: number, x: number, z: number) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.13, d), baseboardMat);
    base.position.set(x, 0.065, z);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), ceilingMat);
    crown.position.set(x, roomH - 0.05, z);
    group.add(base, crown);
  };
  addSkirting(roomW, 0.04, 0, -roomD / 2 + 0.11);
  addSkirting(roomW, 0.04, 0, roomD / 2 - 0.11);
  addSkirting(0.04, roomD, -roomW / 2 + 0.11, 0);
  addSkirting(0.04, roomD, roomW / 2 - 0.11, 0);

  // Recessed Ceiling Warm LED Downlights (4 spots)
  const ledTrimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.3, metalness: 0.8 });
  const ledGlowMat = new THREE.MeshBasicMaterial({ color: 0xfff3d4 });
  for (const lx of [-2.4, 2.4]) {
    for (const lz of [-2.0, 1.8]) {
      const trim = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.11, 16), ledTrimMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.set(lx, roomH - 0.012, lz);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.076, 16), ledGlowMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(lx, roomH - 0.014, lz);
      group.add(trim, lens);
    }
  }

  // Persian / Jaipur Woven Area Rug
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 2.8),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.96 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.1, 0.018, 0.35);
  rug.receiveShadow = true;
  group.add(rug);

  // ===== ARCHITECTURAL RECESSED WINDOW + DOUBLE CURTAINS (Back Wall Center) =====
  const winGroup = new THREE.Group();
  winGroup.position.set(-0.25, 2.05, -roomD / 2 + 0.12);

  // Outer casing & window sill ledge
  const winOuter = new THREE.Mesh(createRoundedBoxGeometry(2.65, 1.65, 0.14, 0.025), darkWalnutMat);
  winGroup.add(winOuter);

  const winSill = new THREE.Mesh(createRoundedBoxGeometry(2.85, 0.07, 0.24, 0.02), walnutMat);
  winSill.position.set(0, -0.84, 0.06);
  winGroup.add(winSill);

  // Sunset city view pane with glossy glass highlight
  const winPane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.42, 1.44),
    new THREE.MeshPhysicalMaterial({
      map: windowTex,
      emissive: 0xffe8c8,
      emissiveMap: windowTex,
      emissiveIntensity: 0.95,
      roughness: 0.1,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    })
  );
  winPane.position.z = 0.075;
  winGroup.add(winPane);

  // Window mullions (crossbars)
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.46, 0.05), darkWalnutMat);
  mullionV.position.z = 0.09;
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.045, 0.05), darkWalnutMat);
  mullionH.position.set(0, 0.24, 0.09);
  winGroup.add(mullionV, mullionH);

  // Brushed Brass Curtain Rod + Finials
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 3.45, 10), brushedBrassMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 1.04, 0.17);
  winGroup.add(rod);
  for (const fx of [-1.76, 1.76]) {
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), brushedBrassMat);
    finial.position.set(fx, 1.04, 0.17);
    winGroup.add(finial);
  }

  // Sheer white inner drapes + heavy pleated terracotta outer curtains
  const sheerMat = new THREE.MeshStandardMaterial({
    color: 0xf8f5ef,
    roughness: 0.92,
    transparent: true,
    opacity: 0.42,
  });
  const drapeMat = new THREE.MeshStandardMaterial({ color: 0x8b3a24, roughness: 0.92 });
  for (const side of [-1, 1]) {
    const sheer = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.55, 8), sheerMat);
    sheer.position.set(side * 1.12, -0.22, 0.12);
    winGroup.add(sheer);

    for (let fold = 0; fold < 4; fold++) {
      const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 2.65, 10), drapeMat);
      pleat.position.set(side * (1.28 + fold * 0.1), -0.25, 0.18 + (fold % 2) * 0.02);
      winGroup.add(pleat);
    }
  }
  group.add(winGroup);

  // ===== 1. ULTRA-REALISTIC PC WORKSTATION & CREATOR DESK (Left-Back) =====
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-2.95, 0, -2.75);

  // Ground contact shadow beneath desk
  const deskShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
  );
  deskShadow.rotation.x = -Math.PI / 2;
  deskShadow.position.set(0, 0.015, 0);
  deskGroup.add(deskShadow);

  // Solid Walnut Tabletop (beveled)
  const deskTop = new THREE.Mesh(createRoundedBoxGeometry(2.45, 0.065, 0.96, 0.022), walnutMat);
  deskTop.position.set(0, 0.76, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);

  // Left 3-Drawer Pedestal Cabinet with Brushed Brass Handles
  const drawerCab = new THREE.Mesh(createRoundedBoxGeometry(0.56, 0.72, 0.84, 0.02), darkWalnutMat);
  drawerCab.position.set(-0.9, 0.36, 0);
  drawerCab.castShadow = true;
  drawerCab.receiveShadow = true;
  deskGroup.add(drawerCab);

  for (let d = 0; d < 3; d++) {
    const dy = 0.15 + d * 0.22;
    const face = new THREE.Mesh(createRoundedBoxGeometry(0.5, 0.19, 0.025, 0.012), walnutMat);
    face.position.set(-0.9, dy, 0.425);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.15, 8), brushedBrassMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(-0.9, dy + 0.02, 0.455);
    deskGroup.add(face, handle);
  }

  // Matte Black Right Steel A-Frame Legs
  for (const lz of [-0.38, 0.38]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.73, 0.048), matteBlackMat);
    leg.position.set(1.1, 0.365, lz);
    leg.castShadow = true;
    deskGroup.add(leg);
  }
  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.82), matteBlackMat);
  crossBar.position.set(1.1, 0.14, 0);
  deskGroup.add(crossBar);

  // Stitched XL Dark Felt Desk Mat
  const deskMat = new THREE.Mesh(
    createRoundedBoxGeometry(1.18, 0.008, 0.44, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.94 })
  );
  deskMat.position.set(-0.08, 0.797, 0.14);
  deskMat.receiveShadow = true;
  deskGroup.add(deskMat);

  // --- MAIN 32" 4K STUDIO MONITOR (Brushed Aluminum Stand + Thin Bezel + Anti-Glare Gloss) ---
  const monBase = new THREE.Mesh(createRoundedBoxGeometry(0.32, 0.016, 0.22, 0.015), brushedAlumMat);
  monBase.position.set(-0.06, 0.8, -0.24);
  const monNeck = new THREE.Mesh(createRoundedBoxGeometry(0.065, 0.32, 0.035, 0.015), brushedAlumMat);
  monNeck.position.set(-0.06, 0.96, -0.27);
  monNeck.rotation.x = 0.08;
  deskGroup.add(monBase, monNeck);

  const monChassis = new THREE.Mesh(createRoundedBoxGeometry(0.92, 0.52, 0.032, 0.018), matteBlackMat);
  monChassis.position.set(-0.06, 1.18, -0.22);
  monChassis.castShadow = true;
  deskGroup.add(monChassis);

  const monScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.87, 0.47),
    new THREE.MeshPhysicalMaterial({
      map: monitorTex,
      emissive: 0xffffff,
      emissiveMap: monitorTex,
      emissiveIntensity: 0.95,
      roughness: 0.14,
      clearcoat: 0.5,
      clearcoatRoughness: 0.12,
    })
  );
  monScreen.position.set(-0.06, 1.18, -0.201);
  deskGroup.add(monScreen);

  // Subtle amber bias light bar behind monitor
  const biasStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.016, 0.014),
    new THREE.MeshBasicMaterial({ color: 0xffb85c })
  );
  biasStrip.position.set(-0.06, 1.24, -0.245);
  deskGroup.add(biasStrip);

  // --- VERTICAL SECONDARY MONITOR (Angled Left) ---
  const secMonGroup = new THREE.Group();
  secMonGroup.position.set(-0.74, 1.14, -0.14);
  secMonGroup.rotation.y = 0.32;
  const secStand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.34, 8), matteBlackMat);
  secStand.position.set(0, -0.2, -0.04);
  const secBody = new THREE.Mesh(createRoundedBoxGeometry(0.36, 0.56, 0.028, 0.014), matteBlackMat);
  const secScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.33, 0.52),
    new THREE.MeshPhysicalMaterial({
      map: secMonitorTex,
      emissive: 0xffffff,
      emissiveMap: secMonitorTex,
      emissiveIntensity: 0.88,
      roughness: 0.16,
      clearcoat: 0.4,
    })
  );
  secScreen.position.z = 0.016;
  secMonGroup.add(secStand, secBody, secScreen);
  deskGroup.add(secMonGroup);

  // --- REALISTIC TEMPERED-GLASS PC TOWER (Right Side of Desk) ---
  const pcGroup = new THREE.Group();
  pcGroup.position.set(0.92, 0.793, -0.06);

  // Solid dark aluminum frame (top, bottom, back, right panel)
  const pcChassis = new THREE.Mesh(createRoundedBoxGeometry(0.24, 0.48, 0.46, 0.018), matteBlackMat);
  pcChassis.position.set(0.02, 0.24, 0);
  pcChassis.castShadow = true;
  pcGroup.add(pcChassis);

  // Dark recessed interior bay facing left (-X)
  const pcInterior = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x0d1016, roughness: 0.75 })
  );
  pcInterior.rotation.y = -Math.PI / 2;
  pcInterior.position.set(-0.102, 0.24, 0);
  pcGroup.add(pcInterior);

  // Internal Components: GPU card + glowing accent edge + CPU AIO ring + 2 RAM sticks + 2 front fans
  const gpuBody = new THREE.Mesh(
    createRoundedBoxGeometry(0.04, 0.055, 0.26, 0.008),
    new THREE.MeshStandardMaterial({ color: 0x262c38, roughness: 0.35, metalness: 0.7 })
  );
  gpuBody.position.set(-0.088, 0.17, -0.02);
  const gpuGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, 0.012, 0.22),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  gpuGlow.position.set(-0.109, 0.18, -0.02);
  pcGroup.add(gpuBody, gpuGlow);

  const cpuRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.007, 8, 18),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  cpuRing.rotation.y = Math.PI / 2;
  cpuRing.position.set(-0.105, 0.31, -0.04);
  pcGroup.add(cpuRing);

  for (let r = 0; r < 2; r++) {
    const ram = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.085, 0.012),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    ram.position.set(-0.105, 0.31, 0.03 + r * 0.022);
    pcGroup.add(ram);
  }

  // Front illuminated intake fan rings
  for (let f = 0; f < 3; f++) {
    const fanRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.006, 6, 16),
      new THREE.MeshBasicMaterial({ color: f === 1 ? 0x38bdf8 : 0xf59e0b })
    );
    fanRing.position.set(0.02, 0.11 + f * 0.125, 0.232);
    pcGroup.add(fanRing);
  }

  // Tempered glass side panel on left face
  const pcGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.43, 0.45),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.36,
      clearcoat: 1.0,
    })
  );
  pcGlass.rotation.y = -Math.PI / 2;
  pcGlass.position.set(-0.114, 0.24, 0);
  pcGroup.add(pcGlass);
  deskGroup.add(pcGroup);

  // --- MECHANICAL RGB KEYBOARD & ERGONOMIC WIRELESS MOUSE ---
  const kbBase = new THREE.Mesh(createRoundedBoxGeometry(0.44, 0.026, 0.155, 0.01), matteBlackMat);
  kbBase.position.set(-0.12, 0.812, 0.15);
  kbBase.rotation.x = 0.07;
  const kbTop = new THREE.Mesh(
    new THREE.PlaneGeometry(0.425, 0.142),
    new THREE.MeshStandardMaterial({
      map: keyboardTex,
      emissive: 0xffffff,
      emissiveMap: keyboardTex,
      emissiveIntensity: 0.42,
      roughness: 0.48,
    })
  );
  kbTop.rotation.x = -Math.PI / 2 + 0.07;
  kbTop.position.set(-0.12, 0.827, 0.15);
  deskGroup.add(kbBase, kbTop);

  // Sculpted Mouse + Scroll Wheel
  const mouseBody = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 10), matteBlackMat);
  mouseBody.scale.set(0.72, 0.48, 1.25);
  mouseBody.position.set(0.26, 0.81, 0.16);
  const mouseWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8), brushedAlumMat);
  mouseWheel.rotation.z = Math.PI / 2;
  mouseWheel.position.set(0.26, 0.832, 0.12);
  deskGroup.add(mouseBody, mouseWheel);

  // --- PAIR OF STUDIO MONITOR SPEAKERS (Yellow Kevlar Woofer Cones!) ---
  const makeSpeaker = (sx: number, rotY: number) => {
    const sp = new THREE.Group();
    sp.position.set(sx, 0.793, -0.2);
    sp.rotation.y = rotY;
    const cab = new THREE.Mesh(createRoundedBoxGeometry(0.17, 0.27, 0.19, 0.018), matteBlackMat);
    cab.position.y = 0.135;
    cab.castShadow = true;
    const woofer = new THREE.Mesh(
      new THREE.CircleGeometry(0.055, 16),
      new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.5, metalness: 0.18 })
    );
    woofer.position.set(0, 0.1, 0.097);
    const dustCap = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), matteBlackMat);
    dustCap.position.set(0, 0.1, 0.098);
    const tweeter = new THREE.Mesh(
      new THREE.CircleGeometry(0.024, 14),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.7 })
    );
    tweeter.position.set(0, 0.21, 0.097);
    sp.add(cab, woofer, dustCap, tweeter);
    return sp;
  };
  deskGroup.add(makeSpeaker(-1.02, 0.28), makeSpeaker(0.54, -0.24));

  // --- BROADCAST CONDENSER MIC ON BOOM ARM ---
  const boomCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, 0.8, 0.34),
    new THREE.Vector3(-0.62, 1.18, 0.32),
    new THREE.Vector3(-0.36, 1.14, 0.22),
  ]);
  const boomArm = new THREE.Mesh(new THREE.TubeGeometry(boomCurve, 12, 0.011, 8, false), matteBlackMat);
  const micBody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.028, 0.09, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.32, metalness: 0.85 })
  );
  micBody.position.set(-0.35, 1.07, 0.22);
  micBody.rotation.z = 0.35;
  deskGroup.add(boomArm, micBody);

  // --- WARM CERAMIC CHAI MUG ON COASTER ---
  const coaster = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.008, 14),
    new THREE.MeshStandardMaterial({ color: 0x9c6b43, roughness: 0.9 })
  );
  coaster.position.set(0.48, 0.797, 0.24);
  const mugCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.036, 0.095, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xe8dfd2, roughness: 0.2, clearcoat: 0.8 })
  );
  mugCup.position.set(0.48, 0.848, 0.24);
  const chaiTop = new THREE.Mesh(
    new THREE.CircleGeometry(0.036, 14),
    new THREE.MeshStandardMaterial({ color: 0x8b4c24, roughness: 0.14 })
  );
  chaiTop.rotation.x = -Math.PI / 2;
  chaiTop.position.set(0.48, 0.892, 0.24);
  const mugHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.025, 0.006, 6, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xe8dfd2, roughness: 0.25 })
  );
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(0.52, 0.85, 0.24);
  deskGroup.add(coaster, mugCup, chaiTop, mugHandle);

  // --- TELESCOPIC STUDIO RING LIGHT (Beside Desk Right-Back) ---
  const ringStand = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 1.75, 10), matteBlackMat);
  ringStand.position.set(1.38, 0.88, -0.18);
  const ringHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.024, 12, 28),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffe6ad,
      emissiveIntensity: 2.1,
      roughness: 0.15,
    })
  );
  ringHalo.position.set(1.38, 1.88, -0.18);
  ringHalo.rotation.y = -0.35;
  deskGroup.add(ringStand, ringHalo);

  // --- ERGONOMIC CREATOR SWIVEL CHAIR ---
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-0.08, 0, 0.78);
  chairGroup.rotation.y = 0.24;

  const chairLeather = new THREE.MeshStandardMaterial({ color: 0x1c212b, roughness: 0.56, metalness: 0.08 });
  const chairAccent = new THREE.MeshStandardMaterial({ color: 0x9a4a1c, roughness: 0.65 });
  const chairPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.42, 10), brushedAlumMat);
  chairPiston.position.y = 0.24;
  chairGroup.add(chairPiston);

  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.34, 8), brushedAlumMat);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = a;
    spoke.position.set(Math.cos(a) * 0.16, 0.06, Math.sin(a) * 0.16);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 10), matteBlackMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(Math.cos(a) * 0.31, 0.028, Math.sin(a) * 0.31);
    chairGroup.add(spoke, wheel);
  }

  const seatCushion = new THREE.Mesh(createRoundedBoxGeometry(0.54, 0.095, 0.52, 0.045), chairLeather);
  seatCushion.position.y = 0.47;
  seatCushion.castShadow = true;
  const backLower = new THREE.Mesh(createRoundedBoxGeometry(0.48, 0.7, 0.085, 0.05), chairLeather);
  backLower.position.set(0, 0.86, 0.24);
  backLower.rotation.x = 0.1;
  backLower.castShadow = true;
  const headrest = new THREE.Mesh(createRoundedBoxGeometry(0.28, 0.14, 0.07, 0.04), chairAccent);
  headrest.position.set(0, 1.24, 0.27);
  chairGroup.add(seatCushion, backLower, headrest);

  // Padded Armrests
  for (const ax of [-0.29, 0.29]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 8), matteBlackMat);
    post.position.set(ax, 0.56, 0.04);
    const pad = new THREE.Mesh(createRoundedBoxGeometry(0.075, 0.032, 0.28, 0.015), chairLeather);
    pad.position.set(ax, 0.67, 0.04);
    chairGroup.add(post, pad);
  }
  deskGroup.add(chairGroup);

  // Acoustic Foam Soundproofing Wall Grid behind PC Monitor
  const foamMat = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.96 });
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const tile = new THREE.Mesh(createRoundedBoxGeometry(0.36, 0.36, 0.045, 0.018), foamMat);
      tile.position.set(-0.75 + col * 0.42, 1.75 + row * 0.42, -1.33);
      deskGroup.add(tile);
    }
  }

  // Subtle floor ring showing Desk Interaction Zone
  const deskMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.58, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  deskMarker.rotation.x = -Math.PI / 2;
  deskMarker.position.set(0, 0.022, 1.48);
  deskGroup.add(deskMarker);
  group.add(deskGroup);

  // ===== 2. ULTRA-REALISTIC PLUSH BED & BEDSIDE NIGHTSTAND (Right-Back Corner) =====
  const bedGroup = new THREE.Group();
  bedGroup.position.set(2.95, 0, -2.25);

  // Ground contact shadow under bed
  const bedShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 3.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.62 })
  );
  bedShadow.rotation.x = -Math.PI / 2;
  bedShadow.position.set(0, 0.015, 0);
  bedGroup.add(bedShadow);

  // Solid Teak Platform Bed Frame + Recessed Tapered Legs
  for (const lx of [-1.02, 1.02]) {
    for (const lz of [-1.32, 1.32]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 0.18, 10), darkWalnutMat);
      leg.position.set(lx, 0.09, lz);
      bedGroup.add(leg);
    }
  }
  const bedBaseFrame = new THREE.Mesh(createRoundedBoxGeometry(2.26, 0.24, 2.92, 0.04), walnutMat);
  bedBaseFrame.position.set(0, 0.28, 0);
  bedBaseFrame.castShadow = true;
  bedBaseFrame.receiveShadow = true;
  bedGroup.add(bedBaseFrame);

  // Channel-Tufted Upholstered Headboard (Walnut surround + 6 soft suede vertical cushions + brass inlay)
  const hbFrame = new THREE.Mesh(createRoundedBoxGeometry(2.34, 1.18, 0.11, 0.04), darkWalnutMat);
  hbFrame.position.set(0, 0.78, -1.48);
  hbFrame.castShadow = true;
  bedGroup.add(hbFrame);

  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x4b423b, roughness: 0.88 });
  for (let t = 0; t < 6; t++) {
    const cushion = new THREE.Mesh(createRoundedBoxGeometry(0.34, 0.94, 0.09, 0.04), tuftMat);
    cushion.position.set(-0.88 + t * 0.352, 0.82, -1.41);
    bedGroup.add(cushion);
  }
  const hbBrassTrim = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.016, 0.02), brushedBrassMat);
  hbBrassTrim.position.set(0, 1.32, -1.42);
  bedGroup.add(hbBrassTrim);

  // Thick Quilted White Cotton Mattress
  const mattress = new THREE.Mesh(createRoundedBoxGeometry(2.08, 0.28, 2.74, 0.085), linenMat);
  mattress.position.set(0, 0.51, 0.02);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  bedGroup.add(mattress);

  // Folded White Top Sheet Lip (peeking above the comforter)
  const foldedSheet = new THREE.Mesh(createRoundedBoxGeometry(2.12, 0.09, 0.36, 0.04), linenMat);
  foldedSheet.position.set(0, 0.66, -0.44);
  bedGroup.add(foldedSheet);

  // Sculpted Draped Quilted Duvet Comforter (Main top puff + left/right/foot side drapes!)
  const duvetTop = new THREE.Mesh(createRoundedBoxGeometry(2.16, 0.16, 1.92, 0.075), duvetMat);
  duvetTop.position.set(0, 0.64, 0.5);
  duvetTop.castShadow = true;
  duvetTop.receiveShadow = true;
  bedGroup.add(duvetTop);

  // Natural overhanging side drapes so the blanket hugs the mattress realistically
  for (const sx of [-1.07, 1.07]) {
    const sideDrape = new THREE.Mesh(createRoundedBoxGeometry(0.11, 0.34, 1.88, 0.045), duvetMat);
    sideDrape.position.set(sx, 0.5, 0.5);
    bedGroup.add(sideDrape);
  }
  const footDrape = new THREE.Mesh(createRoundedBoxGeometry(2.16, 0.32, 0.12, 0.05), duvetMat);
  footDrape.position.set(0, 0.51, 1.44);
  bedGroup.add(footDrape);

  // Warm Terracotta Knit Throw Blanket Folded Across Foot of Bed
  const throwMat = new THREE.MeshStandardMaterial({ color: 0xa14925, roughness: 0.94 });
  const throwBlanket = new THREE.Mesh(createRoundedBoxGeometry(2.22, 0.07, 0.62, 0.03), throwMat);
  throwBlanket.position.set(0, 0.715, 0.96);
  bedGroup.add(throwBlanket);

  // 2 Plump Sleeping Pillows + 2 Decorative Accent Cushions
  for (const px of [-0.52, 0.52]) {
    const mainPillow = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), linenMat);
    mainPillow.scale.set(1.06, 0.36, 0.62);
    mainPillow.position.set(px, 0.78, -1.16);
    mainPillow.rotation.x = 0.38;
    mainPillow.castShadow = true;
    bedGroup.add(mainPillow);
  }
  const accentColors = [0xb45309, 0x3f6254];
  accentColors.forEach((col, i) => {
    const cushion = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 14, 12),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 })
    );
    cushion.scale.set(1.0, 0.85, 0.42);
    cushion.position.set(i === 0 ? -0.36 : 0.36, 0.8, -0.86);
    cushion.rotation.set(0.28, i === 0 ? 0.18 : -0.18, 0);
    bedGroup.add(cushion);
  });

  // --- BEDSIDE NIGHTSTAND WITH GLOWING CERAMIC TABLE LAMP & DIGITAL CLOCK ---
  const nightGroup = new THREE.Group();
  nightGroup.position.set(-1.55, 0, -1.18);

  const nightCab = new THREE.Mesh(createRoundedBoxGeometry(0.62, 0.56, 0.52, 0.025), walnutMat);
  nightCab.position.y = 0.32;
  nightCab.castShadow = true;
  nightCab.receiveShadow = true;
  nightGroup.add(nightCab);

  for (let d = 0; d < 2; d++) {
    const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8), brushedBrassMat);
    pull.rotation.z = Math.PI / 2;
    pull.position.set(0, 0.2 + d * 0.24, 0.27);
    nightGroup.add(pull);
  }

  // Ceramic Vase Table Lamp (LatheGeometry base + glowing warm linen drum shade!)
  const lampCurve = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.09, 0.01),
    new THREE.Vector2(0.11, 0.12),
    new THREE.Vector2(0.065, 0.23),
    new THREE.Vector2(0.04, 0.27),
  ];
  const lampBase = new THREE.Mesh(
    new THREE.LatheGeometry(lampCurve, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xd6cfc4, roughness: 0.25, clearcoat: 0.7 })
  );
  lampBase.position.set(-0.08, 0.6, -0.04);
  const lampNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), brushedBrassMat);
  lampNeck.position.set(-0.08, 0.92, -0.04);
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.22, 18, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xfbf3e4,
      emissive: 0xffb85c,
      emissiveIntensity: 1.25,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  lampShade.position.set(-0.08, 1.0, -0.04);
  nightGroup.add(lampBase, lampNeck, lampShade);

  // Digital Alarm Clock
  const clockBody = new THREE.Mesh(createRoundedBoxGeometry(0.15, 0.075, 0.06, 0.012), matteBlackMat);
  clockBody.position.set(0.16, 0.635, 0.08);
  clockBody.rotation.y = -0.25;
  const clockFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.12, 0.045),
    new THREE.MeshBasicMaterial({ color: 0x34d399 })
  );
  clockFace.position.set(0.152, 0.638, 0.112);
  clockFace.rotation.y = -0.25;
  nightGroup.add(clockBody, clockFace);
  bedGroup.add(nightGroup);

  const bedMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.58, 24),
    new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  bedMarker.rotation.x = -Math.PI / 2;
  bedMarker.position.set(-1.68, 0.022, 0.52);
  bedGroup.add(bedMarker);
  group.add(bedGroup);

  // ===== 3. WARDROBE WITH FULL-LENGTH MIRROR, FLOATING SHELF, WALL ART & SPLIT AC =====
  // Tall Shaker-Panel Wardrobe on Left Wall
  const wardGroup = new THREE.Group();
  wardGroup.position.set(-4.35, 0, 1.7);

  const wardBody = new THREE.Mesh(createRoundedBoxGeometry(0.76, 2.55, 1.95, 0.03), darkWalnutMat);
  wardBody.position.y = 1.28;
  wardBody.castShadow = true;
  wardBody.receiveShadow = true;
  wardGroup.add(wardBody);

  // Right door: Full-length reflective mirror panel
  const mirrorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.74, 2.2),
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.06,
      metalness: 0.92,
      clearcoat: 1.0,
    })
  );
  mirrorGlass.rotation.y = Math.PI / 2;
  mirrorGlass.position.set(0.388, 1.28, -0.46);
  wardGroup.add(mirrorGlass);

  // Left door: Recessed wood panel + Brushed brass long door pulls
  const doorInset = new THREE.Mesh(createRoundedBoxGeometry(0.02, 2.2, 0.74, 0.015), walnutMat);
  doorInset.position.set(0.385, 1.28, 0.46);
  wardGroup.add(doorInset);

  for (const hz of [-0.08, 0.08]) {
    const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.48, 8), brushedBrassMat);
    pull.position.set(0.415, 1.22, hz);
    wardGroup.add(pull);
  }
  group.add(wardGroup);

  // Wall-Mounted Split AC Unit on Left Wall above Wardrobe
  const acGroup = new THREE.Group();
  acGroup.position.set(-4.66, 3.02, -0.4);
  const acBody = new THREE.Mesh(
    createRoundedBoxGeometry(0.28, 0.34, 1.22, 0.04),
    new THREE.MeshPhysicalMaterial({ color: 0xf4f5f7, roughness: 0.25, clearcoat: 0.5 })
  );
  const acVent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 1.04), matteBlackMat);
  acVent.position.set(0.13, -0.1, 0);
  const acLed = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.08), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
  acLed.position.set(0.145, 0.02, 0.38);
  acGroup.add(acBody, acVent, acLed);
  group.add(acGroup);

  // Framed Wall Art Posters on Front & Right Walls
  const addFramedArt = (tex: THREE.CanvasTexture, x: number, y: number, z: number, rotY: number) => {
    const art = new THREE.Group();
    art.position.set(x, y, z);
    art.rotation.y = rotY;
    const frame = new THREE.Mesh(createRoundedBoxGeometry(0.72, 0.96, 0.04, 0.012), matteBlackMat);
    const canvasMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.88),
      new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.2, clearcoat: 0.6 })
    );
    canvasMesh.position.z = 0.022;
    art.add(frame, canvasMesh);
    group.add(art);
  };
  addFramedArt(poster1Tex, -1.2, 2.05, roomD / 2 - 0.12, Math.PI);
  addFramedArt(poster2Tex, 0.2, 2.05, roomD / 2 - 0.12, Math.PI);

  // Floating Walnut Shelf with Hardcover Books & Camera Lens (Front Wall)
  const shelf = new THREE.Mesh(createRoundedBoxGeometry(1.65, 0.055, 0.28, 0.015), walnutMat);
  shelf.position.set(2.1, 1.85, roomD / 2 - 0.22);
  shelf.castShadow = true;
  group.add(shelf);

  const bookColors = [0x991b1b, 0x1e3a8a, 0x065f46, 0xb45309, 0x374151];
  bookColors.forEach((col, i) => {
    const book = new THREE.Mesh(
      createRoundedBoxGeometry(0.048, 0.24 + (i % 2) * 0.04, 0.18, 0.008),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 })
    );
    book.position.set(1.52 + i * 0.056, 1.99 + (i % 2) * 0.02, roomD / 2 - 0.22);
    group.add(book);
  });

  // Realistic Ceramic Floor Plant beside Window
  const potCurve = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.16, 0.02),
    new THREE.Vector2(0.24, 0.24),
    new THREE.Vector2(0.2, 0.42),
  ];
  const planter = new THREE.Mesh(
    new THREE.LatheGeometry(potCurve, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xb06b49, roughness: 0.55, clearcoat: 0.2 })
  );
  planter.position.set(1.15, 0, -3.55);
  planter.castShadow = true;
  group.add(planter);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2a664a, roughness: 0.52 });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.36, 6), leafMat);
    stem.position.set(1.15 + Math.cos(a) * 0.08, 0.5, -3.55 + Math.sin(a) * 0.08);
    stem.rotation.set(0.32 * Math.sin(a), 0, -0.32 * Math.cos(a));
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), leafMat);
    leaf.scale.set(0.62, 1.35, 0.16);
    leaf.position.set(1.15 + Math.cos(a) * 0.19, 0.74 + (i % 2) * 0.14, -3.55 + Math.sin(a) * 0.19);
    leaf.rotation.set(0.55 * Math.sin(a), -a, 0.55 * Math.cos(a));
    group.add(stem, leaf);
  }

  // ===== 4. DETAILED 6-PANEL ENTRANCE DOOR TO STREET FOOD MARKET (Right Wall) =====
  const doorGroup = new THREE.Group();
  doorGroup.position.set(roomW / 2 - 0.11, 0, 2.05);

  const doorFrame = new THREE.Mesh(createRoundedBoxGeometry(0.14, 2.48, 1.24, 0.025), darkWalnutMat);
  doorFrame.position.y = 1.24;
  doorGroup.add(doorFrame);

  const doorSlab = new THREE.Mesh(createRoundedBoxGeometry(0.1, 2.34, 1.06, 0.02), walnutMat);
  doorSlab.position.set(-0.04, 1.18, 0);
  doorGroup.add(doorSlab);

  // Recessed shaker door panels (upper + lower pairs)
  for (const py of [0.68, 1.66]) {
    for (const pz of [-0.24, 0.24]) {
      const panel = new THREE.Mesh(createRoundedBoxGeometry(0.025, 0.74, 0.36, 0.012), darkWalnutMat);
      panel.position.set(-0.095, py, pz);
      doorGroup.add(panel);
    }
  }

  // Brass lever handle + lock rosette + peephole
  const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 12), brushedBrassMat);
  rosette.rotation.z = Math.PI / 2;
  rosette.position.set(-0.1, 1.06, 0.38);
  const lever = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.12, 4, 8), brushedBrassMat);
  lever.rotation.x = Math.PI / 2;
  lever.position.set(-0.135, 1.06, 0.32);
  doorGroup.add(rosette, lever);

  // Light Switch Plate on wall beside door
  const switchPlate = new THREE.Mesh(
    createRoundedBoxGeometry(0.02, 0.15, 0.1, 0.008),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3 })
  );
  switchPlate.position.set(-0.01, 1.28, -0.82);
  doorGroup.add(switchPlate);

  // Coir Doormat inside door
  const doormat = new THREE.Mesh(
    createRoundedBoxGeometry(0.68, 0.022, 1.08, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x8a5f37, roughness: 0.98 })
  );
  doormat.position.set(-0.56, 0.015, 0);
  doorGroup.add(doormat);

  // Sleek illuminated sign above door
  const exitSignTex = createSignboardTexture(
    maxAnisotropy,
    'STEP OUTSIDE',
    'STREET FOOD MARKET',
    '#14532d',
    '#4ade80'
  );
  const exitSign = new THREE.Mesh(
    createRoundedBoxGeometry(0.06, 0.36, 1.24, 0.02),
    new THREE.MeshStandardMaterial({
      map: exitSignTex,
      emissive: 0xffffff,
      emissiveMap: exitSignTex,
      emissiveIntensity: 0.65,
    })
  );
  exitSign.position.set(-0.05, 2.74, 0);
  doorGroup.add(exitSign);

  const doorMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.58, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  doorMarker.rotation.x = -Math.PI / 2;
  doorMarker.position.set(-1.18, 0.022, 0);
  doorGroup.add(doorMarker);
  group.add(doorGroup);

  // ===== 5. ARCHITECTURAL CEILING FAN WITH WARM DOME LIGHT =====
  const fanRoot = new THREE.Group();
  fanRoot.position.set(0, roomH, 0.1);
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.08, 14), brushedBrassMat);
  canopy.position.y = -0.04;
  const fanRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 10), brushedBrassMat);
  fanRod.position.y = -0.24;
  fanRoot.add(canopy, fanRod);

  const fanBlades = new THREE.Group();
  fanBlades.position.y = -0.45;
  const motorHub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.09, 18), darkWalnutMat);
  const domeLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
    new THREE.MeshBasicMaterial({ color: 0xfff3d1 })
  );
  domeLight.position.y = -0.03;
  fanBlades.add(motorHub, domeLight);

  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(createRoundedBoxGeometry(0.92, 0.016, 0.15, 0.025), walnutMat);
    const angle = (i * Math.PI * 2) / 3;
    blade.position.set(Math.cos(angle) * 0.56, 0, Math.sin(angle) * 0.56);
    blade.rotation.y = -angle;
    blade.rotation.x = 0.08;
    fanBlades.add(blade);
  }
  fanRoot.add(fanBlades);
  group.add(fanRoot);

  // Furniture collision footprints so First-Person player walks smoothly around props without clipping
  const obstacles: HomeObstacle[] = [
    { minX: -4.4, maxX: -1.55, minZ: -3.45, maxZ: -1.85 }, // PC Desk
    { minX: 1.05, maxX: 4.35, minZ: -3.95, maxZ: -0.6 },   // Bed + Nightstand
    { minX: -4.8, maxX: -3.75, minZ: 0.55, maxZ: 2.85 },   // Wardrobe
  ];

  return {
    group,
    deskPos: new THREE.Vector3(-2.95, 0, -1.25),
    bedPos: new THREE.Vector3(1.25, 0, -1.7),
    doorPos: new THREE.Vector3(3.45, 0, 2.05),
    fanBlades,
    ringLightPos: new THREE.Vector3(-1.55, 1.9, -2.55),
    lampLightPos: new THREE.Vector3(1.35, 1.08, -3.42),
    windowLightPos: new THREE.Vector3(-0.25, 2.05, -3.85),
    obstacles,
    bumpMaterials,
  };
}

/**
 * Authentic Human-Scale Indian Street Food Thela (Handcart) & Dhaba Stall
 * - True world-accurate scale (counter Y = 0.94m waist-high to 1.68m vendor, awning Y = 2.34m!)
 * - 4 spoked iron/rubber handcart wheels, wooden push handles, red LPG cylinder & water drum below,
 *   stainless counter, transparent glass display box, brass kadhai/kettle/matka, warm fairy bulbs & signboard!
 */
export function createFoodStall(
  offer: FoodOffer,
  maxAnisotropy: number,
  shadowTex: THREE.Texture,
  index: number,
  isUnlocked: boolean
): StallInstance {
  const group = new THREE.Group();
  const isLeft = offer.worldX < 0;
  const facingAngle = isLeft ? Math.PI / 2 : -Math.PI / 2;

  group.position.set(offer.worldX, 0, offer.worldZ);
  group.rotation.y = facingAngle;

  const isDhaba = offer.sceneTheme === 'dhaba';
  // True real-world Indian thela dimensions (NOT giant 5m boxes!)
  const counterW = isDhaba ? 2.85 : 2.28;
  const counterD = isDhaba ? 1.16 : 1.02;
  const counterY = 0.94; // Realistic waist-high working counter

  const cartWoodSet = createCartWoodTextureSet(maxAnisotropy);
  const pastrySet = createFriedPastryTextureSet(maxAnisotropy);
  // Iconic photorealistic weathered blue-and-yellow striped canvas tarpaulin awning (subtle tints for variety!)
  const awningTints: (string | undefined)[] = [undefined, '#f5dec9', '#d8eedc', '#f5d2c8'];
  const awningSet = createPhotoAwningTextureSet(maxAnisotropy, awningTints[index % awningTints.length]);

  const woodMat = new THREE.MeshStandardMaterial({
    map: cartWoodSet.map,
    bumpMap: cartWoodSet.bumpMap,
    bumpScale: 0.022,
    color: isDhaba ? 0xdec7b0 : 0xffffff,
    roughness: 0.82,
    metalness: 0.04,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.45, metalness: 0.72 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.22, metalness: 0.88 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc27b2b, roughness: 0.26, metalness: 0.84 });
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.84 });
  const pastryMat = new THREE.MeshStandardMaterial({
    map: pastrySet.map,
    bumpMap: pastrySet.bumpMap,
    bumpScale: 0.018,
    roughness: 0.58,
    metalness: 0.05,
  });
  const bunCrustMat = new THREE.MeshStandardMaterial({
    map: pastrySet.map,
    bumpMap: pastrySet.bumpMap,
    bumpScale: 0.012,
    color: 0xf4cfa0,
    roughness: 0.65,
  });
  const puriMat3D = new THREE.MeshStandardMaterial({
    map: pastrySet.map,
    color: 0xfcd34d,
    roughness: 0.5,
  });
  const butterMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.34 });
  const herbMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 });
  const herbBrightMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.82 });
  const trimPaintMat = new THREE.MeshStandardMaterial({
    color: [0xd97706, 0xdc2626, 0x059669, 0xca8a04][index % 4],
    roughness: 0.52,
  });
  const glassPaneMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.16,
    roughness: 0.06,
    metalness: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shelfGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.32,
    roughness: 0.08,
    metalness: 0.2,
    depthWrite: false,
  });

  // Soft Ground Contact Shadow beneath Thela
  const cartShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(counterW + 0.9, counterD + 1.35),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.56 })
  );
  cartShadow.rotation.x = -Math.PI / 2;
  cartShadow.position.set(0, 0.015, 0.05);
  group.add(cartShadow);

  // 1. FOUR AUTHENTIC LARGE SPOKED INDIAN HANDCART WHEELS (bicycle-spoke style!) + AXLES
  const wheelR = 0.27;
  const wheelTireGeo = new THREE.TorusGeometry(wheelR, 0.032, 7, 18);
  const wheelRimGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.065, 10);
  const spokeGeo = new THREE.CylinderGeometry(0.0065, 0.0065, wheelR * 1.92, 5);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.9 });

  for (const wx of [-counterW / 2 + 0.36, counterW / 2 - 0.36]) {
    // Connecting Iron Axle Bar
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, counterD + 0.14, 7), ironMat);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(wx, wheelR + 0.015, 0);
    group.add(axle);

    for (const wz of [-counterD / 2 - 0.02, counterD / 2 + 0.02]) {
      const wg = new THREE.Group();
      wg.position.set(wx, wheelR + 0.015, wz);
      const tire = new THREE.Mesh(wheelTireGeo, tireMat);
      const hub = new THREE.Mesh(wheelRimGeo, ironMat);
      hub.rotation.x = Math.PI / 2;
      wg.add(tire, hub);
      for (let sp = 0; sp < 6; sp++) {
        const spoke = new THREE.Mesh(spokeGeo, ironMat);
        spoke.rotation.z = (sp * Math.PI) / 6;
        wg.add(spoke);
      }
      group.add(wg);
    }
  }

  // 2. LOWER WOODEN STORAGE PLATFORM & UNDER-CART REALISM (Red LPG Gas Cylinder, Blue Crate, Steel Drum!)
  const lowerDeck = new THREE.Mesh(createRoundedBoxGeometry(counterW - 0.14, 0.05, counterD - 0.1, 0.015), woodMat);
  lowerDeck.position.set(0, 0.34, 0);
  lowerDeck.receiveShadow = true;
  group.add(lowerDeck);

  // Corner wooden structural legs from lower shelf up to counter
  for (const lx of [-counterW / 2 + 0.08, counterW / 2 - 0.08]) {
    for (const lz of [-counterD / 2 + 0.08, counterD / 2 - 0.08]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.07), woodMat);
      leg.position.set(lx, 0.63, lz);
      group.add(leg);
    }
  }

  // Slim Upper Wooden Cart Apron Panels (leaving generous open view below so LPG cylinder, blue crate & wheels clearly show!)
  const frontSkirt = new THREE.Mesh(createRoundedBoxGeometry(counterW - 0.06, 0.16, 0.045, 0.012), woodMat);
  frontSkirt.position.set(0, 0.84, counterD / 2 - 0.03);
  frontSkirt.castShadow = true;
  const trimBand = new THREE.Mesh(new THREE.BoxGeometry(counterW - 0.02, 0.045, 0.054), trimPaintMat);
  trimBand.position.set(0, 0.895, counterD / 2 - 0.02);
  const sideSkirtL = new THREE.Mesh(createRoundedBoxGeometry(0.045, 0.16, counterD - 0.08, 0.012), woodMat);
  sideSkirtL.position.set(-counterW / 2 + 0.03, 0.84, 0);
  const sideSkirtR = sideSkirtL.clone();
  sideSkirtR.position.x = counterW / 2 - 0.03;
  group.add(frontSkirt, trimBand, sideSkirtL, sideSkirtR);

  // Authentic Wooden Push Handles protruding cleanly from the right side of the Thela!
  for (const hz of [-counterD / 2 + 0.16, counterD / 2 - 0.16]) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.56, 7), woodMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(counterW / 2 + 0.24, 0.86, hz);
    group.add(handle);
  }

  // Red Indian LPG Gas Cylinder + Brass Regulator sitting openly on lower cart shelf!
  const lpgX = -counterW / 2 + 0.46;
  const lpgBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.42, 12),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.25 })
  );
  lpgBody.position.set(lpgX, 0.57, 0.02);
  const lpgCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.085, 10), ironMat);
  lpgCollar.position.set(lpgX, 0.80, 0.02);
  group.add(lpgBody, lpgCollar);

  // Authentic Blue Plastic Indian Market Crate + Stainless Steel Milk/Water Canister on lower shelf
  const crate = new THREE.Mesh(
    createRoundedBoxGeometry(0.44, 0.24, 0.34, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 })
  );
  crate.position.set(0.06, 0.485, 0.04);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.125, 0.32, 12), steelMat);
  bucket.position.set(counterW / 2 - 0.42, 0.52, -0.02);
  group.add(crate, bucket);

  // 3. STAINLESS STEEL WORKING COUNTERTOP (Y = 0.94m)
  const steelTop = new THREE.Mesh(
    createRoundedBoxGeometry(counterW + 0.06, 0.055, counterD + 0.08, 0.02),
    steelMat
  );
  steelTop.position.set(0, counterY, 0);
  steelTop.castShadow = true;
  steelTop.receiveShadow = true;
  group.add(steelTop);

  // =========================================================================
  // REAL TRANSPARENT 3D STAINLESS-STEEL & GLASS FOOD DISPLAY CABINET
  // (Real 3D Samosas, Toasted Bun Maska, Golgappa Puris, Pakoras & Coriander!)
  // =========================================================================
  const caseW = 0.82;
  const caseH = 0.40;
  const caseD = 0.36;
  const caseX = counterW / 2 - 0.48;
  const caseZ = counterD / 2 - 0.22;
  const caseBaseY = counterY + 0.028;
  const caseCenterY = caseBaseY + caseH / 2;
  const midShelfY = caseBaseY + 0.195;

  // Stainless steel bottom tray floor & top frame trim
  const caseFloor = new THREE.Mesh(new THREE.BoxGeometry(caseW - 0.02, 0.012, caseD - 0.02), steelMat);
  caseFloor.position.set(caseX, caseBaseY + 0.006, caseZ);
  const caseTopTrim = new THREE.Mesh(new THREE.BoxGeometry(caseW + 0.02, 0.022, caseD + 0.02), steelMat);
  caseTopTrim.position.set(caseX, caseBaseY + caseH, caseZ);
  // Warm glowing interior display LED strip under the top ceiling of the cabinet
  const caseLedBar = new THREE.Mesh(
    new THREE.BoxGeometry(caseW - 0.08, 0.012, 0.024),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
  );
  caseLedBar.position.set(caseX, caseBaseY + caseH - 0.016, caseZ + caseD * 0.25);
  // Clear middle glass shelf
  const midShelf = new THREE.Mesh(new THREE.BoxGeometry(caseW - 0.04, 0.008, caseD - 0.04), shelfGlassMat);
  midShelf.position.set(caseX, midShelfY, caseZ);
  group.add(caseFloor, caseTopTrim, caseLedBar, midShelf);

  // Slim stainless-steel corner struts & bottom/top horizontal frame rails
  for (const cx of [-caseW / 2, caseW / 2]) {
    for (const cz of [-caseD / 2, caseD / 2]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.018, caseH, 0.018), steelMat);
      strut.position.set(caseX + cx, caseCenterY, caseZ + cz);
      group.add(strut);
    }
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, caseD), steelMat);
    sideRail.position.set(caseX + cx, midShelfY, caseZ);
    group.add(sideRail);
  }
  const frontBottomRail = new THREE.Mesh(new THREE.BoxGeometry(caseW, 0.016, 0.016), steelMat);
  frontBottomRail.position.set(caseX, caseBaseY + 0.008, caseZ + caseD / 2);
  group.add(frontBottomRail);

  // --- REAL 3D FOOD ITEMS INSIDE CABINET ---
  // (A) Bottom Shelf Left: 3D Crispy Samosa Pyramid on Stainless Tray (8 triangular 3D samosas!)
  const samosaTray = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.012, 0.24), steelMat);
  samosaTray.position.set(caseX - 0.24, caseBaseY + 0.016, caseZ);
  group.add(samosaTray);

  const samosaGeo = new THREE.ConeGeometry(0.046, 0.082, 3);
  const samosaSpots: [number, number, number, number, number][] = [
    [-0.075, 0.036, 0.05, 0.32, 0.2],
    [0.0, 0.036, 0.055, 0.28, -0.3],
    [0.075, 0.036, 0.05, 0.34, 0.5],
    [-0.045, 0.036, -0.045, -0.25, 0.7],
    [0.045, 0.036, -0.045, -0.3, -0.4],
    [-0.038, 0.092, 0.01, 0.2, 0.9],
    [0.04, 0.092, 0.015, 0.22, -0.8],
    [0.0, 0.138, 0.005, 0.15, 0.15],
  ];
  for (const [sx, sy, sz, rx, ry] of samosaSpots) {
    const samosa = new THREE.Mesh(samosaGeo, pastryMat);
    samosa.position.set(caseX - 0.24 + sx, caseBaseY + 0.022 + sy, caseZ + sz);
    samosa.rotation.set(rx, ry, 0.14);
    samosa.scale.set(1.0, 0.92, 0.76);
    group.add(samosa);
  }

  // (B) Bottom Shelf Center: 2 Fresh 3D Green Coriander (Dhaniya) Bunches tied with twine
  for (const bx of [-0.02, 0.07]) {
    const bunch = new THREE.Group();
    bunch.position.set(caseX + bx, caseBaseY + 0.035, caseZ + 0.02);
    bunch.rotation.y = bx * 4;
    for (let lf = 0; lf < 5; lf++) {
      const tuft = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.032 + (lf % 2) * 0.008, 0),
        lf % 2 === 0 ? herbMat : herbBrightMat
      );
      tuft.position.set((lf - 2) * 0.012, (lf % 3) * 0.014, 0.035 + (lf % 2) * 0.02);
      tuft.scale.set(1.1, 0.75, 1.25);
      bunch.add(tuft);
    }
    const stems = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.095, 6), herbMat);
    stems.rotation.x = Math.PI / 2;
    stems.position.set(0, 0.005, -0.035);
    const twine = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 5, 8), woodMat);
    twine.position.set(0, 0.005, -0.01);
    bunch.add(stems, twine);
    group.add(bunch);
  }

  // (C) Bottom Shelf Right: 3D Golden Fried Vadas / Pakoras on Steel Tray
  const vadaTray = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.24), steelMat);
  vadaTray.position.set(caseX + 0.25, caseBaseY + 0.016, caseZ);
  group.add(vadaTray);
  const vadaGeo = new THREE.DodecahedronGeometry(0.034, 1);
  const vadaOffsets: [number, number, number][] = [
    [-0.055, 0.028, 0.045],
    [0.01, 0.028, 0.05],
    [0.068, 0.028, 0.04],
    [-0.03, 0.028, -0.04],
    [0.04, 0.028, -0.04],
    [-0.01, 0.072, 0.01],
    [0.038, 0.072, 0.005],
  ];
  for (const [vx, vy, vz] of vadaOffsets) {
    const vada = new THREE.Mesh(vadaGeo, pastryMat);
    vada.position.set(caseX + 0.25 + vx, caseBaseY + 0.022 + vy, caseZ + vz);
    vada.scale.set(1.12, 0.78, 1.05);
    group.add(vada);
  }

  // (D) Upper Glass Shelf Left: 4 Stacked 3D Toasted Bun Maska Pairs with Creamy Butter Slabs!
  const bunGeo = new THREE.SphereGeometry(0.058, 10, 7);
  const butterGeo = new THREE.BoxGeometry(0.078, 0.016, 0.072);
  const bunPositions: [number, number, number][] = [
    [-0.26, 0.028, 0.02],
    [-0.12, 0.028, 0.025],
    [-0.25, 0.088, 0.015],
    [-0.12, 0.088, 0.02],
  ];
  for (const [bx, by, bz] of bunPositions) {
    const bunGroup = new THREE.Group();
    bunGroup.position.set(caseX + bx, midShelfY + 0.008 + by, caseZ + bz);
    const bottomHalf = new THREE.Mesh(bunGeo, bunCrustMat);
    bottomHalf.scale.set(1.08, 0.36, 0.96);
    bottomHalf.position.y = -0.01;
    const butterLayer = new THREE.Mesh(butterGeo, butterMat);
    butterLayer.position.y = 0.006;
    const topHalf = new THREE.Mesh(bunGeo, bunCrustMat);
    topHalf.scale.set(1.06, 0.42, 0.94);
    topHalf.position.y = 0.022;
    bunGroup.add(bottomHalf, butterLayer, topHalf);
    group.add(bunGroup);
  }

  // (E) Upper Glass Shelf Right: 9 Crisp Golden Puffed Golgappa / Pani Puri Mound!
  const puriPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.012, 12), steelMat);
  puriPlate.position.set(caseX + 0.19, midShelfY + 0.01, caseZ);
  group.add(puriPlate);
  const puriGeo = new THREE.SphereGeometry(0.034, 9, 7);
  const puriSpots: [number, number, number][] = [
    [-0.06, 0.032, 0.035],
    [0.0, 0.032, 0.05],
    [0.06, 0.032, 0.035],
    [-0.045, 0.032, -0.038],
    [0.045, 0.032, -0.038],
    [0.0, 0.032, -0.005],
    [-0.032, 0.078, 0.015],
    [0.034, 0.078, 0.012],
    [0.0, 0.112, 0.005],
  ];
  for (const [px, py, pz] of puriSpots) {
    const puri = new THREE.Mesh(puriGeo, puriMat3D);
    puri.position.set(caseX + 0.19 + px, midShelfY + 0.014 + py, caseZ + pz);
    puri.scale.set(1.05, 0.88, 1.0);
    group.add(puri);
  }

  // Transparent Outer Glass Panes (Front, Left, Right — open back so vendor grabs snacks!)
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(caseW - 0.01, caseH - 0.01), glassPaneMat);
  frontGlass.position.set(caseX, caseCenterY, caseZ + caseD / 2);
  const leftGlass = new THREE.Mesh(new THREE.PlaneGeometry(caseD - 0.01, caseH - 0.01), glassPaneMat);
  leftGlass.rotation.y = Math.PI / 2;
  leftGlass.position.set(caseX - caseW / 2, caseCenterY, caseZ);
  const rightGlass = new THREE.Mesh(new THREE.PlaneGeometry(caseD - 0.01, caseH - 0.01), glassPaneMat);
  rightGlass.rotation.y = Math.PI / 2;
  rightGlass.position.set(caseX + caseW / 2, caseCenterY, caseZ);
  group.add(frontGlass, leftGlass, rightGlass);

  // Stacked terracotta clay kulhads neatly on left edge of counter
  for (let k = 0; k < 4; k++) {
    const kCup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.03, 0.085, 9), clayMat);
    kCup.position.set(-counterW / 2 + 0.16, counterY + 0.07 + k * 0.064, -0.24);
    group.add(kCup);
  }
  for (let k = 0; k < 2; k++) {
    const kCup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.03, 0.085, 9), clayMat);
    kCup2.position.set(-counterW / 2 + 0.26, counterY + 0.07 + k * 0.064, -0.28);
    group.add(kCup2);
  }

  // Determine stall dish prep type early so stove, kadhai, matka & tawa never overlap!
  const lowerDish = `${offer.id} ${offer.dishName}`.toLowerCase();
  const prepKind: 'chai' | 'golgappa' | 'sizzle' = lowerDish.includes('chai')
    ? 'chai'
    : lowerDish.includes('golgappa') || lowerDish.includes('puri')
      ? 'golgappa'
      : 'sizzle';

  if (prepKind === 'sizzle') {
    // Brass Kadhai Wok (on iron burner ring) cleanly on left side for chaat/sizzle stalls
    const kadhaiPts = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.14, 0.02),
      new THREE.Vector2(0.24, 0.1),
      new THREE.Vector2(0.27, 0.18),
      new THREE.Vector2(0.25, 0.19),
    ];
    const kadhai = new THREE.Mesh(new THREE.LatheGeometry(kadhaiPts, 14), brassMat);
    kadhai.position.set(-counterW / 2 + 0.52, counterY + 0.03, 0.06);
    group.add(kadhai);
  }

  if (isDhaba) {
    // Compact Realistic Clay Tandoor right beside the Dhaba cart!
    const tandoorPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.38, 0.04),
      new THREE.Vector2(0.44, 0.48),
      new THREE.Vector2(0.36, 0.88),
      new THREE.Vector2(0.26, 0.96),
    ];
    const tandoor = new THREE.Mesh(
      new THREE.LatheGeometry(tandoorPts, 14),
      new THREE.MeshStandardMaterial({ color: 0x9a4a2c, roughness: 0.92 })
    );
    tandoor.position.set(-counterW / 2 - 0.54, 0.02, 0.05);
    const embers = new THREE.Mesh(
      new THREE.CircleGeometry(0.23, 10),
      new THREE.MeshBasicMaterial({ color: 0xff6b2b })
    );
    embers.rotation.x = -Math.PI / 2;
    embers.position.set(-counterW / 2 - 0.54, 0.95, 0.05);
    group.add(tandoor, embers);
  }

  // 4. PROPORTIONED SLIM IRON CORNER POLES, STRIPED TARP AWNING & WARM BULBS (Y = 2.34m!)
  const canopyY = isDhaba ? 2.42 : 2.32;
  const poleH = canopyY - counterY;
  for (const px of [-counterW / 2 + 0.07, counterW / 2 - 0.07]) {
    for (const pz of [-counterD / 2 + 0.07, counterD / 2 - 0.07]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, poleH, 7), ironMat);
      pole.position.set(px, counterY + poleH / 2, pz);
      group.add(pole);
    }
  }

  const awningMat = new THREE.MeshStandardMaterial({
    map: awningSet.map,
    bumpMap: awningSet.bumpMap,
    bumpScale: 0.022,
    roughness: 0.88,
  });
  const canopy = new THREE.Mesh(
    createRoundedBoxGeometry(counterW + 0.46, 0.075, counterD + 0.78, 0.025),
    awningMat
  );
  canopy.position.set(0, canopyY, 0.14);
  canopy.rotation.x = 0.12;
  canopy.castShadow = true;

  // Authentic draped front & side tarpaulin valance flaps hanging from awning edges!
  const valanceFront = new THREE.Mesh(new THREE.BoxGeometry(counterW + 0.46, 0.21, 0.025), awningMat);
  valanceFront.position.set(0, canopyY - 0.14, counterD / 2 + 0.51);
  const valanceSideL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.19, counterD + 0.74), awningMat);
  valanceSideL.position.set(-counterW / 2 - 0.22, canopyY - 0.09, 0.14);
  const valanceSideR = valanceSideL.clone();
  valanceSideR.position.x = counterW / 2 + 0.22;
  group.add(canopy, valanceFront, valanceSideL, valanceSideR);

  // Crisp Human-Scale Illuminated Signboard mounted cleanly on front awning fascia!
  const signTex = createSignboardTexture(
    maxAnisotropy,
    offer.outletName.toUpperCase(),
    offer.payout > 0 ? `₹${offer.payout.toLocaleString('en-IN')} · ${offer.dishName}` : `FREE COLLAB · ${offer.dishName}`,
    isDhaba ? '#2d142c' : '#1e293b',
    offer.payout > 0 ? '#34d399' : '#fbbf24'
  );
  const signBoard = new THREE.Mesh(
    createRoundedBoxGeometry(counterW + 0.08, 0.46, 0.07, 0.025),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0xffffff,
      emissiveMap: signTex,
      emissiveIntensity: 0.72,
      roughness: 0.34,
    })
  );
  signBoard.position.set(0, canopyY + 0.3, counterD / 2 + 0.16);
  group.add(signBoard);

  // Warm Street-Food Hanging Bulbs under front awning edge
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf8e });
  for (let bx = -counterW / 2 + 0.35; bx <= counterW / 2 - 0.35; bx += 0.72) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), bulbMat);
    bulb.position.set(bx, canopyY - 0.14, counterD / 2 + 0.34);
    group.add(bulb);
  }

  // 5. PROPERLY SCALED STREET FOOD VENDOR standing right behind the 0.94m counter!
  const vendor = createVendorCharacter(index, shadowTex);
  vendor.root.scale.setScalar(0.94); // Authentic ~1.68m real human height matching player POV
  vendor.root.position.set(0.02, 0.0, -counterD / 2 - 0.34);
  group.add(vendor.root);

  // =========================================================================
  // LIVE ANIMATED STREET-FOOD PREPARATION PROPS (Calibrated to Y = 0.94m counter!)
  // =========================================================================
  const prepProp = new THREE.Group();
  let pourStream: THREE.Mesh | undefined;
  let tawaBun: THREE.Group | undefined;
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.72 });

  // Serve plate sits cleanly at counter front-center and slides/lifts toward camera during serve shots!
  const servePlate = new THREE.Group();
  servePlate.position.set(-0.02, counterY + 0.04, 0.26);
  const plateDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.135, 0.02, 14), plateMat);
  servePlate.add(plateDisc);

  if (prepKind === 'chai') {
    // REAL 3D STAINLESS-STEEL SINGLE-BURNER GAS STOVE + BLUE FLAME + RUBBER GAS HOSE
    const stoveX = -0.52;
    const stoveZ = 0.06;
    const stoveBody = new THREE.Mesh(
      createRoundedBoxGeometry(0.34, 0.075, 0.34, 0.014),
      steelMat
    );
    stoveBody.position.set(stoveX, counterY + 0.066, stoveZ);
    const burnerPan = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.018, 12), ironMat);
    burnerPan.position.set(stoveX, counterY + 0.108, stoveZ);
    const burnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.01, 6, 14), ironMat);
    burnerRing.rotation.x = Math.PI / 2;
    burnerRing.position.set(stoveX, counterY + 0.122, stoveZ);
    // Subtle glowing blue LPG flame ring inside burner
    const gasFlame = new THREE.Mesh(
      new THREE.TorusGeometry(0.062, 0.008, 6, 14),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    gasFlame.rotation.x = Math.PI / 2;
    gasFlame.position.set(stoveX, counterY + 0.118, stoveZ);
    // Front stove gas knob
    const stoveKnob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.022, 0.025, 10),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 })
    );
    stoveKnob.rotation.x = Math.PI / 2;
    stoveKnob.position.set(stoveX, counterY + 0.066, stoveZ + 0.18);
    // Black rubber gas hose dropping down from stove toward LPG cylinder under cart
    const gasHose = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.24, 6), tireMat);
    gasHose.position.set(stoveX - 0.16, counterY - 0.04, stoveZ - 0.06);
    gasHose.rotation.z = 0.24;
    group.add(stoveBody, burnerPan, burnerRing, gasFlame, stoveKnob, gasHose);

    // Classic Aluminum Chai Kettle resting SOLIDLY on top of the cast-iron gas burner (Y = 1.15m!)
    prepProp.position.set(stoveX, counterY + 0.21, stoveZ);
    const kettleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.115, 0.17, 12), steelMat);
    const kettleLid = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 6), steelMat);
    kettleLid.scale.set(1, 0.35, 1);
    kettleLid.position.y = 0.095;
    const lidKnob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 7, 6), ironMat);
    lidKnob.position.y = 0.122;
    const kettleSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.026, 0.15, 8), steelMat);
    kettleSpout.position.set(0.115, 0.02, 0);
    kettleSpout.rotation.z = -0.92;
    const kettleHandle = new THREE.Mesh(
      new THREE.TorusGeometry(0.078, 0.012, 6, 12, Math.PI),
      ironMat
    );
    kettleHandle.position.set(0, 0.1, 0);
    prepProp.add(kettleBody, kettleLid, lidKnob, kettleSpout, kettleHandle);
    group.add(prepProp);

    pourStream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.015, 0.34, 8),
      new THREE.MeshBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.92 })
    );
    pourStream.position.set(stoveX + 0.16, counterY + 0.24, stoveZ + 0.06);
    pourStream.visible = false;
    group.add(pourStream);

    // Hot Tawa + Sizzling Buttered Bun Maska placed cleanly in Center-Back (zero overlap with glass showcase!)
    const tawa = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.024, 14),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.68, metalness: 0.6 })
    );
    tawa.position.set(-0.02, counterY + 0.036, -0.16);
    group.add(tawa);

    tawaBun = new THREE.Group();
    tawaBun.position.set(-0.02, counterY + 0.082, -0.16);
    const bunMesh = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), bunCrustMat);
    bunMesh.scale.set(1.12, 0.58, 0.96);
    const butterSlab = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.024, 0.075), butterMat);
    butterSlab.position.y = 0.06;
    tawaBun.add(bunMesh, butterSlab);
    group.add(tawaBun);

    const kulhad = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.038, 0.105, 10), clayMat);
    kulhad.position.set(-0.055, 0.062, 0);
    const teaTop = new THREE.Mesh(new THREE.CircleGeometry(0.046, 9), new THREE.MeshBasicMaterial({ color: 0xb45309 }));
    teaTop.rotation.x = -Math.PI / 2;
    teaTop.position.set(-0.055, 0.114, 0);
    const serveBun = bunMesh.clone();
    serveBun.scale.set(0.68, 0.44, 0.64);
    serveBun.position.set(0.065, 0.044, 0.01);
    servePlate.add(kulhad, teaTop, serveBun);
  } else if (prepKind === 'golgappa') {
    // Stainless-Steel Golgappa Matka wrapped in authentic crimson-red cloth + brass chutney bowl!
    const matkaX = -0.46;
    const matkaZ = 0.06;
    const redClothMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.9 });
    const matkaCloth = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.2, 12), redClothMat);
    matkaCloth.position.set(matkaX, counterY + 0.11, matkaZ);
    const matka = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), steelMat);
    matka.scale.set(1.0, 0.88, 1.0);
    matka.position.set(matkaX, counterY + 0.215, matkaZ);
    const greenPani = new THREE.Mesh(new THREE.CircleGeometry(0.145, 12), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    greenPani.rotation.x = -Math.PI / 2;
    greenPani.position.set(matkaX, counterY + 0.36, matkaZ);
    // Brass chutney bowl right beside the matka
    const chutneyBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.064, 0.065, 10), brassMat);
    chutneyBowl.position.set(-0.1, counterY + 0.055, -0.16);
    const sweetChutney = new THREE.Mesh(new THREE.CircleGeometry(0.078, 10), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.3 }));
    sweetChutney.rotation.x = -Math.PI / 2;
    sweetChutney.position.set(-0.1, counterY + 0.088, -0.16);
    group.add(matkaCloth, matka, greenPani, chutneyBowl, sweetChutney);

    prepProp.position.set(matkaX, counterY + 0.38, matkaZ);
    const ladleStick = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.26, 7), steelMat);
    ladleStick.position.y = 0.09;
    const dippedPuri = new THREE.Mesh(new THREE.SphereGeometry(0.054, 9, 7), puriMat3D);
    dippedPuri.position.y = -0.02;
    prepProp.add(ladleStick, dippedPuri);
    group.add(prepProp);

    pourStream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.02, 0.22, 7),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.85 })
    );
    pourStream.position.set(matkaX, counterY + 0.34, matkaZ);
    pourStream.visible = false;
    group.add(pourStream);

    const greenFillMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    for (let p = 0; p < 5; p++) {
      const a = (p * Math.PI * 2) / 5;
      const puri = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 7), puriMat3D);
      puri.position.set(Math.cos(a) * 0.078, 0.044, Math.sin(a) * 0.078);
      const fill = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), greenFillMat);
      fill.position.set(Math.cos(a) * 0.078, 0.07, Math.sin(a) * 0.078);
      servePlate.add(puri, fill);
    }
  } else {
    // Sizzling Tawa / Steamer with Animated Flipping Spatula placed cleanly beside Kadhai
    const tawa = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.028, 14),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.62, metalness: 0.65 })
    );
    tawa.position.set(-0.04, counterY + 0.036, -0.14);
    group.add(tawa);

    prepProp.position.set(-0.04, counterY + 0.19, -0.14);
    const spatHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 7), steelMat);
    spatHandle.rotation.z = 0.5;
    const spatBlade = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.012, 0.105), steelMat);
    spatBlade.position.set(-0.085, -0.11, 0);
    prepProp.add(spatHandle, spatBlade);
    group.add(prepProp);

    const dishMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 });
    const mayoMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
    for (let m = 0; m < 5; m++) {
      const a = (m * Math.PI * 2) / 5;
      const piece = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 7), dishMat);
      piece.scale.set(1.2, 0.72, 0.9);
      piece.position.set(Math.cos(a) * 0.075, 0.044, Math.sin(a) * 0.075);
      servePlate.add(piece);
    }
    const dipBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.034, 0.04, 9), mayoMat);
    dipBowl.position.set(0, 0.036, 0);
    servePlate.add(dipBowl);
  }
  group.add(servePlate);

  const steamPuffs: THREE.Mesh[] = [];
  const steamX = prepKind === 'chai' ? -0.52 : prepKind === 'golgappa' ? -0.46 : -0.52;
  for (let s = 0; s < 3; s++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.085 + s * 0.022, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.24, depthWrite: false })
    );
    puff.position.set(steamX, counterY + 0.28 + s * 0.24, 0.06);
    puff.userData.phase = s * 1.6;
    group.add(puff);
    steamPuffs.push(puff);
  }

  const beaconMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.78, 22),
    new THREE.MeshBasicMaterial({
      color: isUnlocked ? 0xf59e0b : 0x64748b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  beaconMesh.rotation.x = -Math.PI / 2;
  beaconMesh.position.set(0, 0.05, counterD / 2 + 1.18);
  group.add(beaconMesh);

  const lockTex = createSignboardTexture(
    maxAnisotropy,
    `LEVEL ${offer.requiredLevel} STALL`,
    `GROW SUBS TO UNLOCK`,
    '#1e293b',
    '#fbbf24'
  );
  const lockBadgeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.22),
    new THREE.MeshStandardMaterial({
      map: lockTex,
      emissive: 0xffffff,
      emissiveMap: lockTex,
      emissiveIntensity: 0.48,
      roughness: 0.45,
      side: THREE.DoubleSide,
    })
  );
  lockBadgeMesh.position.set(0, 2.02, counterD / 2 + 0.26);
  lockBadgeMesh.visible = !isUnlocked;
  group.add(lockBadgeMesh);

  const toWorld = (lx: number, ly: number, lz: number) => {
    const v = new THREE.Vector3(lx, ly, lz);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), facingAngle);
    v.add(group.position);
    return v;
  };

  const localInteract = toWorld(0, 0, counterD / 2 + 1.18);
  // Shot 1 (INTRO): Eye-level vlog framing over the realistic 0.94m thela counter!
  const localCamPos = toWorld(0.28, 1.48, counterD / 2 + 1.55);
  const localCamLook = toWorld(-0.04, 1.24, -0.25);

  // Shot 2 (FOOD_CLOSEUP): Tight mouth-watering food close-up right over pouring chai / green pani / tawa!
  const foodCloseupCamPos = toWorld(-0.42, 1.34, counterD / 2 + 0.58);
  const foodCloseupLookAt = toWorld(-0.08, 1.04, 0.14);

  // Shot 3 (REACTION): Intimate expressive vendor reaction shot & serving hand!
  const reactionCamPos = toWorld(0.16, 1.58, counterD / 2 + 0.88);
  const reactionLookAt = toWorld(0.02, 1.48, -counterD / 2 - 0.25);

  const lightAnchorPos = toWorld(0, 2.25, counterD / 2 + 0.5);

  return {
    offer,
    group,
    vendor,
    interactPos: localInteract,
    cameraPos: localCamPos,
    cameraLookAt: localCamLook,
    foodCloseupCamPos,
    foodCloseupLookAt,
    reactionCamPos,
    reactionLookAt,
    lightAnchorPos,
    beaconMesh,
    steamPuffs,
    lockBadgeMesh,
    prepKind,
    prepProp,
    pourStream,
    tawaBun,
    servePlate,
  };
}

/** Diverse Realistic Indian Street Pedestrian / Stall Customer (6 distinct archetypes, woven fabrics & natural limbs!) */
export function createStreetNpc(variantIndex: number, shadowTex: THREE.Texture): {
  root: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  head: THREE.Object3D;
} {
  const root = new THREE.Group();
  const archetype = variantIndex % 6;
  const isWoman = archetype === 1 || archetype === 4;
  const isElder = archetype === 5;
  const isStudent = archetype === 2;

  const skinTones = [0xc78f63, 0xb5774b, 0x9e633c, 0xd19b72, 0x8e5633, 0xbd8155];
  const fabrics = getIndianClothingTextures(4);
  const pantPalette = [0x1e293b, 0xf5f0e6, 0x334155, 0x292524, 0x1e3a5f, 0xe7dfd1];
  const shoePalette = [0x18181b, 0x5c3a21, 0xe2e8f0, 0x27272a];

  const skinMat = new THREE.MeshStandardMaterial({ color: skinTones[variantIndex % skinTones.length], roughness: 0.58 });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isElder ? 0x9ca3af : variantIndex % 3 === 0 ? 0x161210 : 0x241d18,
    roughness: 0.88,
  });
  const topFabricIdx =
    archetype === 1 ? 1 : archetype === 4 ? 3 : archetype === 2 ? 2 : archetype === 0 ? 0 : (variantIndex + 2) % 4;
  const topTint = [0xffffff, 0xffffff, 0xeef2ff, 0xf8fafc, 0xffffff, 0xfef3c7][archetype];
  const shirtMat = new THREE.MeshStandardMaterial({
    map: fabrics[topFabricIdx],
    color: topTint,
    roughness: 0.84,
  });
  const pantMat = new THREE.MeshStandardMaterial({
    color: pantPalette[archetype],
    roughness: 0.88,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: shoePalette[variantIndex % shoePalette.length],
    roughness: 0.55,
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Natural anatomical legs with shoes pivoting cleanly at the hip
  const makeNpcLeg = (xOff: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOff, 0.82, 0);
    const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.74, 8), pantMat);
    legMesh.position.y = -0.37;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.065, 0.17), shoeMat);
    foot.position.set(0, -0.77, 0.035);
    legPivot.add(legMesh, foot);
    return legPivot;
  };
  const leftLeg = makeNpcLeg(-0.105);
  const rightLeg = makeNpcLeg(0.105);
  root.add(leftLeg, rightLeg);

  // Sculpted Torso (with Saree skirt drape / Kurta flare / Waistcoat variety!)
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(isWoman ? 0.165 : 0.19, isWoman ? 0.19 : 0.175, 0.62, 10),
    shirtMat
  );
  torso.position.y = 1.12;
  torso.scale.set(isWoman ? 0.98 : 1.12, 1, 0.72);
  root.add(torso);

  if (archetype === 1) {
    // Traditional Indian Saree lower drape & diagonal woven zari pallu sash across shoulder!
    const sareeSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.255, 0.76, 12), shirtMat);
    sareeSkirt.position.y = 0.45;
    sareeSkirt.scale.set(1.04, 1, 0.84);
    const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.26), shirtMat);
    pallu.position.set(-0.08, 1.15, 0.02);
    pallu.rotation.z = -0.42;
    root.add(sareeSkirt, pallu);
  } else if (archetype === 0 || archetype === 4 || isElder) {
    // Flowing Kurta / Kurti lower hem
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.215, 0.34, 10), shirtMat);
    hem.position.y = 0.72;
    hem.scale.set(1.06, 1, 0.76);
    root.add(hem);
  }

  if (isElder) {
    // Classic Indian Nehru Vest / Waistcoat
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85 });
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.48, 10), vestMat);
    vest.position.y = 1.14;
    vest.scale.set(1.12, 1, 0.76);
    root.add(vest);
  }

  if (isStudent) {
    // College Backpack
    const pack = new THREE.Mesh(
      createRoundedBoxGeometry(0.28, 0.36, 0.14, 0.04),
      new THREE.MeshStandardMaterial({ color: variantIndex % 2 === 0 ? 0x1d4ed8 : 0xb45309, roughness: 0.82 })
    );
    pack.position.set(0, 1.16, -0.18);
    root.add(pack);
  } else if (archetype === 3 || archetype === 4) {
    // Side Sling / Office Messenger Bag
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.24, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.72 })
    );
    bag.position.set(0.22, 0.88, 0.02);
    root.add(bag);
  }

  // Real Swinging Arms with sleeves & hands!
  const makeNpcArm = (xOff: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOff, 1.38, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.26, 7), shirtMat);
    upper.position.y = -0.13;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.25, 7), skinMat);
    lower.position.y = -0.37;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), skinMat);
    hand.position.y = -0.5;
    armPivot.add(upper, lower, hand);
    return armPivot;
  };
  const leftArm = makeNpcArm(isWoman ? -0.22 : -0.255);
  const rightArm = makeNpcArm(isWoman ? 0.22 : 0.255);
  root.add(leftArm, rightArm);

  // Neck + Sculpted Expressive Human Head with varied hair, spectacles, bindi, cap or beard!
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.066, 0.12, 8), skinMat);
  neck.position.y = 1.48;
  root.add(neck);

  const head = createSculptedHead(skinMat, hairMat, {
    mustache: !isWoman && (archetype === 0 || archetype === 3 || isElder) ? 'classic' : 'none',
    beard: isElder,
    glasses: archetype === 3 || isElder,
    hairStyle: isWoman ? 'bun' : isStudent ? 'cap' : archetype === 3 ? 'parted' : 'short',
    bindi: archetype === 1,
  });
  head.scale.setScalar(0.88);
  head.position.set(0, 1.66, 0.01);
  root.add(head);

  // Natural human height variation across crowd (0.90 to 1.03)
  const heightScale = isWoman ? 0.91 + (variantIndex % 3) * 0.025 : 0.95 + (variantIndex % 4) * 0.024;
  root.scale.setScalar(heightScale);

  return { root, leftLeg, rightLeg, leftArm, rightArm, head };
}

/** Smooth Curved Auto-Rickshaw */
export function createAutoRickshaw(shadowTex: THREE.Texture): THREE.Group {
  const auto = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 3.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  auto.add(shadow);

  const greenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.34, metalness: 0.35 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.38, metalness: 0.25 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 });

  const chassis = new THREE.Mesh(createRoundedBoxGeometry(1.38, 0.68, 2.25, 0.14), greenMat);
  chassis.position.y = 0.62;
  auto.add(chassis);

  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.74, 1.85, 14, 1, false, 0, Math.PI),
    yellowMat
  );
  roof.rotation.z = Math.PI / 2;
  roof.rotation.y = Math.PI / 2;
  roof.position.set(0, 1.24, -0.18);
  auto.add(roof);

  const windshield = new THREE.Mesh(
    createRoundedBoxGeometry(1.06, 0.5, 0.05, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.12, metalness: 0.85, transparent: true, opacity: 0.65 })
  );
  windshield.position.set(0, 1.22, 0.9);
  windshield.rotation.x = -0.22;
  auto.add(windshield);

  const headlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  headlight.position.set(0, 0.72, 1.15);
  auto.add(headlight);

  const makeWheel = (x: number, z: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, 0.26, z);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.075, 8, 16), tireMat);
    tire.rotation.y = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), rimMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(tire, hub);
    return wg;
  };
  auto.add(makeWheel(0, 0.88), makeWheel(-0.65, -0.74), makeWheel(0.65, -0.74));

  return auto;
}

/** Smooth Vespa-style Curved Scooty */
export function createScootyMesh(shadowTex: THREE.Texture): THREE.Group {
  const scooty = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 2.0),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  scooty.add(shadow);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.24, metalness: 0.65 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });

  const deck = new THREE.Mesh(createRoundedBoxGeometry(0.42, 0.12, 1.18, 0.05), seatMat);
  deck.position.y = 0.32;
  scooty.add(deck);

  const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), bodyMat);
  cowl.scale.set(0.82, 0.78, 1.3);
  cowl.position.set(0, 0.54, -0.32);
  scooty.add(cowl);

  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.42, 6, 10), seatMat);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1.25, 1.0, 0.55);
  seat.position.set(0, 0.8, -0.32);
  scooty.add(seat);

  const shield = new THREE.Mesh(createRoundedBoxGeometry(0.4, 0.68, 0.14, 0.08), bodyMat);
  shield.position.set(0, 0.68, 0.44);
  shield.rotation.x = -0.22;
  scooty.add(shield);

  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.58, 4, 8), seatMat);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0, 1.04, 0.38);
  scooty.add(handle);

  const headlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
  );
  headlight.position.set(0, 1.02, 0.48);
  scooty.add(headlight);

  for (const wz of [0.5, -0.5]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 8, 14), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(0, 0.22, wz);
    scooty.add(tire);
  }

  return scooty;
}
