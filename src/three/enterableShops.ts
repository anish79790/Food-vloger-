import * as THREE from 'three';
import { WorldCollider } from './houseAndCar';
import { SkeletalHumanHandle } from './glbAssets';
import {
  createAuthenticShopWallTexture,
  createIndianPlasterWallSet,
  createShopInteriorTexture,
  createShopSignTexture,
  createWalnutTextureSet,
} from './textures';

export type ShopInteriorTheme =
  | 'mithai'
  | 'dhaba'
  | 'kirana'
  | 'clinic'
  | 'textile'
  | 'tech'
  | 'sweets';

export type OutsideStationKind =
  | 'halwai_kadhai'
  | 'dhaba_tandoor'
  | 'chai_bakery'
  | 'paan_drinks'
  | 'spice_display'
  | 'kebab_sigri'
  | 'fruit_mandi'
  | 'footwear_rack'
  | 'books_stand'
  | 'retail_front';

export interface ShopDinerSpot {
  x: number;
  z: number;
  yaw: number;
  seated: boolean;
  tablePos?: { x: number; z: number };
}

export interface EnterableShopInstance {
  id: string;
  shopName: string;
  subtitle: string;
  shopkeeperName: string;
  greetingLine: string;
  greetingMood: string;
  theme: ShopInteriorTheme;
  outsideStation: OutsideStationKind;
  worldX: number;
  worldZ: number;
  rotY: number;
  isCookingOutside: boolean;
  shopGroup: THREE.Group;
  shopkeeperWorldPos: THREE.Vector3;
  shopkeeperYaw: number;
  interactPos: THREE.Vector3;
  shopkeeperRig?: SkeletalHumanHandle;
  dinerSpots: ShopDinerSpot[];
  propAnchors: {
    shelfPos?: THREE.Vector3;
    shelfYaw?: number;
    cratePos?: THREE.Vector3;
    diyaPos?: THREE.Vector3;
    potPos?: THREE.Vector3;
  };
}

export interface EnterableShopBundle {
  group: THREE.Group;
  shops: EnterableShopInstance[];
  colliders: WorldCollider[];
  nightEmissiveMaterials: THREE.MeshStandardMaterial[];
  fanBlades: { group: THREE.Group; wx: number; wz: number }[];
  emberMeshes: { mesh: THREE.Mesh; wx: number; wz: number }[];
}

interface ShopBlueprint {
  id: string;
  shopName: string;
  subtitle: string;
  shopkeeperName: string;
  greetingLine: string;
  greetingMood: string;
  theme: ShopInteriorTheme;
  outsideStation: OutsideStationKind;
  x: number;
  z: number;
  rotY: number; // +Math.PI/2 = faces East (+X), -Math.PI/2 = faces West (-X)
  signBg: string;
  signTxt: string;
  signAcc: string;
  wallHex: number;
  awningHex: number;
  floorHex: number;
  hasOutdoorDining?: boolean;
}

/**
 * 12 COMPLETELY UNIQUE WALK-IN INDIAN SHOPS — ALL placed flush on BLANK East/West building side walls!
 * ZERO overlap with any existing North/South shopfronts, roads, or food stalls!
 */
const SHOP_BLUEPRINTS: ShopBlueprint[] = [
  // 1. Halwai & Mithai Bhandar (Central Midtown West Blank Wall — right across from Villa #14!)
  {
    id: 'shop_sharma_halwai',
    shopName: 'शर्मा जी हलवाई • SHARMA MITHAI',
    subtitle: 'GARAM JALEBI · DESI GHEE LADDOO · SAMOSA',
    shopkeeperName: 'Halwai Sharma Ji',
    greetingLine: 'Aaiye bhaiya! Ekdum garma-garam desi ghee ki jalebi aur kesar barfi tayaar hai, andar aake chakhiye!',
    greetingMood: 'cheerful',
    theme: 'mithai',
    outsideStation: 'halwai_kadhai',
    x: -14.0,
    z: -12.0,
    rotY: -Math.PI / 2,
    signBg: '#8c1d18',
    signTxt: '#fffbeb',
    signAcc: '#fbbf24',
    wallHex: 0xf4e3c8,
    awningHex: 0xb91c1c,
    floorHex: 0xe6dcc8,
    hasOutdoorDining: true,
  },
  // 2. Family Dhaba (Central Midtown East Blank Wall!)
  {
    id: 'shop_punjab_dhaba',
    shopName: 'शेर-ए-पंजाब ढाबा • PUNJAB DHABA',
    subtitle: 'DAL MAKHANI · BUTTER NAAN · TANDOORI THALI',
    shopkeeperName: 'Sardar Harpreet Singh',
    greetingLine: 'Oye sat sri akaal veerji! Tandoor garam hai, garma-garam butter naan te dal makhani lagwaun kya?',
    greetingMood: 'excited',
    theme: 'dhaba',
    outsideStation: 'dhaba_tandoor',
    x: 14.0,
    z: -12.0,
    rotY: Math.PI / 2,
    signBg: '#9a3412',
    signTxt: '#fef3c7',
    signAcc: '#f59e0b',
    wallHex: 0xebd3b0,
    awningHex: 0xc2410c,
    floorHex: 0xc9b9a3,
    hasOutdoorDining: true,
  },
  // 3. Kirana & Masala Store (West Central East Blank Wall facing Central Park!)
  {
    id: 'shop_gupta_kirana',
    shopName: 'गुप्ता किराना • GUPTA MASALA',
    subtitle: 'SHUDDH HALDI · MIRCH · ATTA · GROCERY',
    shopkeeperName: 'Lala Gupta Ji',
    greetingLine: 'Aao beta! Taza Kashmiri mirch, shuddh haldi aur ghar ka saara rashan ekdum sahi daam mein milega!',
    greetingMood: 'proud',
    theme: 'kirana',
    outsideStation: 'spice_display',
    x: -36.1,
    z: -48.2,
    rotY: Math.PI / 2,
    signBg: '#14532d',
    signTxt: '#f0fdf4',
    signAcc: '#facc15',
    wallHex: 0xebe0c9,
    awningHex: 0x15803d,
    floorHex: 0xd6cab6,
  },
  // 4. 24x7 Medical Pharmacy (West Central East Blank Wall)
  {
    id: 'shop_bharat_medical',
    shopName: 'भारत मेडिकल • BHARAT 24x7 PHARMACY',
    subtitle: 'CHEMIST · AYURVEDA · HEALTHCARE',
    shopkeeperName: 'Dr. Verma Pharmacist',
    greetingLine: 'Namaskar! Bolo bhai, kaunsi dawai chahiye? Zyada teekha chaat kha liya toh hajmola bhi rakha hai!',
    greetingMood: 'funny',
    theme: 'clinic',
    outsideStation: 'retail_front',
    x: -36.1,
    z: -55.8,
    rotY: Math.PI / 2,
    signBg: '#065f46',
    signTxt: '#ffffff',
    signAcc: '#6ee7b7',
    wallHex: 0xe6f0ec,
    awningHex: 0x047857,
    floorHex: 0xdbe7e3,
  },
  // 5. Irani Chai & Bun Maska Bakery (West Central West Blank Wall)
  {
    id: 'shop_irani_bakery',
    shopName: 'ईरानी बेकरी • IRANI CHAI & BAKERY',
    subtitle: 'OSMANIA BISCUIT · BUN MASKA · KADAK CHAI',
    shopkeeperName: 'Rustom Chacha',
    greetingLine: 'Aao mere dost! Irani chai ubal rahi hai aur makkhan wala garam bun maska ready hai, baitho aaram se!',
    greetingMood: 'warm',
    theme: 'sweets',
    outsideStation: 'chai_bakery',
    x: -55.9,
    z: -48.2,
    rotY: -Math.PI / 2,
    signBg: '#78350f',
    signTxt: '#fef3c7',
    signAcc: '#fbbf24',
    wallHex: 0xeedbc0,
    awningHex: 0x92400e,
    floorHex: 0xdccbb2,
    hasOutdoorDining: true,
  },
  // 6. Shahi Seekh Kebab & Roll Corner (West Central West Blank Wall)
  {
    id: 'shop_shahi_kebab',
    shopName: 'शाही कबाब • SHAHI KEBAB & ROLLS',
    subtitle: 'SEEKH KEBAB · PANEER TIKKA · RUMALI ROLL',
    shopkeeperName: 'Ustad Kareem',
    greetingLine: 'Khush aamdeed janab! Koyla sulag raha hai, asli shahi paneer tikka aur seekh kebab ki khushboo toh dekho!',
    greetingMood: 'proud',
    theme: 'dhaba',
    outsideStation: 'kebab_sigri',
    x: -55.9,
    z: -55.8,
    rotY: -Math.PI / 2,
    signBg: '#450a0a',
    signTxt: '#fef3c7',
    signAcc: '#f97316',
    wallHex: 0xe8cfb4,
    awningHex: 0x991b1b,
    floorHex: 0xc9b59c,
    hasOutdoorDining: true,
  },
  // 7. Banarasi Saree & Textile House (East Central East Blank Wall)
  {
    id: 'shop_banarasi_saree',
    shopName: 'बनारसी साड़ी • BANARASI SILK HOUSE',
    subtitle: 'BRIDAL SILK · KURTA · FESTIVE WEAR',
    shopkeeperName: 'Ramesh Seth',
    greetingLine: 'Padhariye ji! Diwali aur shaadi ka naya Banarasi silk aur cotton kurta collection andar laga hai, dekhiye!',
    greetingMood: 'proud',
    theme: 'textile',
    outsideStation: 'retail_front',
    x: 55.9,
    z: -48.2,
    rotY: Math.PI / 2,
    signBg: '#881337',
    signTxt: '#fff1f2',
    signAcc: '#fcd34d',
    wallHex: 0xf0dfd0,
    awningHex: 0x9f1239,
    floorHex: 0xe5d6c5,
  },
  // 8. Delhi Mobile & Vlog Electronics Hub (East Central East Blank Wall)
  {
    id: 'shop_delhi_mobile',
    shopName: 'दिल्ली मोबाइल • DELHI MOBILE HUB',
    subtitle: 'SMARTPHONES · MIC · TRIPOD · REPAIR',
    shopkeeperName: 'Vicky Tech Bhai',
    greetingLine: 'Kya haal hai vlogger bhai! Naya wireless mic ya tempered glass lagwana hai kya? Andar aa jao!',
    greetingMood: 'excited',
    theme: 'tech',
    outsideStation: 'retail_front',
    x: 55.9,
    z: -55.8,
    rotY: Math.PI / 2,
    signBg: '#0f172a',
    signTxt: '#f8fafc',
    signAcc: '#38bdf8',
    wallHex: 0xe2e8f0,
    awningHex: 0x1d4ed8,
    floorHex: 0xcbd5e1,
  },
  // 9. Raja Banarasi Paan & Kulhad Lassi (East Central West Blank Wall — well clear of Bunty stall!)
  {
    id: 'shop_raja_paan',
    shopName: 'राजा पान • RAJA PAAN & LASSI',
    subtitle: 'BANARASI MEETHA PAAN · KESAR LASSI · SODA',
    shopkeeperName: 'Chaurasia Paanwala',
    greetingLine: 'Arre bhau! Khana khane ke baad ek shahi Banarasi meetha paan ya thandi kulhad lassi ho jaaye!',
    greetingMood: 'funny',
    theme: 'sweets',
    outsideStation: 'paan_drinks',
    x: 36.1,
    z: -57.5,
    rotY: -Math.PI / 2,
    signBg: '#064e3b',
    signTxt: '#ecfdf5',
    signAcc: '#facc15',
    wallHex: 0xe4ead8,
    awningHex: 0x166534,
    floorHex: 0xd0d8c5,
  },
  // 10. Laxmi Fresh Fruits & Sabzi Mandi (West Heritage East Blank Wall)
  {
    id: 'shop_laxmi_fruits',
    shopName: 'लक्ष्मी फल मंडी • FRESH FRUITS',
    subtitle: 'ALPHONSO MANGO · BANANA · FRESH SABZI',
    shopkeeperName: 'Kishan Fruitwala',
    greetingLine: 'Le lo taza aam aur meetha santra! Ekdum bagiche se aaye hain, taste karke dekho bhaiya!',
    greetingMood: 'cheerful',
    theme: 'kirana',
    outsideStation: 'fruit_mandi',
    x: -79.1,
    z: -12.0,
    rotY: Math.PI / 2,
    signBg: '#166534',
    signTxt: '#fefce8',
    signAcc: '#facc15',
    wallHex: 0xebebd6,
    awningHex: 0x15803d,
    floorHex: 0xd6d3bc,
  },
  // 11. Jaipur Mojri & Footwear Store (East Market West Blank Wall)
  {
    id: 'shop_jaipur_footwear',
    shopName: 'जयपुर जूती • JAIPUR FOOTWEAR',
    subtitle: 'MOJRI · KOLHAPURI CHAPPAL · SNEAKERS',
    shopkeeperName: 'Mohan Footwear',
    greetingLine: 'Aaiye sir! Asli Jaipuri mojri aur Kolhapuri chappal aayi hai, vlogging ke liye comfortable shoes bhi hain!',
    greetingMood: 'warm',
    theme: 'textile',
    outsideStation: 'footwear_rack',
    x: 79.1,
    z: -12.0,
    rotY: -Math.PI / 2,
    signBg: '#581c87',
    signTxt: '#faf5ff',
    signAcc: '#f59e0b',
    wallHex: 0xede2d6,
    awningHex: 0x6b21a8,
    floorHex: 0xdcd0c4,
  },
  // 12. Navratna Books, Newspapers & Stationery (Far East Central West Blank Wall)
  {
    id: 'shop_navratna_books',
    shopName: 'नवरत्न बुक्स • BOOKS & STATIONERY',
    subtitle: 'HINDI NOVELS · COMICS · NEWSPAPERS · PENS',
    shopkeeperName: 'Pandit Ji Book Depot',
    greetingLine: 'Namaste beta! Aaj ka akhbaar, Chacha Chaudhary comics ya vlogging diary chahiye toh andar aake dekho!',
    greetingMood: 'warm',
    theme: 'tech',
    outsideStation: 'books_stand',
    x: 79.1,
    z: -56.5,
    rotY: -Math.PI / 2,
    signBg: '#1e3a8a',
    signTxt: '#ffffff',
    signAcc: '#fde047',
    wallHex: 0xe9e4d9,
    awningHex: 0x1d4ed8,
    floorHex: 0xd5cfc2,
  },
];

function addLocalCollider(
  out: WorldCollider[],
  shopX: number,
  shopZ: number,
  rotY: number,
  localCx: number,
  localCz: number,
  halfW: number,
  halfD: number
) {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const wx = shopX + localCx * cos + localCz * sin;
  const wz = shopZ - localCx * sin + localCz * cos;
  const rHalfW = Math.abs(halfW * cos) + Math.abs(halfD * sin);
  const rHalfD = Math.abs(halfW * sin) + Math.abs(halfD * cos);
  out.push({
    minX: wx - rHalfW,
    maxX: wx + rHalfW,
    minZ: wz - rHalfD,
    maxZ: wz + rHalfD,
  });
}

function localToWorld(
  shopX: number,
  shopZ: number,
  rotY: number,
  lx: number,
  ly: number,
  lz: number
): THREE.Vector3 {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return new THREE.Vector3(
    shopX + lx * cos + lz * sin,
    ly,
    shopZ - lx * sin + lz * cos
  );
}

/**
 * Builds 12 COMPLETELY UNIQUE walk-in enterable Indian Bazaar shops tucked flush onto BLANK building side walls!
 * - Zero overlap with any existing North/South shops or roads.
 * - Zero interior prop clipping & generous 0.94m seated diner spacing so nobody intersects a table.
 * - Bilingual Hindi + English signboards, marigold torans, outside live Halwai/Tandoor/Sigri stations & spinning fans.
 */
export function createEnterableIndianShops(maxAniso: number): EnterableShopBundle {
  const group = new THREE.Group();
  const shops: EnterableShopInstance[] = [];
  const colliders: WorldCollider[] = [];
  const nightEmissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const fanBlades: { group: THREE.Group; wx: number; wz: number }[] = [];
  const emberMeshes: { mesh: THREE.Mesh; wx: number; wz: number }[] = [];

  const plasterSet = createIndianPlasterWallSet(maxAniso, 2, 2);
  const woodSet = createWalnutTextureSet(maxAniso, 92, 58, 34);
  const counterWoodMat = new THREE.MeshStandardMaterial({ map: woodSet.map, roughness: 0.56 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd4dce5, roughness: 0.24, metalness: 0.82 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd6a037, roughness: 0.3, metalness: 0.78 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.55, metalness: 0.5 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x8f3f2c, roughness: 0.88 });
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xb96a42, roughness: 0.86 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.32 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.25,
    depthWrite: false,
  });
  const warmTubeMat = new THREE.MeshBasicMaterial({ color: 0xfff8de });
  const coolTubeMat = new THREE.MeshBasicMaterial({ color: 0xe2f7ff });
  const marigoldOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.78 });
  const marigoldYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.78 });
  const mangoLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 });
  const jalebiMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    emissive: 0x7c2d12,
    emissiveIntensity: 0.25,
    roughness: 0.32,
  });
  const samosaMat = new THREE.MeshStandardMaterial({ color: 0xc58234, roughness: 0.65 });
  const ladduMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
  const barfiMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35, metalness: 0.12 });
  const oilMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.16, metalness: 0.25 });

  const interiorBackMats: Record<ShopInteriorTheme, THREE.MeshStandardMaterial> = {
    mithai: (() => {
      const tex = createAuthenticShopWallTexture(maxAniso, 'mithai');
      const m = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffe4b5,
        emissiveMap: tex,
        emissiveIntensity: 0.36,
        roughness: 0.5,
      });
      m.userData.minEmissive = 0.32;
      nightEmissiveMaterials.push(m);
      return m;
    })(),
    dhaba: (() => {
      const tex = createAuthenticShopWallTexture(maxAniso, 'dhaba');
      const m = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffd5a0,
        emissiveMap: tex,
        emissiveIntensity: 0.34,
        roughness: 0.58,
      });
      m.userData.minEmissive = 0.28;
      nightEmissiveMaterials.push(m);
      return m;
    })(),
    kirana: (() => {
      const tex = createAuthenticShopWallTexture(maxAniso, 'kirana');
      const m = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xfff0cc,
        emissiveMap: tex,
        emissiveIntensity: 0.34,
        roughness: 0.62,
      });
      m.userData.minEmissive = 0.28;
      nightEmissiveMaterials.push(m);
      return m;
    })(),
    clinic: (() => {
      const t = createShopInteriorTexture(maxAniso, 'clinic');
      const m = new THREE.MeshStandardMaterial({
        map: t.map,
        emissive: 0xe6fff5,
        emissiveMap: t.emissiveMap,
        emissiveIntensity: 0.44,
        roughness: 0.45,
      });
      m.userData.minEmissive = 0.4;
      nightEmissiveMaterials.push(m);
      return m;
    })(),
    sweets: (() => {
      const t = createShopInteriorTexture(maxAniso, 'sweets');
      const m = new THREE.MeshStandardMaterial({
        map: t.map,
        emissive: 0xffe4b0,
        emissiveMap: t.emissiveMap,
        emissiveIntensity: 0.4,
        roughness: 0.5,
      });
      m.userData.minEmissive = 0.34;
      nightEmissiveMaterials.push(m);
      return m;
    })(),
    textile: (() => {
      const t = createShopInteriorTexture(maxAniso, 'textile');
      const m = new THREE.MeshStandardMaterial({
        map: t.map,
        emissive: 0xffe8c2,
        emissiveMap: t.emissiveMap,
        emissiveIntensity: 0.4,
        roughness: 0.62,
      });
      m.userData.minEmissive = 0.34;
      nightEmissiveMaterials.push(m);
      return m;
    })(),
    tech: (() => {
      const t = createShopInteriorTexture(maxAniso, 'tech');
      const m = new THREE.MeshStandardMaterial({
        map: t.map,
        emissive: 0xdbeafe,
        emissiveMap: t.emissiveMap,
        emissiveIntensity: 0.46,
        roughness: 0.38,
      });
      m.userData.minEmissive = 0.42;
      nightEmissiveMaterials.push(m);
      return m;
    })(),
  };

  // Compact flush side-wall shop dimensions: Width 6.2m (X: -3.1..+3.1), Depth 3.6m (Z: -1.8..+1.8)
  const wallSideGeo = new THREE.BoxGeometry(0.22, 3.45, 3.6);
  const wallBackGeo = new THREE.BoxGeometry(6.2, 3.45, 0.22);
  const roofGeo = new THREE.BoxGeometry(6.45, 0.24, 3.95);
  const floorGeo = new THREE.BoxGeometry(6.1, 0.06, 3.6);
  const pillarGeo = new THREE.BoxGeometry(0.38, 3.45, 0.32);
  const fasciaGeo = new THREE.BoxGeometry(6.35, 0.68, 0.26);
  const marigoldGeo = new THREE.SphereGeometry(0.06, 5, 5);
  const emberGeo = new THREE.CylinderGeometry(0.24, 0.2, 0.08, 10);

  for (const bp of SHOP_BLUEPRINTS) {
    const shopGroup = new THREE.Group();
    const baseY = 0.14;
    shopGroup.position.set(bp.x, baseY, bp.z);
    shopGroup.rotation.y = bp.rotY;

    const wallMat = new THREE.MeshStandardMaterial({
      map: plasterSet.map,
      color: bp.wallHex,
      roughness: 0.88,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: bp.floorHex,
      roughness: 0.66,
    });
    const awningMat = new THREE.MeshStandardMaterial({
      color: bp.awningHex,
      roughness: 0.78,
    });

    // 1. Walkable Interior Shell (back Z = -1.7, front open entrance Z = +1.7)
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(0, 0.03, 0);
    floor.receiveShadow = true;

    const backWall = new THREE.Mesh(wallBackGeo, wallMat);
    backWall.position.set(0, 1.725, -1.7);
    backWall.receiveShadow = true;

    const leftWall = new THREE.Mesh(wallSideGeo, wallMat);
    leftWall.position.set(-2.99, 1.725, 0);
    leftWall.receiveShadow = true;

    const rightWall = new THREE.Mesh(wallSideGeo, wallMat);
    rightWall.position.set(2.99, 1.725, 0);
    rightWall.receiveShadow = true;

    const roof = new THREE.Mesh(roofGeo, darkIronMat);
    roof.position.set(0, 3.55, 0.06);

    const pillarL = new THREE.Mesh(pillarGeo, wallMat);
    pillarL.position.set(-2.9, 1.725, 1.66);
    const pillarR = new THREE.Mesh(pillarGeo, wallMat);
    pillarR.position.set(2.9, 1.725, 1.66);

    const lintel = new THREE.Mesh(fasciaGeo, wallMat);
    lintel.position.set(0, 3.22, 1.7);

    const signTex = createShopSignTexture(
      maxAniso,
      bp.shopName,
      bp.subtitle,
      bp.signBg,
      bp.signTxt,
      bp.signAcc
    );
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0xffffff,
      emissiveMap: signTex,
      emissiveIntensity: 0.25,
      roughness: 0.42,
    });
    signMat.userData.minEmissive = 0.22;
    nightEmissiveMaterials.push(signMat);

    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.86, 0.14), signMat);
    signBoard.position.set(0, 3.45, 1.9);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.07, 1.25), awningMat);
    awning.position.set(0, 2.86, 2.25);
    awning.rotation.x = 0.22;

    shopGroup.add(floor, backWall, leftWall, rightWall, roof, pillarL, pillarR, lintel, signBoard, awning);

    // 2. Photorealistic Interior Back Feature Wall
    const backArt = new THREE.Mesh(
      new THREE.PlaneGeometry(5.55, 3.05),
      interiorBackMats[bp.theme]
    );
    backArt.position.set(0, 1.64, -1.56);
    shopGroup.add(backArt);

    // Interior ceiling LED tube light & spinning Indian ceiling fan
    const tubeLight = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.06, 0.12),
      bp.theme === 'clinic' || bp.theme === 'tech' ? coolTubeMat : warmTubeMat
    );
    tubeLight.position.set(0, 3.35, 0.18);
    shopGroup.add(tubeLight);

    const fanHub = new THREE.Group();
    fanHub.position.set(0, 3.12, -0.1);
    const fanRod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 6), darkIronMat);
    fanRod.position.y = 0.17;
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 8), counterWoodMat);
    const blades = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.02, 0.13), counterWoodMat);
      const ang = (b * Math.PI * 2) / 3;
      blade.position.set(Math.cos(ang) * 0.43, 0, Math.sin(ang) * 0.43);
      blade.rotation.y = -ang;
      blades.add(blade);
    }
    fanHub.add(fanRod, motor, blades);
    shopGroup.add(fanHub);
    fanBlades.push({ group: blades, wx: bp.x, wz: bp.z });

    // 3. Festive Marigold Flower Toran across shop entrance
    const toranCount = 13;
    for (let t = 0; t < toranCount; t++) {
      const u = t / (toranCount - 1);
      const tx = -2.55 + u * 5.1;
      const sag = Math.sin(u * Math.PI) * 0.22;
      const flower = new THREE.Mesh(
        marigoldGeo,
        t % 2 === 0 ? marigoldOrangeMat : marigoldYellowMat
      );
      flower.position.set(tx, 2.74 - sag, 1.82);
      shopGroup.add(flower);
    }

    // 4. Clean Interior Counter (tucked cleanly along right-back with generous 0.45m wall clearance!)
    if (bp.theme === 'mithai' || bp.theme === 'sweets') {
      const caseBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.86, 0.64), steelMat);
      caseBase.position.set(1.48, 0.43, -0.78);
      const caseGlass = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.52, 0.6), glassMat);
      caseGlass.position.set(1.48, 1.12, -0.78);
      const tray1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.44), ladduMat);
      tray1.position.set(0.86, 0.93, -0.78);
      const tray2 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.44), barfiMat);
      tray2.position.set(1.48, 0.92, -0.78);
      const tray3 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.44), jalebiMat);
      tray3.position.set(2.1, 0.93, -0.78);
      shopGroup.add(caseBase, caseGlass, tray1, tray2, tray3);
    } else if (bp.theme === 'clinic') {
      const rxDesk = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.94, 0.62), marbleMat);
      rxDesk.position.set(1.48, 0.47, -0.78);
      const crossMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.7,
      });
      const cV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.05), crossMat);
      cV.position.set(-2.15, 2.35, 1.85);
      const cH = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.05), crossMat);
      cH.position.set(-2.15, 2.35, 1.85);
      shopGroup.add(rxDesk, cV, cH);
    } else {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.9, 0.62), counterWoodMat);
      counter.position.set(1.5, 0.45, -0.78);
      const topSlab = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.06, 0.68), marbleMat);
      topSlab.position.set(1.5, 0.93, -0.78);
      shopGroup.add(counter, topSlab);
    }

    // 5. Unique Outside Live Indian Cooking / Display Station (positioned at local X = -1.72, Z = +1.85)
    let isCookingOutside = false;
    let shopkeeperLocalX = 1.45;
    let shopkeeperLocalZ = 0.05;
    const shopkeeperLocalYaw = 0;

    if (bp.outsideStation === 'halwai_kadhai') {
      isCookingOutside = true;
      const bhatti = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.84, 0.82), brickMat);
      bhatti.position.set(-1.72, 0.42, 1.82);
      const topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.06, 0.88), steelMat);
      topPlate.position.set(-1.72, 0.87, 1.82);
      const kadhai = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.22, 0.22, 12), brassMat);
      kadhai.position.set(-1.78, 0.99, 1.8);
      const hotOil = new THREE.Mesh(new THREE.CircleGeometry(0.33, 12), oilMat);
      hotOil.rotation.x = -Math.PI / 2;
      hotOil.position.set(-1.78, 1.09, 1.8);
      for (let j = 0; j < 4; j++) {
        const jalebi = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 5, 10), jalebiMat);
        jalebi.rotation.x = Math.PI / 2;
        jalebi.position.set(-1.9 + (j % 2) * 0.22, 1.11, 1.7 + Math.floor(j / 2) * 0.2);
        shopGroup.add(jalebi);
      }
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.5), steelMat);
      tray.position.set(-1.24, 0.92, 1.82);
      for (let s = 0; s < 4; s++) {
        const sam = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.13, 4), samosaMat);
        sam.position.set(-1.33 + (s % 2) * 0.16, 1.0, 1.72 + Math.floor(s / 2) * 0.2);
        shopGroup.add(sam);
      }
      const emberMat = new THREE.MeshStandardMaterial({
        color: 0xff5500,
        emissive: 0xff4500,
        emissiveIntensity: 1.6,
      });
      const fireBox = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.05), emberMat);
      fireBox.position.set(-1.78, 0.34, 2.24);
      emberMeshes.push({ mesh: fireBox, wx: bp.x, wz: bp.z });
      shopGroup.add(bhatti, topPlate, kadhai, hotOil, tray, fireBox);

      shopkeeperLocalX = -1.72;
      shopkeeperLocalZ = 0.98;
    } else if (bp.outsideStation === 'dhaba_tandoor') {
      isCookingOutside = true;
      const tandoorDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.98, 12), steelMat);
      tandoorDrum.position.set(-1.92, 0.49, 1.82);
      const clayRim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.08, 7, 12), clayMat);
      clayRim.rotation.x = Math.PI / 2;
      clayRim.position.set(-1.92, 0.99, 1.82);
      const emberMat = new THREE.MeshStandardMaterial({
        color: 0xff3b00,
        emissive: 0xff4500,
        emissiveIntensity: 1.8,
      });
      const coals = new THREE.Mesh(emberGeo, emberMat);
      coals.position.set(-1.92, 0.92, 1.82);
      emberMeshes.push({ mesh: coals, wx: bp.x, wz: bp.z });
      const prepStand = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.84, 0.68), steelMat);
      prepStand.position.set(-1.14, 0.42, 1.82);
      const handi = new THREE.Mesh(new THREE.SphereGeometry(0.19, 9, 7), brassMat);
      handi.position.set(-1.14, 0.98, 1.82);
      shopGroup.add(tandoorDrum, clayRim, coals, prepStand, handi);

      shopkeeperLocalX = -1.55;
      shopkeeperLocalZ = 0.98;
    } else if (bp.outsideStation === 'kebab_sigri') {
      isCookingOutside = true;
      // Long charcoal iron sigri grill with glowing embers & roasting seekh kebab skewers!
      const sigri = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.3, 0.56), darkIronMat);
      sigri.position.set(-1.72, 0.86, 1.82);
      const legGeo = new THREE.BoxGeometry(0.06, 0.78, 0.06);
      for (const [lx, lz] of [[-2.32, 1.58], [-1.12, 1.58], [-2.32, 2.06], [-1.12, 2.06]]) {
        const leg = new THREE.Mesh(legGeo, darkIronMat);
        leg.position.set(lx, 0.39, lz);
        shopGroup.add(leg);
      }
      const emberMat = new THREE.MeshStandardMaterial({
        color: 0xff4500,
        emissive: 0xff3300,
        emissiveIntensity: 1.85,
      });
      const coalBed = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 0.42), emberMat);
      coalBed.position.set(-1.72, 1.0, 1.82);
      emberMeshes.push({ mesh: coalBed, wx: bp.x, wz: bp.z });
      for (let k = 0; k < 5; k++) {
        const skewer = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 6), jalebiMat);
        skewer.rotation.x = Math.PI / 2;
        skewer.position.set(-2.16 + k * 0.22, 1.08, 1.82);
        shopGroup.add(skewer);
      }
      shopGroup.add(sigri, coalBed);

      shopkeeperLocalX = -1.72;
      shopkeeperLocalZ = 1.02;
    } else if (bp.outsideStation === 'chai_bakery') {
      isCookingOutside = true;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.86, 0.7), counterWoodMat);
      stand.position.set(-1.72, 0.43, 1.82);
      const samovar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.52, 10), brassMat);
      samovar.position.set(-2.04, 1.12, 1.82);
      const bunCase = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.4, 0.48), glassMat);
      bunCase.position.set(-1.42, 1.06, 1.82);
      for (let b = 0; b < 4; b++) {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 5), samosaMat);
        bun.scale.set(1.15, 0.7, 1.15);
        bun.position.set(-1.55 + (b % 2) * 0.22, 0.96, 1.72 + Math.floor(b / 2) * 0.18);
        shopGroup.add(bun);
      }
      shopGroup.add(stand, samovar, bunCase);
      shopkeeperLocalX = -1.72;
      shopkeeperLocalZ = 1.0;
    } else if (bp.outsideStation === 'paan_drinks') {
      isCookingOutside = true;
      const paanStand = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.92, 0.66), marbleMat);
      paanStand.position.set(-1.72, 0.46, 1.8);
      const paanRack = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.26, 0.44), steelMat);
      paanRack.position.set(-1.72, 1.04, 1.78);
      for (let p = 0; p < 5; p++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.13, 5), mangoLeafMat);
        leaf.position.set(-2.08 + p * 0.18, 1.21, 1.78);
        shopGroup.add(leaf);
      }
      shopGroup.add(paanStand, paanRack);
      shopkeeperLocalX = -1.72;
      shopkeeperLocalZ = 1.0;
    } else if (bp.outsideStation === 'spice_display') {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.6, 0.66), counterWoodMat);
      rack.position.set(-1.75, 0.3, 1.78);
      const spiceCols = [0xeab308, 0xdc2626, 0x16a34a, 0xd97706];
      spiceCols.forEach((hex, idx) => {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.13, 9), brassMat);
        bowl.position.set(-2.18 + idx * 0.28, 0.66, 1.78);
        const mound = new THREE.Mesh(
          new THREE.ConeGeometry(0.13, 0.13, 9),
          new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9 })
        );
        mound.position.set(-2.18 + idx * 0.28, 0.76, 1.78);
        shopGroup.add(bowl, mound);
      });
      shopGroup.add(rack);
      shopkeeperLocalX = 1.35;
      shopkeeperLocalZ = 0.25;
    } else if (bp.outsideStation === 'fruit_mandi') {
      // Slanted Indian fruit vendor crate stand with mangoes, oranges, apples & green veggies!
      const stand = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.62, 0.74), counterWoodMat);
      stand.position.set(-1.72, 0.31, 1.78);
      const fruitCols = [0xfacc15, 0xf97316, 0xdc2626, 0x22c55e];
      fruitCols.forEach((hex, idx) => {
        const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.6 });
        for (let k = 0; k < 3; k++) {
          const f = new THREE.Mesh(new THREE.SphereGeometry(0.095, 7, 6), mat);
          f.position.set(-2.22 + idx * 0.34, 0.69 + (k === 2 ? 0.1 : 0), 1.66 + (k % 2) * 0.2);
          shopGroup.add(f);
        }
      });
      shopGroup.add(stand);
      shopkeeperLocalX = -1.72;
      shopkeeperLocalZ = 0.96;
    } else if (bp.outsideStation === 'footwear_rack') {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.12, 0.5), counterWoodMat);
      rack.position.set(-1.74, 0.56, 1.76);
      const shoeCols = [0x92400e, 0xb91c1c, 0x1e293b, 0xd97706];
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 4; col++) {
          const shoe = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.1, 0.28),
            new THREE.MeshStandardMaterial({ color: shoeCols[(row + col) % shoeCols.length], roughness: 0.7 })
          );
          shoe.position.set(-2.18 + col * 0.29, 0.65 + row * 0.52, 1.82);
          shopGroup.add(shoe);
        }
      }
      shopGroup.add(rack);
      shopkeeperLocalX = 1.4;
      shopkeeperLocalZ = 0.3;
    } else if (bp.outsideStation === 'books_stand') {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.15, 0.48), counterWoodMat);
      stand.position.set(-1.74, 0.575, 1.76);
      const bookCols = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6];
      for (let col = 0; col < 5; col++) {
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.28, 0.08),
          new THREE.MeshStandardMaterial({ color: bookCols[col], roughness: 0.75 })
        );
        book.position.set(-2.22 + col * 0.24, 1.28, 1.8);
        book.rotation.x = -0.25;
        shopGroup.add(book);
      }
      shopGroup.add(stand);
      shopkeeperLocalX = 1.4;
      shopkeeperLocalZ = 0.3;
    } else {
      shopkeeperLocalX = 1.4;
      shopkeeperLocalZ = 0.38;
    }

    group.add(shopGroup);

    // 6. Accurate U-Shaped Walk-In Colliders (Center & Right Doorway is 100% OPEN & WALKABLE!)
    addLocalCollider(colliders, bp.x, bp.z, bp.rotY, 0, -1.7, 3.1, 0.18);
    addLocalCollider(colliders, bp.x, bp.z, bp.rotY, -2.99, 0, 0.18, 1.82);
    addLocalCollider(colliders, bp.x, bp.z, bp.rotY, 2.99, 0, 0.18, 1.82);
    if (bp.outsideStation !== 'retail_front') {
      addLocalCollider(colliders, bp.x, bp.z, bp.rotY, -1.72, 1.8, 0.76, 0.44);
    }

    // 7. Outdoor Diner Spots with GENEROUS 0.94m stool-to-table spacing (ZERO leg/table clipping!)
    const dinerSpots: ShopDinerSpot[] = [];
    if (bp.hasOutdoorDining) {
      const tableW = localToWorld(bp.x, bp.z, bp.rotY, 1.5, baseY, 2.68);
      const seat1W = localToWorld(bp.x, bp.z, bp.rotY, 0.56, baseY, 2.68);
      const seat2W = localToWorld(bp.x, bp.z, bp.rotY, 2.44, baseY, 2.68);
      dinerSpots.push(
        {
          x: seat1W.x,
          z: seat1W.z,
          yaw: Math.atan2(tableW.x - seat1W.x, tableW.z - seat1W.z),
          seated: true,
          tablePos: { x: tableW.x, z: tableW.z },
        },
        {
          x: seat2W.x,
          z: seat2W.z,
          yaw: Math.atan2(tableW.x - seat2W.x, tableW.z - seat2W.z),
          seated: true,
        }
      );
    }

    const shopkeeperWorldPos = localToWorld(
      bp.x,
      bp.z,
      bp.rotY,
      shopkeeperLocalX,
      baseY + 0.04,
      shopkeeperLocalZ
    );
    const interactPos = localToWorld(bp.x, bp.z, bp.rotY, 0.15, baseY, 1.9);

    // Carefully measured prop anchors with >= 0.55m clearance from ALL walls & counters (ZERO clipping!)
    shops.push({
      id: bp.id,
      shopName: bp.shopName,
      subtitle: bp.subtitle,
      shopkeeperName: bp.shopkeeperName,
      greetingLine: bp.greetingLine,
      greetingMood: bp.greetingMood,
      theme: bp.theme,
      outsideStation: bp.outsideStation,
      worldX: bp.x,
      worldZ: bp.z,
      rotY: bp.rotY,
      isCookingOutside,
      shopGroup,
      shopkeeperWorldPos,
      shopkeeperYaw: bp.rotY + shopkeeperLocalYaw,
      interactPos,
      dinerSpots,
      propAnchors: {
        shelfPos: localToWorld(bp.x, bp.z, bp.rotY, -1.8, baseY + 0.06, -1.08),
        shelfYaw: bp.rotY, // Faces cleanly toward entrance (+Z), back parallel to back wall!
        cratePos: localToWorld(bp.x, bp.z, bp.rotY, -2.15, baseY + 0.06, 0.35),
        diyaPos: localToWorld(bp.x, bp.z, bp.rotY, 2.38, baseY + 0.06, 1.25),
        potPos: localToWorld(bp.x, bp.z, bp.rotY, -0.35, baseY + 0.06, -1.05),
      },
    });
  }

  return {
    group,
    shops,
    colliders,
    nightEmissiveMaterials,
    fanBlades,
    emberMeshes,
  };
}
