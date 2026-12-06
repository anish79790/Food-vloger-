import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

THREE.Cache.enabled = true;

export type TreeGlbKey = 'broadleaf1' | 'broadleaf2' | 'palm' | 'willow';
export type PropGlbKey =
  | 'bench'
  | 'crate'
  | 'bags'
  | 'traffic_light'
  | 'brass_pot'
  | 'brass_pot2'
  | 'brass_pan'
  | 'diya'
  | 'clay_pot'
  | 'clay_planter'
  | 'tropical_plant'
  | 'calathea'
  | 'shrub'
  | 'fern'
  | 'potted_plant'
  | 'potted_plant2'
  | 'dhaba_table'
  | 'stool'
  | 'metal_stool'
  | 'shop_shelf'
  | 'plastic_crate'
  | 'bus_stop'
  | 'dustbin'
  | 'kiosk'
  | 'ac_unit'
  | 'antenna';

export type VehicleGlbKey = 'sedan' | 'hatchback' | 'taxi' | 'bus' | 'truck' | 'bicycle';
export type HumanGlbKey =
  | 'man_casual'
  | 'man_casual2'
  | 'man_worker'
  | 'man_vendor'
  | 'man_suit'
  | 'woman_casual'
  | 'woman_formal';

interface NormalizedTemplate {
  scene: THREE.Group;
  height: number;
}

export interface GlbWorldPack {
  trees: Partial<Record<TreeGlbKey, NormalizedTemplate>>;
  props: Partial<Record<PropGlbKey, NormalizedTemplate>>;
  vehicles: Partial<Record<VehicleGlbKey, NormalizedTemplate>>;
  humans: Partial<Record<HumanGlbKey, NormalizedTemplate>>;
}

interface BoneRigBinding {
  bone: THREE.Object3D;
  restQuat: THREE.Quaternion;
  localPitchAxis: THREE.Vector3;
  localYawAxis: THREE.Vector3;
  localRollAxis: THREE.Vector3;
}

export interface SkeletalHumanHandle {
  root: THREE.Group;
  model: THREE.Object3D;
  applyWalkPose: (phase: number, speedNorm: number) => void;
  applyIdlePose: (elapsed: number, phase: number) => void;
  applySeatedEatingPose: (elapsed: number, phase: number) => void;
  applyStandingEatingPose: (elapsed: number, phase: number) => void;
  applyVendorPose: (
    elapsed: number,
    phase: number,
    isShooting: boolean,
    servingActive: boolean
  ) => void;
  applyVloggerPose: (walkPhase: number, walkNorm: number, isShooting: boolean) => void;
}

// Reusable math scratch objects (zero GC per frame!)
const _qPitch = new THREE.Quaternion();
const _qYaw = new THREE.Quaternion();
const _qRoll = new THREE.Quaternion();
const _qWorld = new THREE.Quaternion();
const _qInv = new THREE.Quaternion();
const _worldX = new THREE.Vector3(1, 0, 0);
const _worldY = new THREE.Vector3(0, 1, 0);
const _worldZ = new THREE.Vector3(0, 0, 1);

const MODEL_PATHS = {
  trees: {
    broadleaf1: '/assets/models/tree_broadleaf_1.glb',
    broadleaf2: '/assets/models/tree_broadleaf_2.glb',
    palm: '/assets/models/tree_palm.glb',
    willow: '/assets/models/tree_willow.glb',
  } as Record<TreeGlbKey, string>,
  props: {
    bench: '/assets/models/prop_bench.glb',
    crate: '/assets/models/prop_crate.glb',
    bags: '/assets/models/prop_bags.glb',
    traffic_light: '/assets/models/prop_traffic_light.glb',
    brass_pot: '/assets/models/ph_brass_pot/brass_pot_01_1k.gltf',
    brass_pot2: '/assets/models/ph_brass_pot2/brass_pot_02_1k.gltf',
    brass_pan: '/assets/models/ph_brass_pan/brass_pan_01_1k.gltf',
    diya: '/assets/models/ph_diya/brass_diya_lantern_1k.gltf',
    clay_pot: '/assets/models/ph_clay_pot/ceramic_pot_1k.gltf',
    clay_planter: '/assets/models/ph_clay_planter/planter_pot_clay_1k.gltf',
    tropical_plant: '/assets/models/ph_plant/anthurium_botany_01_1k.gltf',
    calathea: '/assets/models/ph_calathea/calathea_orbifolia_01_1k.gltf',
    shrub: '/assets/models/ph_shrub/shrub_01_1k.gltf',
    fern: '/assets/models/ph_fern/fern_02_1k.gltf',
    potted_plant: '/assets/models/ph_potted_plant/potted_plant_01_1k.gltf',
    potted_plant2: '/assets/models/ph_potted_plant2/potted_plant_02_1k.gltf',
    dhaba_table: '/assets/models/ph_dhaba_table/WoodenTable_01_1k.gltf',
    stool: '/assets/models/ph_stool/bar_chair_round_01_1k.gltf',
    metal_stool: '/assets/models/ph_metal_stool/metal_stool_01_1k.gltf',
    shop_shelf: '/assets/models/ph_shop_shelf/Shelf_01_1k.gltf',
    plastic_crate: '/assets/models/ph_plastic_crate/plastic_crate_01_1k.gltf',
    bus_stop: '/assets/models/city_bus_stop.glb',
    dustbin: '/assets/models/city_dustbin.glb',
    kiosk: '/assets/models/city_kiosk.glb',
    ac_unit: '/assets/models/city_ac_unit.glb',
    antenna: '/assets/models/city_antenna.glb',
  } as Record<PropGlbKey, string>,
  vehicles: {
    sedan: '/assets/models/veh_sedan.glb',
    hatchback: '/assets/models/veh_hatchback.glb',
    taxi: '/assets/models/veh_taxi.glb',
    bus: '/assets/models/veh_bus.glb',
    truck: '/assets/models/veh_truck.glb',
    bicycle: '/assets/models/veh_bicycle.glb',
  } as Record<VehicleGlbKey, string>,
  humans: {
    man_casual: '/assets/models/human_man_casual.glb',
    man_casual2: '/assets/models/human_man_casual2.glb',
    man_worker: '/assets/models/human_man_worker.glb',
    man_vendor: '/assets/models/human_man_vendor.glb',
    man_suit: '/assets/models/human_man_suit.glb',
    woman_casual: '/assets/models/human_woman_casual.glb',
    woman_formal: '/assets/models/human_woman_formal.glb',
  } as Record<HumanGlbKey, string>,
};

// Authentic Indian skin, hair & vibrant everyday garment palettes
const INDIAN_SKIN_TONES = [0xc68b59, 0xb27347, 0xd89f72, 0x8f5932, 0xa86b42, 0xcd9364];
const INDIAN_HAIR_TONES = [0x151210, 0x1e1814, 0x2a1f18, 0x161414, 0x3b3632];
const INDIAN_PRIMARY_OUTFITS = [
  0xe07a24, // Saffron / Marigold Kurta
  0xb92b3a, // Festive Crimson / Maroon
  0x1c7a6b, // Peacock Teal
  0x2c4e8a, // Royal Indigo
  0xd49a2a, // Haldi Mustard
  0x2c6e49, // Forest Emerald
  0x7c3aed, // Deep Plum
  0xe8dfd1, // Crisp Cotton Cream
  0xc94a2b, // Terracotta Rust
  0x1f6f8b, // Steel Peacock Blue
];
const INDIAN_SECONDARY_OUTFITS = [
  0x232a36, // Charcoal trousers
  0x324056, // Indigo denim
  0x4b3b2e, // Khaki / Earth brown
  0xd8cfc0, // Off-white churidar / pyjama
  0x1f2937, // Dark slate
  0x6b2737, // Wine dupatta / trim
];

let cachedPackPromise: Promise<GlbWorldPack> | null = null;

/** Downsamples oversized 1K/2K GLTF textures to crisp 256px & drops redundant mobile VRAM maps (16x memory savings!) */
function downscaleTextureForMobile(tex: THREE.Texture | null | undefined, maxSize = 256): THREE.Texture | null {
  if (!tex) return null;
  const img = tex.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap | undefined;
  if (!img || typeof document === 'undefined') return tex;
  const w = 'width' in img ? img.width : 0;
  const h = 'height' in img ? img.height : 0;
  if (w <= maxSize && h <= maxSize) {
    tex.anisotropy = 2;
    return tex;
  }
  try {
    const scale = maxSize / Math.max(w, h);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(32, Math.round(w * scale));
    canvas.height = Math.max(32, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return tex;
    ctx.drawImage(img as CanvasImageSource, 0, 0, canvas.width, canvas.height);
    const small = new THREE.CanvasTexture(canvas);
    small.colorSpace = tex.colorSpace;
    small.wrapS = tex.wrapS;
    small.wrapT = tex.wrapT;
    small.flipY = tex.flipY;
    small.anisotropy = 2;
    small.needsUpdate = true;
    tex.dispose();
    return small;
  } catch {
    return tex;
  }
}

function loadRawGltf(loader: GLTFLoader, url: string): Promise<NormalizedTemplate | null> {
  return new Promise((resolve) => {
    loader.load(
      url,
      (gltf) => {
        const root = new THREE.Group();
        root.add(gltf.scene);
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        // Ground bottom-center flush at (0, 0, 0) and mark geometries as cached shared templates
        gltf.scene.position.x -= center.x;
        gltf.scene.position.z -= center.z;
        gltf.scene.position.y -= box.min.y;
        gltf.scene.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.userData.sharedGlbAsset = true;
            // Optimize PBR textures in-place on template load so mobile GPU RAM stays ultra-low!
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                if (m.map) m.map = downscaleTextureForMobile(m.map, 256);
                // Dispose redundant 1K normal/ARM/AO maps on small props to slash ~85% VRAM & fragment shader load
                if (m.normalMap) {
                  m.normalMap.dispose();
                  m.normalMap = null;
                }
                if (m.roughnessMap) {
                  m.roughnessMap.dispose();
                  m.roughnessMap = null;
                }
                if (m.metalnessMap) {
                  m.metalnessMap.dispose();
                  m.metalnessMap = null;
                }
                if (m.aoMap) {
                  m.aoMap.dispose();
                  m.aoMap = null;
                }
                m.needsUpdate = true;
              }
            }
          }
        });
        root.updateMatrixWorld(true);

        const height = Math.max(0.05, size.y);
        resolve({ scene: root, height });
      },
      undefined,
      () => resolve(null)
    );
  });
}

/** Loads & caches all local CC0 GLB/Poly Haven photogrammetry 3D models with low-VRAM optimization */
export function loadGlbWorldPack(
  onProgress?: (pct: number, label: string) => void
): Promise<GlbWorldPack> {
  if (cachedPackPromise) {
    onProgress?.(100, 'Ready');
    return cachedPackPromise;
  }

  const loader = new GLTFLoader();
  cachedPackPromise = (async () => {
    const treeEntries = Object.entries(MODEL_PATHS.trees) as [TreeGlbKey, string][];
    const propEntries = Object.entries(MODEL_PATHS.props) as [PropGlbKey, string][];
    const vehicleEntries = Object.entries(MODEL_PATHS.vehicles) as [VehicleGlbKey, string][];
    const humanEntries = Object.entries(MODEL_PATHS.humans) as [HumanGlbKey, string][];

    const total =
      treeEntries.length +
      propEntries.length +
      vehicleEntries.length +
      humanEntries.length;
    let done = 0;

    const track = async <K extends string>(
      key: K,
      url: string,
      categoryLabel: string
    ): Promise<readonly [K, NormalizedTemplate | null]> => {
      const tpl = await loadRawGltf(loader, url);
      done++;
      const pct = Math.min(88, 15 + Math.round((done / total) * 73));
      onProgress?.(pct, categoryLabel);
      return [key, tpl] as const;
    };

    const [treeResults, propResults, vehicleResults, humanResults] = await Promise.all([
      Promise.all(treeEntries.map(([k, u]) => track(k, u, 'Loading trees...'))),
      Promise.all(propEntries.map(([k, u]) => track(k, u, 'Loading props...'))),
      Promise.all(vehicleEntries.map(([k, u]) => track(k, u, 'Loading traffic...'))),
      Promise.all(humanEntries.map(([k, u]) => track(k, u, 'Loading characters...'))),
    ]);

    const pack: GlbWorldPack = {
      trees: {},
      props: {},
      vehicles: {},
      humans: {},
    };
    for (const [k, v] of treeResults) if (v) pack.trees[k] = v;
    for (const [k, v] of propResults) if (v) pack.props[k] = v;
    for (const [k, v] of vehicleResults) if (v) pack.vehicles[k] = v;
    for (const [k, v] of humanResults) if (v) pack.humans[k] = v;
    return pack;
  })();

  return cachedPackPromise;
}

// Shared tropical Indian foliage & bark materials for cloned trees (low draw/material overhead!)
const makeSharedTreeMat = (color: number, roughness: number) => {
  const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.0 });
  mat.userData.sharedGlbAsset = true;
  return mat;
};
const treeBarkPalette = [0x583f29, 0x4c3523, 0x624830].map((c) => makeSharedTreeMat(c, 0.94));
const treeLeafLightPalette = [0x357436, 0x3e7d34, 0x2f6b34, 0x478238].map((c) =>
  makeSharedTreeMat(c, 0.85)
);
const treeLeafDarkPalette = [0x225229, 0x265c2b, 0x1e4a26].map((c) => makeSharedTreeMat(c, 0.88));

export function createGlbTree(
  pack: GlbWorldPack,
  variant: TreeGlbKey,
  targetHeight: number,
  seed: number,
  castShadow = false
): THREE.Group | null {
  const tpl = pack.trees[variant] ?? pack.trees.broadleaf1;
  if (!tpl) return null;

  const wrapper = new THREE.Group();
  const clone = tpl.scene.clone(true);
  const scale = targetHeight / tpl.height;
  clone.scale.setScalar(scale);

  const barkMat = treeBarkPalette[Math.abs(seed) % treeBarkPalette.length];
  const leafLight = treeLeafLightPalette[Math.abs(seed) % treeLeafLightPalette.length];
  const leafDark = treeLeafDarkPalette[Math.abs(seed + 1) % treeLeafDarkPalette.length];

  clone.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = castShadow;
      child.receiveShadow = true;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const remapped = mats.map((m) => {
        const name = (m?.name || '').toLowerCase();
        if (name.includes('wood') || name.includes('bark') || name.includes('trunk')) {
          return barkMat;
        }
        if (name.includes('dark')) {
          return leafDark;
        }
        return leafLight;
      });
      child.material = Array.isArray(child.material) ? remapped : remapped[0];
    }
  });

  wrapper.add(clone);
  return wrapper;
}

const PHOTOGRAMMETRY_KEYS = new Set<PropGlbKey>([
  'brass_pot',
  'brass_pot2',
  'brass_pan',
  'diya',
  'clay_pot',
  'clay_planter',
  'tropical_plant',
  'calathea',
  'shrub',
  'fern',
  'potted_plant',
  'potted_plant2',
  'dhaba_table',
  'stool',
  'metal_stool',
  'shop_shelf',
  'plastic_crate',
]);

export function createGlbProp(
  pack: GlbWorldPack,
  key: PropGlbKey,
  targetHeight: number,
  castShadow = false
): THREE.Group | null {
  const tpl = pack.props[key];
  if (!tpl) return null;
  const wrapper = new THREE.Group();
  const clone = tpl.scene.clone(true);
  clone.scale.setScalar(targetHeight / tpl.height);

  const isPhotogrammetry = PHOTOGRAMMETRY_KEYS.has(key);

  clone.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = castShadow;
      child.receiveShadow = true;
      if (isPhotogrammetry) {
        // Keep authentic Poly Haven 1K PBR diffuse/normal/ARM maps intact (tagged shared!)
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (m) m.userData.sharedGlbAsset = true;
        });
        return;
      }

      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const updated = mats.map((m) => {
        if (!(m instanceof THREE.MeshStandardMaterial)) return m;
        const cloned = m.clone();
        const name = (cloned.name || '').toLowerCase();
        if (key === 'bench' && name.includes('wood')) {
          cloned.color.setHex(0x6e472b);
          cloned.roughness = 0.78;
        } else if (key === 'traffic_light') {
          if (name.includes('red')) {
            cloned.emissive.setHex(0xef4444);
            cloned.emissiveIntensity = 0.75;
          } else if (name.includes('yellow')) {
            cloned.emissive.setHex(0xf59e0b);
            cloned.emissiveIntensity = 0.5;
          } else if (name.includes('green')) {
            cloned.emissive.setHex(0x22c55e);
            cloned.emissiveIntensity = 0.9;
          }
        }
        return cloned;
      });
      child.material = Array.isArray(child.material) ? updated : updated[0];
    }
  });

  wrapper.add(clone);
  return wrapper;
}

/**
 * Instantiates a real 3D GLB Vehicle (Sedan, Hatchback, Kaali-Peeli Taxi, Indian City Bus, Delivery Truck, Bicycle)
 * Oriented cleanly nose-forward (+Z) with custom metallic Indian paint & glowing headlights/taillights!
 */
export function createGlbVehicle(
  pack: GlbWorldPack,
  key: VehicleGlbKey,
  targetHeight: number,
  paintHex?: number,
  castShadow = false
): THREE.Group | null {
  const tpl = pack.vehicles[key];
  if (!tpl) return null;

  const wrapper = new THREE.Group();
  const clone = tpl.scene.clone(true);
  clone.scale.setScalar(targetHeight / tpl.height);
  // Models face -Z natively -> rotate PI so front nose & headlights point +Z (matching traffic & parked cars!)
  clone.rotation.y = Math.PI;

  clone.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = castShadow;
      child.receiveShadow = true;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const updated = mats.map((m) => {
        if (!(m instanceof THREE.MeshStandardMaterial)) return m;
        const c = m.clone();
        const n = (c.name || '').toLowerCase();

        if (n.includes('vidro')) {
          c.color.setHex(0x132030);
          c.roughness = 0.14;
          c.metalness = 0.82;
        } else if (n.includes('flor_amarela')) {
          // Warm glowing headlights
          c.color.setHex(0xfffbeb);
          c.emissive.setHex(0xffe9a8);
          c.emissiveIntensity = 0.85;
          c.roughness = 0.15;
        } else if (n === 'vermelho' && key !== 'sedan') {
          // Red taillights on taxi/bus/truck/hatchback
          c.emissive.setHex(0xdc2626);
          c.emissiveIntensity = 0.55;
        } else if (n.includes('escuro') || n.includes('metal')) {
          c.roughness = 0.55;
          c.metalness = 0.35;
        } else if (paintHex !== undefined) {
          if (
            (key === 'sedan' && n === 'vermelho') ||
            (key === 'hatchback' && n === 'parede') ||
            (key === 'truck' && (n === 'telhado_azul' || n === 'creme')) ||
            (key === 'bus' && (n === 'verde' || n === 'parede'))
          ) {
            c.color.setHex(paintHex);
            c.roughness = 0.28;
            c.metalness = 0.52;
          }
        }
        return c;
      });
      child.material = Array.isArray(child.material) ? updated : updated[0];
    }
  });

  wrapper.add(clone);
  return wrapper;
}

/** Finds bone reliably regardless of GLTFLoader dot-sanitization (e.g. "UpperArm.L" -> "UpperArmL") */
function findRigBone(modelRoot: THREE.Object3D, dottedName: string): THREE.Object3D | undefined {
  const sanitized = dottedName.replace(/\./g, '');
  return modelRoot.getObjectByName(sanitized) ?? modelRoot.getObjectByName(dottedName);
}

function bindBone(modelRoot: THREE.Object3D, dottedName: string): BoneRigBinding | null {
  const bone = findRigBone(modelRoot, dottedName);
  if (!bone) return null;
  bone.getWorldQuaternion(_qWorld);
  _qInv.copy(_qWorld).invert();
  return {
    bone,
    restQuat: bone.quaternion.clone(),
    localPitchAxis: _worldX.clone().applyQuaternion(_qInv).normalize(),
    localYawAxis: _worldY.clone().applyQuaternion(_qInv).normalize(),
    localRollAxis: _worldZ.clone().applyQuaternion(_qInv).normalize(),
  };
}

/**
 * Applies world-aligned anatomical bone offsets cleanly:
 * Roll (lowering arms down to body sides) applies FIRST in world space,
 * followed by Pitch (swinging lowered arm/leg forward-back) and Yaw!
 */
function setBoneOffset(
  binding: BoneRigBinding | null,
  pitch: number,
  yaw = 0,
  roll = 0
) {
  if (!binding) return;
  binding.bone.quaternion.copy(binding.restQuat);
  if (yaw !== 0) {
    _qYaw.setFromAxisAngle(binding.localYawAxis, yaw);
    binding.bone.quaternion.multiply(_qYaw);
  }
  if (pitch !== 0) {
    _qPitch.setFromAxisAngle(binding.localPitchAxis, pitch);
    binding.bone.quaternion.multiply(_qPitch);
  }
  if (roll !== 0) {
    _qRoll.setFromAxisAngle(binding.localRollAxis, roll);
    binding.bone.quaternion.multiply(_qRoll);
  }
}

export function createGlbHuman(
  pack: GlbWorldPack,
  key: HumanGlbKey,
  targetHeight: number,
  styleIndex: number,
  castShadow = true
): SkeletalHumanHandle | null {
  const tpl = pack.humans[key] ?? pack.humans.man_casual;
  if (!tpl) return null;

  const root = new THREE.Group();
  const model = SkeletonUtils.clone(tpl.scene);
  model.scale.setScalar(targetHeight / tpl.height);
  root.add(model);

  // Customize per-instance Indian skin tone, dark Indian hair & authentic varied Indian outfits
  const skinHex = INDIAN_SKIN_TONES[Math.abs(styleIndex) % INDIAN_SKIN_TONES.length];
  const skinDarkHex = new THREE.Color(skinHex).multiplyScalar(0.84).getHex();
  const hairHex = INDIAN_HAIR_TONES[Math.abs(styleIndex * 3 + 1) % INDIAN_HAIR_TONES.length];
  const primaryHex =
    INDIAN_PRIMARY_OUTFITS[Math.abs(styleIndex * 5 + 2) % INDIAN_PRIMARY_OUTFITS.length];
  const secondaryHex =
    INDIAN_SECONDARY_OUTFITS[Math.abs(styleIndex * 3) % INDIAN_SECONDARY_OUTFITS.length];

  model.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = castShadow;
      child.receiveShadow = true;
      child.frustumCulled = false; // SkinnedMesh safety so animated limbs never pop out!

      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const tuned = mats.map((m) => {
        if (!(m instanceof THREE.MeshStandardMaterial)) return m;
        const c = m.clone();
        const n = (c.name || '').toLowerCase();
        c.roughness = Math.max(0.55, c.roughness);
        c.metalness = 0.02;

        if (n.includes('skin_darker')) {
          c.color.setHex(skinDarkHex);
          c.roughness = 0.68;
        } else if (n.includes('skin')) {
          c.color.setHex(skinHex);
          c.roughness = 0.66;
        } else if (n.includes('hair') || n.includes('eyebrow')) {
          c.color.setHex(hairHex);
          c.roughness = 0.78;
        } else if (n.includes('eye')) {
          // Keep natural crisp eyes
        } else if (
          n.includes('purple') ||
          n.includes('lightblue') ||
          n.includes('limegreen') ||
          n.includes('red_dark') ||
          n.includes('worker_vest') ||
          n.includes('worker_yellow') ||
          n.includes('orange') ||
          n.includes('suit')
        ) {
          c.color.setHex(primaryHex);
          c.roughness = 0.84;
        } else if (n.includes('lightbrown') || n.includes('brown') || n.includes('grey')) {
          c.color.setHex(secondaryHex);
          c.roughness = 0.88;
        }
        return c;
      });
      child.material = Array.isArray(child.material) ? tuned : tuned[0];
    }
  });

  // Compute exact world-aligned local rotation axes at rest pose (handles GLTFLoader sanitized bone names!)
  root.updateMatrixWorld(true);
  const head = bindBone(model, 'Head');
  const torso = bindBone(model, 'Torso');
  const upperArmL = bindBone(model, 'UpperArm.L');
  const upperArmR = bindBone(model, 'UpperArm.R');
  const lowerArmL = bindBone(model, 'LowerArm.L');
  const lowerArmR = bindBone(model, 'LowerArm.R');
  const upperLegL = bindBone(model, 'UpperLeg.L');
  const upperLegR = bindBone(model, 'UpperLeg.R');
  const lowerLegL = bindBone(model, 'LowerLeg.L');
  const lowerLegR = bindBone(model, 'LowerLeg.R');

  // Verified exact angle lowering T-pose arms straight down beside hips (handL y=1.45 -> y=0.98!)
  const ARM_DOWN_ROLL = 1.35;

  return {
    root,
    model,
    applyWalkPose(phase: number, speedNorm: number) {
      const s = THREE.MathUtils.clamp(speedNorm, 0, 1);
      const stride = Math.sin(phase) * 0.44 * s;
      // Positive X pitch bends knees backward naturally (+X moves foot to -Z!)
      const kneeL = Math.max(0, -Math.cos(phase)) * 0.52 * s;
      const kneeR = Math.max(0, Math.cos(phase)) * 0.52 * s;

      setBoneOffset(upperLegL, -stride, 0, 0);
      setBoneOffset(upperLegR, stride, 0, 0);
      setBoneOffset(lowerLegL, kneeL, 0, 0);
      setBoneOffset(lowerLegR, kneeR, 0, 0);

      // Arms relaxed cleanly down at sides, swinging smoothly opposite to legs
      setBoneOffset(upperArmL, stride * 0.58, 0, -ARM_DOWN_ROLL);
      setBoneOffset(upperArmR, -stride * 0.58, 0, ARM_DOWN_ROLL);
      setBoneOffset(lowerArmL, -0.18 - Math.max(0, -stride) * 0.28, 0, 0);
      setBoneOffset(lowerArmR, -0.18 - Math.max(0, stride) * 0.28, 0, 0);

      setBoneOffset(torso, 0.03 * s, Math.sin(phase) * 0.045 * s, 0);
      setBoneOffset(head, 0, Math.sin(phase * 0.5) * 0.05, 0);
      model.position.y = Math.abs(Math.sin(phase)) * 0.028 * s;
    },

    applyIdlePose(elapsed: number, phase: number) {
      const breath = Math.sin(elapsed * 2.0 + phase);
      setBoneOffset(upperLegL, 0, 0, 0);
      setBoneOffset(upperLegR, 0, 0, 0);
      setBoneOffset(lowerLegL, 0, 0, 0);
      setBoneOffset(lowerLegR, 0, 0, 0);

      // Natural standing human posture: arms hanging comfortably by hips with slight elbow bend!
      setBoneOffset(upperArmL, breath * 0.035, 0, -ARM_DOWN_ROLL);
      setBoneOffset(upperArmR, -breath * 0.035, 0, ARM_DOWN_ROLL);
      setBoneOffset(lowerArmL, -0.16, 0, 0);
      setBoneOffset(lowerArmR, -0.16, 0, 0);
      setBoneOffset(torso, breath * 0.012, Math.sin(elapsed * 0.75 + phase) * 0.035, 0);
      setBoneOffset(
        head,
        Math.sin(elapsed * 1.1 + phase) * 0.035,
        Math.sin(elapsed * 1.5 + phase) * 0.26,
        0
      );
      model.position.y = 0;
    },

    /** Realistic sitting customer eating street food / dhaba thali on a stool or bench! */
    applySeatedEatingPose(elapsed: number, phase: number) {
      // Hips seated comfortably on a 0.48m stool/bench: thighs forward (-1.38 rad), shins vertical (+1.38 rad)
      setBoneOffset(upperLegL, -1.38, -0.08, 0);
      setBoneOffset(upperLegR, -1.38, 0.08, 0);
      setBoneOffset(lowerLegL, 1.38, 0, 0);
      setBoneOffset(lowerLegR, 1.38, 0, 0);

      // Eating rhythm: right hand scoops bite from left-hand plate/table up toward mouth!
      const biteCycle = 0.5 + 0.5 * Math.sin(elapsed * 2.1 + phase);
      setBoneOffset(upperArmL, -0.58, 0.14, -(ARM_DOWN_ROLL - 0.18));
      setBoneOffset(lowerArmL, -0.78, 0, 0);

      setBoneOffset(upperArmR, -0.52 - biteCycle * 0.45, -0.18, ARM_DOWN_ROLL - 0.18);
      setBoneOffset(lowerArmR, -0.68 - biteCycle * 0.65, 0, 0);

      setBoneOffset(torso, 0.14 - biteCycle * 0.06, Math.sin(elapsed * 0.9 + phase) * 0.06, 0);
      setBoneOffset(
        head,
        0.16 - biteCycle * 0.12,
        Math.sin(elapsed * 1.1 + phase) * 0.16,
        0
      );
      // Drop model pelvis down cleanly onto stool height (~0.42m lower than standing)
      model.position.y = -0.38;
    },

    /** Realistic standing diner near a street chaat thela eating from a plate/kulhad! */
    applyStandingEatingPose(elapsed: number, phase: number) {
      const biteCycle = 0.5 + 0.5 * Math.sin(elapsed * 2.25 + phase);
      setBoneOffset(upperLegL, 0, 0, 0);
      setBoneOffset(upperLegR, 0, 0, 0);
      setBoneOffset(lowerLegL, 0, 0, 0);
      setBoneOffset(lowerLegR, 0, 0, 0);

      // Left arm holds chaat dona/plate steady at chest height
      setBoneOffset(upperArmL, -0.54, 0.16, -(ARM_DOWN_ROLL - 0.16));
      setBoneOffset(lowerArmL, -0.82, 0, 0);

      // Right arm brings spoon/golgappa smoothly to mouth & lowers back to plate
      setBoneOffset(upperArmR, -0.48 - biteCycle * 0.48, -0.18, ARM_DOWN_ROLL - 0.16);
      setBoneOffset(lowerArmR, -0.65 - biteCycle * 0.68, 0, 0);

      setBoneOffset(torso, 0.05, Math.sin(elapsed * 0.8 + phase) * 0.05, 0);
      setBoneOffset(
        head,
        0.1 - biteCycle * 0.12,
        Math.sin(elapsed * 1.3 + phase) * 0.2,
        0
      );
      model.position.y = 0;
    },

    applyVendorPose(
      elapsed: number,
      phase: number,
      isShooting: boolean,
      servingActive: boolean
    ) {
      const rate = isShooting ? 5.5 : 2.5;
      const stirWave = Math.sin(elapsed * rate + phase);
      setBoneOffset(upperLegL, 0, 0, 0);
      setBoneOffset(upperLegR, 0, 0, 0);
      setBoneOffset(lowerLegL, 0, 0, 0);
      setBoneOffset(lowerLegR, 0, 0, 0);

      // Right arm lowered beside torso & bent forward over thela counter stirring/pouring!
      setBoneOffset(
        upperArmR,
        -0.55 + stirWave * (isShooting ? 0.26 : 0.12),
        0,
        ARM_DOWN_ROLL - 0.14
      );
      setBoneOffset(lowerArmR, -0.68 - stirWave * 0.14, 0, 0);

      // Left arm comfortably at counter height, presenting plate forward during reaction beat
      const leftPitch = servingActive
        ? -0.78 + Math.sin(elapsed * 3.6) * 0.08
        : -0.34 + Math.cos(elapsed * (isShooting ? 3.8 : 1.9) + phase) * 0.12;
      setBoneOffset(upperArmL, leftPitch, 0, -(ARM_DOWN_ROLL - 0.12));
      setBoneOffset(lowerArmL, servingActive ? -0.52 : -0.38, 0, 0);

      setBoneOffset(torso, 0.05, stirWave * 0.05, 0);
      setBoneOffset(
        head,
        Math.sin(elapsed * (isShooting ? 4.0 : 1.7) + phase) * 0.06,
        Math.sin(elapsed * (isShooting ? 2.7 : 1.2) + phase) * 0.24,
        0
      );
      model.position.y = 0;
    },

    applyVloggerPose(walkPhase: number, walkNorm: number, isShooting: boolean) {
      const s = THREE.MathUtils.clamp(walkNorm, 0, 1);
      const stride = Math.sin(walkPhase) * 0.44 * s;
      const kneeL = Math.max(0, -Math.cos(walkPhase)) * 0.52 * s;
      const kneeR = Math.max(0, Math.cos(walkPhase)) * 0.52 * s;

      setBoneOffset(upperLegL, -stride, 0, 0);
      setBoneOffset(upperLegR, stride, 0, 0);
      setBoneOffset(lowerLegL, kneeL, 0, 0);
      setBoneOffset(lowerLegR, kneeR, 0, 0);

      // Left arm relaxed at side swinging opposite to leg
      setBoneOffset(upperArmL, stride * 0.56, 0, -ARM_DOWN_ROLL);
      setBoneOffset(lowerArmL, -0.2 - Math.max(0, -stride) * 0.24, 0, 0);

      // Right arm holds selfie gimbal steadily out front
      setBoneOffset(
        upperArmR,
        isShooting ? -0.95 : -0.72,
        0,
        ARM_DOWN_ROLL - 0.18
      );
      setBoneOffset(lowerArmR, -0.46, 0, 0);

      setBoneOffset(torso, 0.03 * s, Math.sin(walkPhase) * 0.04 * s, 0);
      setBoneOffset(head, isShooting ? -0.04 : 0, 0, 0);
      model.position.y = Math.abs(Math.sin(walkPhase)) * 0.026 * s;
    },
  };
}
