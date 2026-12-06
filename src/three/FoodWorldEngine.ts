import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FOOD_OFFERS } from '../data/gameData';
import { FoodOffer } from '../types/game';
import {
  CarRig,
  createDrivableCar,
  createFullHomeCompound,
  FullHomeBundle,
  WorldCollider,
} from './houseAndCar';
import {
  CITY_LAYOUT,
  CITY_MAP_BUILDINGS,
  computeRoadRoute,
  createIndianOpenWorldCity,
  IndianCityBundle,
} from './indianCity';
import {
  createAutoRickshaw,
  createFoodStall,
  createScootyMesh,
  createStreetNpc,
  createVloggerCharacter,
  StallInstance,
  VloggerRig,
} from './models';
import { createContactShadowTexture } from './textures';
import { sound } from '../utils/sound';
import {
  createGlbHuman,
  createGlbProp,
  createGlbTree,
  createGlbVehicle,
  HumanGlbKey,
  loadGlbWorldPack,
  PropGlbKey,
  SkeletalHumanHandle,
  TreeGlbKey,
  VehicleGlbKey,
} from './glbAssets';
import {
  createEnterableIndianShops,
  EnterableShopBundle,
  EnterableShopInstance,
} from './enterableShops';

export { CITY_LAYOUT, CITY_MAP_BUILDINGS, computeRoadRoute };

export type CameraMode = 'FIRST_PERSON' | 'CHASE' | 'SHOOT' | 'HOME_DESK';
export type ShootCameraShot = 'INTRO' | 'FOOD_CLOSEUP' | 'REACTION' | 'MEME_ZOOM';
export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH';
export type LookSensitivity = 'LOW' | 'NORMAL' | 'FAST';
export type TimePhase = 'MORNING' | 'DAY' | 'EVENING' | 'NIGHT';

export interface ProximityPrompt {
  kind:
    | 'DESK'
    | 'BED'
    | 'FRIDGE'
    | 'WARDROBE'
    | 'GATE'
    | 'FRONT_DOOR'
    | 'BEDROOM_DOOR'
    | 'BACK_GATE'
    | 'CAR_ENTER'
    | 'STALL'
    | 'SHOPKEEPER';
  label: string;
  sublabel: string;
  offer?: FoodOffer;
  locked?: boolean;
  gateOpen?: boolean;
  isOpen?: boolean;
  shopId?: string;
  shopName?: string;
  shopkeeperName?: string;
  greetingLine?: string;
  greetingMood?: string;
}

export interface MapTelemetry {
  x: number;
  z: number;
  heading: number; // radians, 0 = North (-Z), +PI/2 = West (-X)
  carX: number;
  carZ: number;
  isDriving: boolean;
  headlightsOn: boolean;
  speedKmh: number;
  district: string;
  inHouse: boolean;
  formattedTime: string;
  timePhase: TimePhase;
  timeHours: number;
}

export interface WorldCallbacks {
  onProximityChange: (prompt: ProximityPrompt | null) => void;
  onTelemetry: (data: MapTelemetry) => void;
  onDrivingChange: (driving: boolean) => void;
  onWebGLContextLost: (lost: boolean) => void;
  onLoadProgress?: (pct: number, statusText: string) => void;
  onWorldReady?: () => void;
}

const _moveDir = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3();
const _camFwd = new THREE.Vector3();
const _yAxis = new THREE.Vector3(0, 1, 0);
const _skyColor = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGround = new THREE.Color();
const _sunColor = new THREE.Color();

const EYE_HEIGHT = 1.68; // Adjusted cleanly for raised villa plinth floor (Y=0.15)
const HOURS_PER_SECOND = 24 / 1200; // Calm realistic pacing: 1 full 24-hour day = 20 real minutes

interface SkyKeyframe {
  hour: number;
  zenith: number;
  mid: number;
  horizon: number;
  ground: number;
  fog: number;
  hemiSky: number;
  hemiGround: number;
  sunColor: number;
  sunDisc: number;
  sunInt: number;
  hemiInt: number;
  envInt: number;
  exposure: number;
  starAlpha: number;
}

// Smooth 24-hour Indian atmospheric keyframes (bright, vibrant dusk & well-lit clear Indian nights!)
const SKY_KEYFRAMES: SkyKeyframe[] = [
  { hour: 0.0, zenith: 0x0e1833, mid: 0x1a2a4c, horizon: 0x2d3f66, ground: 0x1d2336, fog: 0x1e2942, hemiSky: 0x7c9ad4, hemiGround: 0x453d34, sunColor: 0xbcd2f7, sunDisc: 0xffe4b5, sunInt: 1.18, hemiInt: 0.94, envInt: 0.64, exposure: 1.16, starAlpha: 0.85 },
  { hour: 4.8, zenith: 0x131e3b, mid: 0x223257, horizon: 0x37476e, ground: 0x22283a, fog: 0x25304a, hemiSky: 0x8aa4d6, hemiGround: 0x4a4036, sunColor: 0xc6d6f5, sunDisc: 0xffc88a, sunInt: 1.24, hemiInt: 0.96, envInt: 0.66, exposure: 1.15, starAlpha: 0.55 },
  { hour: 6.1, zenith: 0x1d3b70, mid: 0x5c7fa8, horizon: 0xe69f73, ground: 0x3c414f, fog: 0x94796e, hemiSky: 0xf9d8b6, hemiGround: 0x4a3d33, sunColor: 0xffb36b, sunDisc: 0xffcc80, sunInt: 1.75, hemiInt: 0.86, envInt: 0.56, exposure: 1.08, starAlpha: 0.08 },
  { hour: 8.2, zenith: 0x2266b8, mid: 0x62a4e0, horizon: 0xc2e2f8, ground: 0x647482, fog: 0x89bce6, hemiSky: 0xd8f0ff, hemiGround: 0x665a4d, sunColor: 0xfff2d6, sunDisc: 0xfff9e2, sunInt: 2.38, hemiInt: 0.92, envInt: 0.64, exposure: 1.07, starAlpha: 0.0 },
  { hour: 12.5, zenith: 0x1b5eb0, mid: 0x559be0, horizon: 0xb8dcf5, ground: 0x5f6e7a, fog: 0x7db7e8, hemiSky: 0xddf2ff, hemiGround: 0x6e6051, sunColor: 0xfff8eb, sunDisc: 0xfffdf2, sunInt: 2.68, hemiInt: 0.98, envInt: 0.68, exposure: 1.08, starAlpha: 0.0 },
  { hour: 16.0, zenith: 0x2462ad, mid: 0x629ad4, horizon: 0xd9d8cb, ground: 0x615d5a, fog: 0x8db2d4, hemiSky: 0xe4ecfa, hemiGround: 0x665647, sunColor: 0xffe4b8, sunDisc: 0xffecc2, sunInt: 2.42, hemiInt: 0.92, envInt: 0.64, exposure: 1.07, starAlpha: 0.0 },
  { hour: 17.5, zenith: 0x284b82, mid: 0x6d759c, horizon: 0xe38f59, ground: 0x44393b, fog: 0xb87e66, hemiSky: 0xfde0b8, hemiGround: 0x584234, sunColor: 0xffaa5e, sunDisc: 0xffbe6b, sunInt: 1.98, hemiInt: 0.88, envInt: 0.6, exposure: 1.08, starAlpha: 0.0 },
  { hour: 18.6, zenith: 0x1d2b57, mid: 0x4e436e, horizon: 0xc96d4e, ground: 0x2f2b3b, fog: 0x6e4d58, hemiSky: 0xd9a89a, hemiGround: 0x473630, sunColor: 0xf5945c, sunDisc: 0xff8c42, sunInt: 1.42, hemiInt: 0.88, envInt: 0.58, exposure: 1.12, starAlpha: 0.18 },
  { hour: 19.7, zenith: 0x131e3d, mid: 0x243054, horizon: 0x3e4066, ground: 0x1e2436, fog: 0x252d47, hemiSky: 0x7e96cc, hemiGround: 0x423a32, sunColor: 0xb2c8f0, sunDisc: 0xff9e5e, sunInt: 1.22, hemiInt: 0.92, envInt: 0.62, exposure: 1.15, starAlpha: 0.65 },
  { hour: 21.2, zenith: 0x0f1936, mid: 0x1c2c4f, horizon: 0x2e4068, ground: 0x1d2336, fog: 0x1f2a44, hemiSky: 0x7e9bd4, hemiGround: 0x453d34, sunColor: 0xbcd2f7, sunDisc: 0xffe4b5, sunInt: 1.18, hemiInt: 0.94, envInt: 0.64, exposure: 1.16, starAlpha: 0.85 },
  { hour: 24.0, zenith: 0x0e1833, mid: 0x1a2a4c, horizon: 0x2d3f66, ground: 0x1d2336, fog: 0x1e2942, hemiSky: 0x7c9ad4, hemiGround: 0x453d34, sunColor: 0xbcd2f7, sunDisc: 0xffe4b5, sunInt: 1.18, hemiInt: 0.94, envInt: 0.64, exposure: 1.16, starAlpha: 0.85 },
];

const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _skyZenith = new THREE.Color();
const _skyMid = new THREE.Color();
const _skyHorizon = new THREE.Color();
const _skyGround = new THREE.Color();
const _sunDiscCol = new THREE.Color();

function sampleSkyAtmosphere(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  let k0 = SKY_KEYFRAMES[0];
  let k1 = SKY_KEYFRAMES[SKY_KEYFRAMES.length - 1];
  for (let i = 0; i < SKY_KEYFRAMES.length - 1; i++) {
    if (h >= SKY_KEYFRAMES[i].hour && h <= SKY_KEYFRAMES[i + 1].hour) {
      k0 = SKY_KEYFRAMES[i];
      k1 = SKY_KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, k1.hour - k0.hour);
  const rawT = THREE.MathUtils.clamp((h - k0.hour) / span, 0, 1);
  // Smoothstep easing prevents harsh linear slope kinks at keyframe boundaries!
  const t = rawT * rawT * (3 - 2 * rawT);

  const lerpHex = (out: THREE.Color, hex0: number, hex1: number) => {
    _cA.setHex(hex0);
    _cB.setHex(hex1);
    return out.copy(_cA).lerp(_cB, t);
  };

  lerpHex(_skyZenith, k0.zenith, k1.zenith);
  lerpHex(_skyMid, k0.mid, k1.mid);
  lerpHex(_skyHorizon, k0.horizon, k1.horizon);
  lerpHex(_skyGround, k0.ground, k1.ground);
  lerpHex(_skyColor, k0.fog, k1.fog);
  lerpHex(_hemiSky, k0.hemiSky, k1.hemiSky);
  lerpHex(_hemiGround, k0.hemiGround, k1.hemiGround);
  lerpHex(_sunColor, k0.sunColor, k1.sunColor);
  lerpHex(_sunDiscCol, k0.sunDisc, k1.sunDisc);

  return {
    sunInt: THREE.MathUtils.lerp(k0.sunInt, k1.sunInt, t),
    hemiInt: THREE.MathUtils.lerp(k0.hemiInt, k1.hemiInt, t),
    envInt: THREE.MathUtils.lerp(k0.envInt, k1.envInt, t),
    exposure: THREE.MathUtils.lerp(k0.exposure, k1.exposure, t),
    starAlpha: THREE.MathUtils.lerp(k0.starAlpha, k1.starAlpha, t),
  };
}

function formatGameClock(hoursFloat: number): string {
  const wrapped = ((hoursFloat % 24) + 24) % 24;
  const h24 = Math.floor(wrapped);
  const mins = Math.floor((wrapped - h24) * 60);
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${suffix}`;
}

function getTimePhase(h: number): TimePhase {
  if (h >= 5.5 && h < 11.0) return 'MORNING';
  if (h >= 11.0 && h < 16.75) return 'DAY';
  if (h >= 16.75 && h < 19.35) return 'EVENING';
  return 'NIGHT';
}

function getDistrictName(x: number, z: number): string {
  if (x >= -11.5 && x <= 7.5 && z >= 32.8 && z <= 43.2) {
    return x < -2 ? 'Villa Bedroom Studio' : 'Villa Lounge & Kitchen';
  }
  if (x >= -14.5 && x <= 12.5 && z > 43.2 && z <= 54.4) {
    return 'Villa #14 Backyard Patio';
  }
  if (x >= -14.5 && x <= 12.5 && z >= 13.8 && z <= 33.2) {
    return 'Villa #14 Garden';
  }
  if (z > 67) return 'South Green Park Villas';
  if (z > 54.4) return 'South Ring Avenue';
  if (z > -4) return 'Green Park Villa Colony';
  if (x >= -18 && x <= 18 && z >= -66 && z <= -38) return 'Central City Park';
  if (z <= -84) return 'Downtown IT & NH-44';
  if (x < -36) return 'West Heritage Bazaar';
  if (x > 36) return 'East Market Lane';
  return 'Midtown Bazaar Avenue';
}

export class FoodWorldEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Smart Thermal & Graphics Settings
  private quality: GraphicsQuality;
  private lookSensitivity: LookSensitivity = 'NORMAL';
  private tabHidden = false;
  private renderPaused = false;
  private lastRenderTime = 0;
  private lastTelemetryTime = 0;
  private lastShadowPos = new THREE.Vector2(999, 999);
  private lastShadowSunAngle = -99;
  private lastShadowUpdateMs = 0;
  private lastStreetLightFocus = new THREE.Vector2(999, 999);
  private bumpMaterials: THREE.MeshStandardMaterial[] = [];

  // Unified Seamless Indian Open-World Objects
  private homeBundle: FullHomeBundle;
  private cityBundle: IndianCityBundle;
  private enterableShopsBundle: EnterableShopBundle;
  private worldColliders: WorldCollider[] = [];
  private vlogger: VloggerRig;
  private car: CarRig;
  private stalls: StallInstance[] = [];
  private scootyMesh: THREE.Group;
  private trafficCars: { mesh: THREE.Group; axis: 'x' | 'z'; dir: 1 | -1; speed: number; min: number; max: number }[] = [];
  private streetNpcs: {
    root: THREE.Group;
    leftLeg: THREE.Object3D;
    rightLeg: THREE.Object3D;
    leftArm: THREE.Object3D;
    rightArm: THREE.Object3D;
    head: THREE.Object3D;
    skeletalRig?: SkeletalHumanHandle;
    walkAxis?: 'x' | 'z';
    dir: 1 | -1;
    speed: number;
    min: number;
    max: number;
    phase: number;
  }[] = [];
  private eatingDiners: {
    root: THREE.Group;
    rig: SkeletalHumanHandle;
    seated: boolean;
    phase: number;
  }[] = [];
  private vendorSkeletalRigs = new Map<StallInstance, SkeletalHumanHandle>();
  private vloggerSkeletalRig: SkeletalHumanHandle | null = null;
  private glbPropsGroup = new THREE.Group();
  private visionStreamItems: {
    obj: THREE.Object3D;
    x: number;
    z: number;
    maxDist: number;
    isCharacter?: boolean;
    dynamicPos?: boolean;
  }[] = [];
  private waypointBeacon: THREE.Mesh;
  private frameCounter = 0;

  // Dynamic 24-Hour Day / Evening / Night Cycle
  private timeOfDayHours = 15.6; // Starts ~3:36 PM: bright golden-clear Indian afternoon gliding into sunset & night!
  private lastSkyPaintedHour = -99;
  private skyCanvas!: HTMLCanvasElement;
  private skyTex!: THREE.CanvasTexture;
  private skyDome!: THREE.Mesh;
  private sunDisc!: THREE.Mesh;
  private sunHalo!: THREE.Mesh;
  private moonDisc!: THREE.Mesh;
  private fogNear = 56;
  private fogFar = 116;
  private hemiLight!: THREE.HemisphereLight;
  private sunKeyLight!: THREE.DirectionalLight;
  private roomAccentLight!: THREE.PointLight;
  private livingLampLight!: THREE.PointLight;
  private porchLight!: THREE.PointLight;
  private streetPoolLights: THREE.PointLight[] = [];

  // All Interactive Villa Doors, Gates, Fridge & Wardrobe States (True Open/Close Toggles!)
  private gateIsOpen = false;
  private gateOpenProgress = 0;
  private frontDoorIsOpen = false;
  private frontDoorProgress = 0;
  private bedroomDoorIsOpen = false;
  private bedroomDoorProgress = 0;
  private backGateIsOpen = false;
  private backGateProgress = 0;
  private fridgeIsOpen = false;
  private fridgeOpenProgress = 0;
  private wardrobeIsOpen = false;
  private wardrobeOpenProgress = 0;

  // Silky Balanced Camera & Smoothed Movement Kinematics
  private playerPos = new THREE.Vector3(-6.2, 0, 37.6);
  private walkVelX = 0;
  private walkVelZ = 0;
  private playerYaw = Math.PI;
  private cameraYaw = 0.06;
  private targetCameraYaw = 0.06;
  private cameraPitch = -0.04;
  private targetCameraPitch = -0.04;
  private lookGlideVelYaw = 0;
  private walkPhase = 0;
  private headBobAmount = 0;

  // Interactive Drivable Indian SUV State
  private isDriving = false;
  private manualHeadlights = false;
  private headlightsOn = false;
  private carPos = new THREE.Vector3(7.6, 0, 23.4);
  private carYaw = 0;
  private carSpeed = 0;
  private carSteerAngle = 0;
  private drivePedals = { throttle: 0, brake: 0 };

  // Input mirrors
  private keys: Record<string, boolean> = {};
  private joystick = { x: 0, y: 0, sprint: false };
  private activePointerId: number | null = null;
  private lastPointer = { x: 0, y: 0 };
  private isCssRotated = false;

  // Game state mirrors
  private currentLevel = 1;
  private activeOfferId: string | null = null;
  private cameraMode: CameraMode = 'FIRST_PERSON';
  private preferredViewMode: 'FIRST_PERSON' | 'CHASE' = 'FIRST_PERSON';
  private activeShootStall: StallInstance | null = null;
  private shootCameraShot: ShootCameraShot = 'INTRO';
  private memeShakeTimer = 0;
  private movementLocked = false;
  private lastPromptKey = '';
  private callbacks: WorldCallbacks;

  constructor(
    container: HTMLElement,
    initialQuality: GraphicsQuality,
    callbacks: WorldCallbacks
  ) {
    this.container = container;
    this.quality = initialQuality;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // Use low-power GPU preference & cached shadow updates so phones never overheat even on High!
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && initialQuality !== 'LOW',
      powerPreference: 'low-power',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // Dirty-flagged shadow caching (huge thermal win!)

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x6da8e0);
    // Crisp linear atmospheric horizon fog (keeps foreground villa, SUV, roads & trees razor-sharp!)
    this.scene.fog = new THREE.Fog(0x6da8e0, this.fogNear, this.fogFar);

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 235);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.62;
    pmrem.dispose();

    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    const shadowTex = createContactShadowTexture();

    this.callbacks.onLoadProgress?.(10, 'Initializing Indian sky & Villa #14 compound...');

    // 1. Dynamic 24-Hour Sky Dome
    this.buildSkyDome();

    // 2. Build Glitch-Free Modern Indian Villa + Real Windows + Working Main Gate + Garden!
    this.homeBundle = createFullHomeCompound(maxAniso, shadowTex);
    this.bumpMaterials.push(...this.homeBundle.bumpMaterials);
    this.worldColliders.push(...this.homeBundle.colliders);
    this.scene.add(this.homeBundle.group);

    this.playerPos.copy(this.homeBundle.spawnPos);
    this.carPos.copy(this.homeBundle.carParkPos);

    // 3. Build Lighting Rig
    this.buildLighting();

    // 4. Build Coherent Zoned Indian Open-World City (Villa Colony -> Bazaar -> Downtown!)
    this.cityBundle = createIndianOpenWorldCity(maxAniso);
    this.bumpMaterials.push(...this.cityBundle.bumpMaterials);
    this.worldColliders.push(...this.cityBundle.colliders);
    this.scene.add(this.cityBundle.group);

    // 4B. Build 12 Walk-In Enterable Indian Bazaar Shops, Halwai Mithai Stores & Roadside Dhabas!
    this.enterableShopsBundle = createEnterableIndianShops(maxAniso);
    this.worldColliders.push(...this.enterableShopsBundle.colliders);
    this.cityBundle.nightEmissiveMaterials.push(
      ...this.enterableShopsBundle.nightEmissiveMaterials
    );
    this.scene.add(this.enterableShopsBundle.group);
    for (const shop of this.enterableShopsBundle.shops) {
      this.visionStreamItems.push({
        obj: shop.shopGroup,
        x: shop.worldX,
        z: shop.worldZ,
        maxDist: 92,
      });
    }

    this.callbacks.onLoadProgress?.(16, 'Opening 12 walk-in Indian shops, dhabas & food stalls...');

    // 5. Spawn Sculpted Modern Indian SUV inside Carport Parking!
    this.car = createDrivableCar(maxAniso, shadowTex);
    this.car.root.position.copy(this.carPos);
    this.car.root.rotation.y = this.carYaw;
    this.scene.add(this.car.root);

    // Bonus Scooty parked beside carport when bought
    this.scootyMesh = createScootyMesh(shadowTex);
    this.scootyMesh.position.set(4.9, 0.08, 29.0);
    this.scootyMesh.rotation.y = Math.PI;
    this.scootyMesh.visible = false;
    this.scene.add(this.scootyMesh);

    // 6. Place All 11 Food Stalls across City Districts (raised cleanly on footpaths Y=0.14!)
    FOOD_OFFERS.forEach((offer, idx) => {
      const stall = createFoodStall(
        offer,
        maxAniso,
        shadowTex,
        idx,
        offer.requiredLevel <= this.currentLevel
      );
      stall.group.position.y = 0.14;
      this.scene.add(stall.group);
      this.stalls.push(stall);
      this.visionStreamItems.push({
        obj: stall.group,
        x: offer.worldX,
        z: offer.worldZ,
        maxDist: 94,
      });
    });

    // 7. Moving Indian Auto-Rickshaws cruising Residency Ave, South Ring Road, Midtown & Downtown!
    const trafficSpecs: [number, number, 'x' | 'z', 1 | -1, number, number, number][] = [
      [-21.2, -20, 'z', 1, 6.2, -102, 52],
      [26.8, -80, 'z', -1, 6.8, -102, 52],
      [-40, -29.2, 'x', 1, 7.4, -92, 92],
      [48, -74.8, 'x', -1, 7.8, -92, 92],
      [-35, 62.6, 'x', 1, 6.4, -92, 92],
    ];
    for (const [tx, tz, axis, dir, speed, min, max] of trafficSpecs) {
      const auto = createAutoRickshaw(shadowTex);
      auto.position.set(tx, 0.04, tz);
      auto.rotation.y = axis === 'z' ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(auto);
      this.trafficCars.push({ mesh: auto, axis, dir, speed, min, max });
      this.visionStreamItems.push({
        obj: auto,
        x: tx,
        z: tz,
        maxDist: 102,
        dynamicPos: true,
      });
    }

    // Walking footpath pedestrians across Green Park, Midtown Bazaar & Park
    const walkerSpecs: [number, number, 'x' | 'z', 1 | -1, number, number, number][] = [
      [-16.5, 16, 'z', -1, 1.35, -24, 52],
      [16.5, -18, 'z', 1, 1.45, -62, 48],
      [-12, -41.5, 'x', 1, 1.25, -15, 15],
      [14, -62.5, 'x', -1, 1.3, -15, 15],
      [-38, 15.6, 'x', 1, 1.3, -62, -28],
      [34, 67.2, 'x', -1, 1.25, -18, 60],
    ];
    walkerSpecs.forEach(([nx, nz, axis, dir, speed, min, max], i) => {
      const npc = createStreetNpc(i, shadowTex);
      npc.root.position.set(nx, 0.14, nz);
      npc.root.rotation.y = axis === 'z' ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(npc.root);
      this.streetNpcs.push({ ...npc, walkAxis: axis, dir, speed, min, max, phase: i * 1.3 });
      this.visionStreamItems.push({
        obj: npc.root,
        x: nx,
        z: nz,
        maxDist: 56,
        isCharacter: true,
        dynamicPos: true,
      });
    });

    // Tall GPS Waypoint Sky Beam
    this.waypointBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.85, 36, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.waypointBeacon.visible = false;
    this.scene.add(this.waypointBeacon);

    // 8. Vlogger Rig (Hidden in First-Person POV & while driving)
    this.vlogger = createVloggerCharacter(shadowTex);
    this.vlogger.root.position.copy(this.playerPos);
    this.vlogger.root.visible = false;
    this.scene.add(this.vlogger.root);

    this.camera.position.set(this.playerPos.x, EYE_HEIGHT, this.playerPos.z);
    _currentLookAt.set(this.playerPos.x, EYE_HEIGHT - 0.08, this.playerPos.z - 6);

    this.setGraphicsQuality(initialQuality);
    this.updateDayNightCycle(0, true);
    this.resize(width, height);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.scene.add(this.glbPropsGroup);

    this.bindEvents();
    this.startLoop();
    void this.upgradeWorldWithGlbAssets();
  }

  /** Freezes static mesh matrices so Three.js skips redundant per-frame matrix math (big CPU win!) */
  private freezeStaticSubtree(root: THREE.Object3D, skipSet?: Set<THREE.Object3D>) {
    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      if (skipSet && skipSet.has(obj)) return;
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    });
  }

  /** Progressively swaps in real photogrammetry Poly Haven plants/props, rigged humans, enterable shopkeepers & eating diners */
  private async upgradeWorldWithGlbAssets() {
    const pack = await loadGlbWorldPack((pct, label) => {
      if (!this.disposed) {
        this.callbacks.onLoadProgress?.(pct, label);
      }
    });
    if (this.disposed) return;

    this.callbacks.onLoadProgress?.(88, 'Placing realistic Indian foliage, halwai shops & diners...');
    const allowShadows = !this.isSoftwareGl && this.quality === 'HIGH';

    const addStreamedProp = (
      obj: THREE.Object3D,
      maxDist: number,
      isCharacter = false
    ) => {
      this.glbPropsGroup.add(obj);
      this.visionStreamItems.push({
        obj,
        x: obj.position.x,
        z: obj.position.z,
        maxDist,
        isCharacter,
      });
    };

    // 1. Upgrade ALL 34 City & Central Park Trees to real branching 3D GLB trees (Broadleaf, Palm & Willow)
    const cityTreeVariants: TreeGlbKey[] = ['broadleaf1', 'broadleaf2', 'palm', 'broadleaf1', 'willow'];
    let swappedCityTrees = 0;
    this.cityBundle.neemSpots.forEach(([tx, tz, s], idx) => {
      const inPark = Math.abs(tx) < 16 && tz < -39 && tz > -65;
      const variant: TreeGlbKey = inPark
        ? idx % 2 === 0
          ? 'willow'
          : 'broadleaf1'
        : cityTreeVariants[idx % cityTreeVariants.length];
      const baseH = variant === 'palm' ? 6.8 : variant === 'willow' ? 6.2 : 5.8;
      const tree = createGlbTree(pack, variant, baseH * s, idx + 3, false);
      if (tree) {
        tree.position.set(tx, 0.04, tz);
        tree.rotation.y = (idx * 1.37) % (Math.PI * 2);
        addStreamedProp(tree, 114);
        swappedCityTrees++;
      }
    });
    if (swappedCityTrees > 0) {
      this.cityBundle.treePlaceholderGroup.visible = false;
    }

    // 2. Upgrade ALL 6 Villa #14 Garden Trees + populate garden, porch & park with optimized plants!
    let swappedVillaTrees = 0;
    this.homeBundle.gardenTreeSpots.forEach(([tx, tz, s], idx) => {
      const variant: TreeGlbKey = idx === 1 || idx === 4 ? 'palm' : idx % 2 === 0 ? 'broadleaf1' : 'broadleaf2';
      const tree = createGlbTree(pack, variant, (variant === 'palm' ? 6.4 : 5.4) * s, idx + 11, allowShadows);
      if (tree) {
        tree.position.set(tx, 0.04, tz);
        tree.rotation.y = idx * 1.15;
        addStreamedProp(tree, 110);
        swappedVillaTrees++;
      }
    });
    if (swappedVillaTrees > 0) {
      this.homeBundle.gardenTreeGroup.visible = false;
    }

    // Authentic garden foliage positioned strictly clear of ALL Villa #14 walls (Z=33.0 & Z=43.3)
    // and porch slab (Z ∈ [30.80..32.98], Y top = 0.136)! Shrubs are oriented parallel (rotY=0) & compact height!
    const gardenPlants: [PropGlbKey, number, number, number, number, number][] = [
      // Villa #14 front lawn fence & garden beds (Z <= 27.2 -> 5.8m+ clear of house front wall!)
      ['shrub', -9.4, 0.04, 21.6, 0.34, 0],
      ['shrub', -5.6, 0.04, 21.6, 0.34, 0],
      ['fern', -8.2, 0.04, 26.8, 0.45, 0.6],
      ['calathea', -5.4, 0.04, 27.2, 0.52, 1.4],
      ['tropical_plant', -3.2, 0.04, 26.5, 0.52, 0.3],
      // Villa #14 veranda upright potted plants sitting flush on porch floor (Y=0.138, Z=31.35 -> 1.55m clear of wall!)
      ['potted_plant', -2.8, 0.138, 31.35, 0.78, 0.2],
      ['potted_plant2', 4.2, 0.138, 31.35, 0.68, 1.4],
      // Villa #14 compound gate corners (cleanly spaced, zero overlapping props)
      ['clay_planter', -11.8, 0.05, 16.5, 0.72, 0.3],
      ['potted_plant', -10.2, 0.05, 16.5, 0.82, 0.9],
      ['clay_planter', 11.2, 0.05, 16.5, 0.72, 1.2],
      ['potted_plant2', 2.4, 0.05, 16.5, 0.76, 1.8],
      // Villa #14 backyard patio foliage (Z >= 47.8 -> 4.5m+ clear of back wall Z=43.3!)
      ['shrub', -9.4, 0.05, 52.2, 0.36, 0],
      ['fern', -6.6, 0.05, 47.8, 0.48, 1.7],
      ['calathea', 4.5, 0.05, 47.8, 0.56, 2.5],
      ['shrub', 6.4, 0.05, 52.2, 0.36, 0],
      // Central City Park realistic natural shrubs & ferns
      ['shrub', -12.2, 0.08, -42.5, 0.38, 0],
      ['fern', -10.0, 0.08, -42.5, 0.52, 1.4],
      ['shrub', 12.2, 0.08, -42.5, 0.38, 0],
      ['fern', 10.0, 0.08, -42.5, 0.52, 0.8],
      ['shrub', -12.2, 0.08, -61.5, 0.38, 0],
      ['shrub', 12.2, 0.08, -61.5, 0.38, 0],
      ['potted_plant', -15.4, 0.14, -45.2, 0.82, 0.7],
      ['potted_plant2', 15.4, 0.14, -45.2, 0.78, 1.6],
      ['potted_plant2', -15.4, 0.14, -58.8, 0.78, 2.4],
      ['potted_plant', 15.4, 0.14, -58.8, 0.82, 0.4],
    ];
    for (const [pKey, px, py, pz, ph, ry] of gardenPlants) {
      const plant = createGlbProp(pack, pKey, ph, false);
      if (plant) {
        plant.position.set(px, py, pz);
        plant.rotation.y = ry;
        addStreamedProp(plant, 68);
      }
    }

    // Authentic Indian Brass Diya Lanterns sitting cleanly ON TOP of Villa #14 porch steps (Y=0.138)
    for (const [dx, dz] of [
      [-0.55, 31.05],
      [2.25, 31.05],
    ] as const) {
      const diya = createGlbProp(pack, 'diya', 0.34, false);
      if (diya) {
        diya.position.set(dx, 0.138, dz);
        addStreamedProp(diya, 48);
      }
    }

    // 3. Upgrade ALL City/Park Benches + Villa #14 Garden Bench to real 3D wooden benches
    let swappedBenches = 0;
    this.cityBundle.benchSpots.forEach(([bx, bz, ry]) => {
      const bench = createGlbProp(pack, 'bench', 0.9, false);
      if (bench) {
        bench.position.set(bx, 0.14, bz);
        bench.rotation.y = ry;
        addStreamedProp(bench, 72);
        swappedBenches++;
      }
    });
    if (swappedBenches > 0) {
      this.cityBundle.benchPlaceholderGroup.visible = false;
    }
    const villaBench = createGlbProp(pack, 'bench', 0.9, allowShadows);
    if (villaBench) {
      villaBench.position.set(-3.2, 0.06, 24.0);
      villaBench.rotation.y = Math.PI / 2;
      addStreamedProp(villaBench, 68);
      this.homeBundle.gardenBenchMesh.visible = false;
    }

    // 4. Add Real 3D Street Traffic Lights, Bus Shelters, Kiosks, Dustbins & Parked Bicycles!
    const trafficCorners: [number, number, number][] = [
      [-17.2, -25.2, Math.PI],
      [17.2, -38.8, 0],
      [-17.2, -65.2, Math.PI],
      [17.2, -78.8, 0],
    ];
    for (const [lx, lz, ry] of trafficCorners) {
      const tl = createGlbProp(pack, 'traffic_light', 4.35, false);
      if (tl) {
        tl.position.set(lx, 0.14, lz);
        tl.rotation.y = ry;
        addStreamedProp(tl, 95);
      }
    }

    // Replace blocky bus shelters with real sculpted 3D bus stops (cleanly clear of enterable shops!)
    let swappedBusStops = 0;
    for (const [bx, bz, ry] of [
      [0.4, -24.8, 0],
      [40, 1.2, Math.PI],
    ] as const) {
      const stop = createGlbProp(pack, 'bus_stop', 2.7, false);
      if (stop) {
        stop.position.set(bx, 0.14, bz);
        stop.rotation.y = ry;
        addStreamedProp(stop, 92);
        swappedBusStops++;
      }
    }
    if (swappedBusStops > 0) {
      this.cityBundle.busShelterGroup.visible = false;
    }

    // Authentic Indian street kiosks & city dustbins
    for (const [kx, kz, ry] of [
      [-16.2, -39.2, Math.PI / 2],
      [16.2, -64.8, -Math.PI / 2],
      [-32.5, -24.5, 0],
    ] as const) {
      const kiosk = createGlbProp(pack, 'kiosk', 2.55, false);
      if (kiosk) {
        kiosk.position.set(kx, 0.14, kz);
        kiosk.rotation.y = ry;
        addStreamedProp(kiosk, 88);
      }
    }

    for (const [dx, dz] of [
      [-16.8, -28.0],
      [16.8, -28.0],
      [-16.8, -68.0],
      [16.8, -68.0],
      [-17.2, 15.2],
    ] as const) {
      const bin = createGlbProp(pack, 'dustbin', 0.95, false);
      if (bin) {
        bin.position.set(dx, 0.14, dz);
        addStreamedProp(bin, 62);
      }
    }

    // Parked Indian Roadside Bicycles outside Bazaar Shops & Park
    for (const [bx, bz, ry] of [
      [-14.2, -18.5, 0.4],
      [14.8, -18.5, -0.5],
      [-32.0, -39.5, 1.3],
      [32.0, -39.5, -1.2],
      [-8.5, -40.5, 0.8],
    ] as const) {
      const bike = createGlbVehicle(pack, 'bicycle', 1.05, undefined, false);
      if (bike) {
        bike.position.set(bx, 0.14, bz);
        bike.rotation.y = ry;
        addStreamedProp(bike, 64);
      }
    }

    // 4B. Replace ALL Parked Roadside Cars with Real 3D GLB Sedans, Hatchbacks & Taxis!
    const parkedTypes: VehicleGlbKey[] = ['sedan', 'hatchback', 'taxi', 'sedan', 'hatchback'];
    let swappedParked = 0;
    this.cityBundle.parkedCarSpots.forEach(([cx, cz, ry, hex], idx) => {
      const vKey = parkedTypes[idx % parkedTypes.length];
      const vHeight = vKey === 'taxi' ? 1.56 : vKey === 'hatchback' ? 1.48 : 1.44;
      const veh = createGlbVehicle(pack, vKey, vHeight, hex, allowShadows);
      if (veh) {
        veh.position.set(cx, 0.04, cz);
        veh.rotation.y = ry;
        addStreamedProp(veh, 102);
        swappedParked++;
      }
    });
    if (swappedParked > 0) {
      this.cityBundle.parkedCarPlaceholderGroup.visible = false;
    }

    // 4C. Spawn Lively Real 3D GLB Moving City Traffic (Cars, Kaali-Peeli Taxis, Indian City Buses & Delivery Trucks!)
    const extraTrafficSpecs: [
      VehicleGlbKey,
      number,
      number,
      'x' | 'z',
      1 | -1,
      number,
      number,
      number,
      number,
      number | undefined,
    ][] = [
      // [type, x, z, axis, dir, speed, min, max, height, paintHex]
      ['sedan', -27.0, 22, 'z', -1, 8.2, -102, 54, 1.46, 0xe2e8f0],
      ['taxi', 21.0, -44, 'z', 1, 7.6, -102, 54, 1.56, undefined],
      ['bus', -12, -34.8, 'x', -1, 6.2, -94, 94, 3.05, 0xc82333], // Iconic Indian Red City Bus!
      ['hatchback', 28, -29.2, 'x', 1, 8.6, -94, 94, 1.5, 0x2563eb],
      ['truck', -55, -74.8, 'x', -1, 6.4, -94, 94, 2.75, 0xd97706],
      ['sedan', 14, -69.2, 'x', 1, 8.8, -94, 94, 1.46, 0x94a3b8],
      ['bus', 35, -105.2, 'x', 1, 7.2, -94, 94, 3.05, 0x16a34a], // Green Low-Floor DTC City Bus!
      ['taxi', -18, 57.2, 'x', -1, 7.4, -92, 92, 1.56, undefined],
      ['hatchback', 44, 10.8, 'x', 1, 7.8, -92, 92, 1.5, 0xdc2626],
    ];
    for (const [vKey, tx, tz, axis, dir, speed, min, max, vh, hex] of extraTrafficSpecs) {
      const veh = createGlbVehicle(pack, vKey, vh, hex, false);
      if (veh) {
        veh.position.set(tx, 0.04, tz);
        veh.rotation.y =
          axis === 'z' ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        this.scene.add(veh);
        this.trafficCars.push({ mesh: veh, axis, dir, speed, min, max });
        this.visionStreamItems.push({
          obj: veh,
          x: tx,
          z: tz,
          maxDist: 105,
          dynamicPos: true,
        });
      }
    }

    // 4D. Real 3D Split-AC Units & Rooftop Antennas on Midtown Bazaar Buildings (zero cartoonish extra buildings!)
    for (const [ax, ay, az, ry] of [
      [-8.5, 4.4, -19.2, Math.PI],
      [6.4, 4.4, -19.2, Math.PI],
      [-34.5, 4.6, -24.5, 0],
      [34.5, 4.6, -24.5, 0],
    ] as const) {
      const ac = createGlbProp(pack, 'ac_unit', 0.72, false);
      if (ac) {
        ac.position.set(ax, ay, az);
        ac.rotation.y = ry;
        addStreamedProp(ac, 76);
      }
    }
    for (const [rx, ry, rz] of [
      [-6.6, 7.9, -12],
      [6.6, 7.9, -12],
      [-46, 8.4, -11],
      [46, 8.4, -11],
    ] as const) {
      const ant = createGlbProp(pack, 'antenna', 2.4, false);
      if (ant) {
        ant.position.set(rx, ry, rz);
        addStreamedProp(ant, 96);
      }
    }

    // 5. Add Authentic 3D Wooden Crates, Spice Sacks & Photogrammetry Indian Brass Pots/Pans beside Food Stalls!
    this.stalls.forEach((stall, idx) => {
      const crate = createGlbProp(pack, 'crate', 0.6, false);
      if (crate) {
        crate.position.set(-1.55, 0.0, -0.45);
        crate.rotation.y = 0.25 + (idx % 3) * 0.2;
        stall.group.add(crate);
      }
      const bags = createGlbProp(pack, 'bags', 0.52, false);
      if (bags) {
        bags.position.set(1.52, 0.0, -0.55);
        bags.rotation.y = -0.4 + (idx % 4) * 0.3;
        stall.group.add(bags);
      }
      // Authentic Poly Haven photogrammetry-scanned Indian hammered brass pot & frying pan!
      const brassPot = createGlbProp(pack, 'brass_pot', 0.34, false);
      if (brassPot) {
        brassPot.position.set(-1.52, 0.6, -0.45);
        stall.group.add(brassPot);
      }
      if (idx % 2 === 0) {
        const brassPan = createGlbProp(pack, 'brass_pan', 0.12, false);
        if (brassPan) {
          brassPan.position.set(-0.78, 0.945, -0.15);
          brassPan.rotation.y = 0.5;
          stall.group.add(brassPan);
        }
      }
    });

    // 6. Upgrade ALL Walking Pedestrians & Stall Customers with 7 Diverse Rigged 3D GLB Humans!
    const npcKeys: HumanGlbKey[] = [
      'man_casual',
      'woman_casual',
      'man_suit',
      'woman_formal',
      'man_casual2',
      'man_worker',
      'man_vendor',
    ];
    this.streetNpcs.forEach((npc, idx) => {
      const key = npcKeys[idx % npcKeys.length];
      const isWoman = key.startsWith('woman');
      const targetH = isWoman ? 1.62 + (idx % 3) * 0.03 : 1.72 + (idx % 3) * 0.035;
      const rig = createGlbHuman(pack, key, targetH, idx + 2, allowShadows);
      if (!rig) return;
      // Hide procedural body primitives while preserving the ground contact shadow (child 0)
      npc.root.children.forEach((ch, cIdx) => {
        if (cIdx > 0) ch.visible = false;
      });
      npc.root.add(rig.root);
      npc.skeletalRig = rig;
      rig.applyIdlePose(0, npc.phase);
    });

    // 7. Upgrade ALL 11 Indian Street Food Vendors with Expressive Rigged 3D GLB Humans!
    const vendorKeys: HumanGlbKey[] = [
      'man_vendor',
      'man_worker',
      'man_casual2',
      'woman_casual',
      'man_vendor',
      'woman_formal',
      'man_casual',
      'man_worker',
    ];
    this.stalls.forEach((stall, idx) => {
      const key = vendorKeys[idx % vendorKeys.length];
      const targetH = key.startsWith('woman') ? 1.64 : 1.74;
      const rig = createGlbHuman(pack, key, targetH, idx * 3 + 1, allowShadows);
      if (!rig) return;
      // Preserve contact shadow (index 0) and replace primitive vendor body with rigged GLB vendor!
      stall.vendor.root.children.forEach((ch, cIdx) => {
        if (cIdx > 0) ch.visible = false;
      });
      stall.vendor.root.add(rig.root);
      this.vendorSkeletalRigs.set(stall, rig);
      rig.applyVendorPose(0, idx * 1.4, false, false);
    });

    // 8. Upgrade 3rd-Person Player Vlogger with Rigged 3D GLB Human (keeping Selfie Gimbal + Ring Light!)
    const vloggerRig = createGlbHuman(pack, 'man_casual', 1.76, 0, allowShadows);
    if (vloggerRig) {
      this.vlogger.root.children.forEach((ch, cIdx) => {
        if (cIdx === 0) return; // Keep contact shadow
        if (ch === this.vlogger.micMesh) return; // Keep clip-on mic
        if (ch === this.vlogger.rightArm) {
          // Keep gimbal, phone & ring light attached to rightArm; hide only primitive shoulder/upper/forearm
          ch.children.forEach((armChild, aIdx) => {
            if (aIdx < 3) armChild.visible = false;
          });
          return;
        }
        ch.visible = false;
      });
      this.vlogger.root.add(vloggerRig.root);
      this.vloggerSkeletalRig = vloggerRig;
      vloggerRig.applyVloggerPose(0, 0, false);
    }

    // 9. Furnish ALL 12 Walk-In Enterable Indian Shops with Poly Haven Shelves, Crates, Brass Pots, Diyas & Live Shopkeepers/Halwais!
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.25, metalness: 0.72 });
    const foodMoundMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 });
    const chutneyMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 });
    const plateGeo = new THREE.CylinderGeometry(0.14, 0.11, 0.025, 10);
    const foodGeo = new THREE.SphereGeometry(0.065, 7, 6);

    const makeFoodPlateMesh = (x: number, y: number, z: number) => {
      const g = new THREE.Group();
      const plate = new THREE.Mesh(plateGeo, plateMat);
      const item1 = new THREE.Mesh(foodGeo, foodMoundMat);
      item1.scale.set(1.1, 0.65, 1.1);
      item1.position.set(-0.03, 0.035, 0.01);
      const item2 = new THREE.Mesh(foodGeo, chutneyMat);
      item2.scale.set(0.65, 0.45, 0.65);
      item2.position.set(0.055, 0.025, -0.02);
      g.add(plate, item1, item2);
      g.position.set(x, y, z);
      return g;
    };

    const shopkeeperKeys: HumanGlbKey[] = [
      'man_vendor',
      'man_worker',
      'man_casual2',
      'man_suit',
      'man_vendor',
      'man_casual',
      'woman_formal',
      'man_casual2',
      'man_vendor',
      'man_worker',
      'man_casual',
      'man_vendor',
    ];

    // Yield a frame before spawning 50+ rigged human instances so UI & camera stay responsive!
    await new Promise<void>((r) => requestAnimationFrame(() => r()));
    if (this.disposed) return;

    this.enterableShopsBundle.shops.forEach((shop, idx) => {
      // Photogrammetry Poly Haven interior props calibrated strictly inside walls/counters (zero clipping!)
      if (shop.propAnchors.shelfPos) {
        const shelf = createGlbProp(pack, 'shop_shelf', 1.52, false);
        if (shelf) {
          shelf.position.copy(shop.propAnchors.shelfPos);
          shelf.rotation.y = shop.propAnchors.shelfYaw ?? 0;
          addStreamedProp(shelf, 56);
        }
      }
      if (shop.propAnchors.cratePos) {
        const crate = createGlbProp(pack, 'plastic_crate', 0.32, false);
        if (crate) {
          crate.position.copy(shop.propAnchors.cratePos);
          crate.rotation.y = idx * 0.45;
          addStreamedProp(crate, 52);
        }
      }
      if (shop.propAnchors.diyaPos) {
        const diya = createGlbProp(pack, 'diya', 0.26, false);
        if (diya) {
          diya.position.copy(shop.propAnchors.diyaPos);
          addStreamedProp(diya, 48);
        }
      }
      if (shop.propAnchors.potPos) {
        const potKey: PropGlbKey = shop.theme === 'dhaba' || shop.theme === 'mithai' ? 'brass_pot2' : 'clay_pot';
        const pot = createGlbProp(pack, potKey, 0.26, false);
        if (pot) {
          pot.position.copy(shop.propAnchors.potPos);
          addStreamedProp(pot, 48);
        }
      }

      // Live visible 3D GLB Halwai / Dhaba Chef / Shopkeeper!
      const skKey = shopkeeperKeys[idx % shopkeeperKeys.length];
      const skRig = createGlbHuman(pack, skKey, skKey.startsWith('woman') ? 1.65 : 1.74, idx * 4 + 3, false);
      if (skRig) {
        skRig.root.position.copy(shop.shopkeeperWorldPos);
        skRig.root.rotation.y = shop.shopkeeperYaw;
        this.scene.add(skRig.root);
        shop.shopkeeperRig = skRig;
        this.visionStreamItems.push({
          obj: skRig.root,
          x: shop.shopkeeperWorldPos.x,
          z: shop.shopkeeperWorldPos.z,
          maxDist: 52,
          isCharacter: true,
        });
        if (shop.isCookingOutside) {
          skRig.applyVendorPose(0, idx * 1.1, false, false);
        } else {
          skRig.applyIdlePose(0, idx * 1.1);
        }
      }

      // Outdoor Eating Customers sitting cleanly at Poly Haven Dhaba tables & stools (0.94m clearance!)
      shop.dinerSpots.forEach((spot, sIdx) => {
        if (spot.tablePos) {
          const table = createGlbProp(pack, 'dhaba_table', 0.72, false);
          if (table) {
            table.position.set(spot.tablePos.x, 0.14, spot.tablePos.z);
            table.rotation.y = shop.rotY;
            addStreamedProp(table, 58);
          }
          addStreamedProp(makeFoodPlateMesh(spot.tablePos.x - 0.28, 0.87, spot.tablePos.z), 46);
          addStreamedProp(makeFoodPlateMesh(spot.tablePos.x + 0.28, 0.87, spot.tablePos.z), 46);
        }

        const stoolKey: PropGlbKey = sIdx % 2 === 0 ? 'metal_stool' : 'stool';
        const stool = createGlbProp(pack, stoolKey, 0.48, false);
        if (stool) {
          stool.position.set(spot.x, 0.14, spot.z);
          addStreamedProp(stool, 56);
        }

        const dKey = npcKeys[(idx * 2 + sIdx + 1) % npcKeys.length];
        const dinerRig = createGlbHuman(pack, dKey, dKey.startsWith('woman') ? 1.63 : 1.72, idx * 5 + sIdx + 9, false);
        if (dinerRig) {
          const dRoot = new THREE.Group();
          dRoot.position.set(spot.x, 0.14, spot.z);
          dRoot.rotation.y = spot.yaw;
          dRoot.add(dinerRig.root);
          this.scene.add(dRoot);
          dinerRig.applySeatedEatingPose(0, idx * 1.7 + sIdx * 2.1);
          this.eatingDiners.push({
            root: dRoot,
            rig: dinerRig,
            seated: true,
            phase: idx * 1.7 + sIdx * 2.1,
          });
          this.visionStreamItems.push({
            obj: dRoot,
            x: spot.x,
            z: spot.z,
            maxDist: 50,
            isCharacter: true,
          });
        }
      });
    });

    // 10. Spawn Realistic Sitting & Standing Customers Eating Food around ALL 11 Street Food Vendor Stalls!
    this.stalls.forEach((stall, idx) => {
      const sideSign = stall.offer.worldX < 0 ? 1 : -1;
      const baseX = stall.offer.worldX;
      const baseZ = stall.offer.worldZ;

      // Customer A: Seated comfortably 0.94m from table center (zero leg/table clipping!)
      const tableX = baseX + sideSign * 2.65;
      const tableZ = baseZ + 1.45;
      const seatX = tableX + sideSign * 0.94;
      const seatZ = tableZ;

      if (idx < 7) {
        const tbl = createGlbProp(pack, 'dhaba_table', 0.72, false);
        if (tbl) {
          tbl.position.set(tableX, 0.14, tableZ);
          addStreamedProp(tbl, 58);
        }
        addStreamedProp(makeFoodPlateMesh(tableX + sideSign * 0.15, 0.87, tableZ), 46);

        const stool = createGlbProp(pack, idx % 2 === 0 ? 'metal_stool' : 'stool', 0.48, false);
        if (stool) {
          stool.position.set(seatX, 0.14, seatZ);
          addStreamedProp(stool, 56);
        }

        const seatKey = npcKeys[(idx * 3 + 2) % npcKeys.length];
        const seatRig = createGlbHuman(pack, seatKey, seatKey.startsWith('woman') ? 1.63 : 1.72, idx * 7 + 4, false);
        if (seatRig) {
          const dRoot = new THREE.Group();
          dRoot.position.set(seatX, 0.14, seatZ);
          dRoot.rotation.y = Math.atan2(tableX - seatX, tableZ - seatZ);
          dRoot.add(seatRig.root);
          this.scene.add(dRoot);
          seatRig.applySeatedEatingPose(0, idx * 1.9);
          this.eatingDiners.push({
            root: dRoot,
            rig: seatRig,
            seated: true,
            phase: idx * 1.9,
          });
          this.visionStreamItems.push({
            obj: dRoot,
            x: seatX,
            z: seatZ,
            maxDist: 50,
            isCharacter: true,
          });
        }
      }

      // Customer B: Standing diner right beside the stall holding a chaat plate and eating!
      const standX = baseX + sideSign * 2.25;
      const standZ = baseZ - 1.35;
      const standKey = npcKeys[(idx * 2 + 5) % npcKeys.length];
      const standRig = createGlbHuman(pack, standKey, standKey.startsWith('woman') ? 1.63 : 1.73, idx * 5 + 11, false);
      if (standRig) {
        const dRoot = new THREE.Group();
        dRoot.position.set(standX, 0.14, standZ);
        dRoot.rotation.y = Math.atan2(baseX - standX, baseZ - standZ);
        dRoot.add(standRig.root, makeFoodPlateMesh(-0.18, 1.12, 0.34));
        this.scene.add(dRoot);
        standRig.applyStandingEatingPose(0, idx * 2.3 + 0.8);
        this.eatingDiners.push({
          root: dRoot,
          rig: standRig,
          seated: false,
          phase: idx * 2.3 + 0.8,
        });
        this.visionStreamItems.push({
          obj: dRoot,
          x: standX,
          z: standZ,
          maxDist: 50,
          isCharacter: true,
        });
      }
    });

    // 11. Freeze Static World Matrices & Apply Immediate Camera-Vision Streaming!
    this.callbacks.onLoadProgress?.(95, 'Optimizing 3D shaders & freezing static city geometry...');
    this.freezeStaticSubtree(this.glbPropsGroup);
    this.freezeStaticSubtree(this.cityBundle.group);
    const dynamicShopNodes = new Set<THREE.Object3D>([
      ...this.enterableShopsBundle.fanBlades.map((f) => f.group),
      ...this.enterableShopsBundle.emberMeshes.map((e) => e.mesh),
    ]);
    this.freezeStaticSubtree(this.enterableShopsBundle.group, dynamicShopNodes);
    this.updateVisionStreaming(true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
      this.renderer.shadowMap.needsUpdate = true;
    }

    this.callbacks.onLoadProgress?.(100, 'Welcome to Indian Bazaar 3D!');
    this.callbacks.onWorldReady?.();
  }

  private buildSkyDome() {
    this.skyCanvas = document.createElement('canvas');
    this.skyCanvas.width = 64;
    this.skyCanvas.height = 256;
    this.skyTex = new THREE.CanvasTexture(this.skyCanvas);
    this.skyTex.colorSpace = THREE.SRGBColorSpace;
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(84, 18, 12),
      new THREE.MeshBasicMaterial({
        map: this.skyTex,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      })
    );
    this.skyDome.renderOrder = -10;
    this.scene.add(this.skyDome);

    // Visible Orbiting Sun Disc + Warm Atmospheric Glow Halo + Night Moon Disc (scaled cleanly inside camera.far!)
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(3.0, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false, depthWrite: false })
    );
    this.sunHalo = new THREE.Mesh(
      new THREE.SphereGeometry(6.0, 14, 12),
      new THREE.MeshBasicMaterial({
        color: 0xffd18a,
        transparent: true,
        opacity: 0.26,
        fog: false,
        depthWrite: false,
      })
    );
    this.moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false, depthWrite: false })
    );
    this.sunDisc.renderOrder = -9;
    this.sunHalo.renderOrder = -9;
    this.moonDisc.renderOrder = -9;
    this.scene.add(this.sunDisc, this.sunHalo, this.moonDisc);
  }

  private paintSkyTexture(starAlpha: number) {
    const ctx = this.skyCanvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);

    grad.addColorStop(0.0, `#${_skyZenith.getHexString()}`);
    grad.addColorStop(0.35, `#${_skyMid.getHexString()}`);
    grad.addColorStop(0.51, `#${_skyHorizon.getHexString()}`);
    grad.addColorStop(0.62, `#${_skyGround.getHexString()}`);
    grad.addColorStop(1.0, `#${_skyGround.getHexString()}`);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);

    // Smoothly fading stars during twilight & clear Indian night
    if (starAlpha > 0.03) {
      ctx.fillStyle = `rgba(255, 250, 235, ${starAlpha.toFixed(2)})`;
      for (let i = 0; i < 30; i++) {
        const sx = (i * 29 + 7) % 62;
        const sy = 6 + ((i * 19) % 98);
        ctx.fillRect(sx, sy, 1.3, 1.3);
      }
    }

    this.skyTex.needsUpdate = true;
  }

  private buildLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x5c4f42, 1.0);
    this.scene.add(this.hemiLight);

    this.sunKeyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    this.sunKeyLight.position.set(28, 38, -24);
    this.sunKeyLight.shadow.camera.near = 2;
    this.sunKeyLight.shadow.camera.far = 110;
    const d = 24;
    this.sunKeyLight.shadow.camera.left = -d;
    this.sunKeyLight.shadow.camera.right = d;
    this.sunKeyLight.shadow.camera.top = d;
    this.sunKeyLight.shadow.camera.bottom = -d;
    this.sunKeyLight.shadow.bias = -0.0005;
    this.sunKeyLight.shadow.normalBias = 0.025;
    this.sunKeyLight.shadow.radius = 2.0;
    this.scene.add(this.sunKeyLight);
    this.scene.add(this.sunKeyLight.target);

    // Warm interior villa lights & front garden porch light (brighten warmly at dusk/night)
    this.roomAccentLight = new THREE.PointLight(0xffd699, 6.2, 20, 1.25);
    this.roomAccentLight.position.copy(this.homeBundle.ringLightPos);
    this.scene.add(this.roomAccentLight);

    this.livingLampLight = new THREE.PointLight(0xffc77d, 6.0, 20, 1.25);
    this.livingLampLight.position.copy(this.homeBundle.livingLightPos);
    this.scene.add(this.livingLampLight);

    this.porchLight = new THREE.PointLight(0xffd388, 0, 24, 1.3);
    this.porchLight.position.set(2.0, 3.2, 29.0);
    this.scene.add(this.porchLight);

    // Pool of 3 dynamic nearest city streetlamp lights (zero shader recompilation, illuminates roads/stalls/shops!)
    for (let i = 0; i < 3; i++) {
      const pl = new THREE.PointLight(0xffcb78, 0, 28, 1.28);
      pl.position.set(0, 5.2, 0);
      this.scene.add(pl);
      this.streetPoolLights.push(pl);
    }
  }

  private updateDayNightCycle(delta: number, force = false) {
    this.timeOfDayHours = (this.timeOfDayHours + delta * HOURS_PER_SECOND) % 24;
    const h = this.timeOfDayHours;

    // Continuous smoothstep atmosphere sampling across all 24 hours (zero sudden jumps!)
    const atm = sampleSkyAtmosphere(h);

    // Repaint sky dome smoothly every 0.025 in-game hours (~1.25 real seconds -> buttery seamless transitions!)
    const hourDelta = Math.abs(h - this.lastSkyPaintedHour);
    if (force || hourDelta >= 0.025 || hourDelta > 12) {
      this.paintSkyTexture(atm.starAlpha);
      this.lastSkyPaintedHour = h;
    }

    // Smooth daylight & night factors derived from continuous solar angle
    const sunRad = ((h - 6) / 12) * Math.PI;
    const sunSin = Math.sin(sunRad);
    const nightFactor = 1 - THREE.MathUtils.smoothstep(sunSin, -0.18, 0.22);

    // Continuous Sun / Moon orbital path around focus point
    const orbitAngle = sunSin >= -0.06 ? sunRad : ((h - 18) / 12) * Math.PI;
    const sunElev = Math.max(0.24, Math.sin(orbitAngle));
    const sunCos = Math.cos(orbitAngle);

    const focusX = this.isDriving ? this.carPos.x : this.playerPos.x;
    const focusZ = this.isDriving ? this.carPos.z : this.playerPos.z;
    this.sunKeyLight.position.set(
      focusX + sunCos * 46,
      16 + sunElev * 38,
      focusZ - 22 + sunCos * 8
    );
    this.sunKeyLight.target.position.set(focusX, 0, focusZ);
    this.sunKeyLight.target.updateMatrixWorld();

    // Position Sky Dome & Sun/Moon cleanly around focus point inside camera.far (never clipped!)
    this.skyDome.position.set(focusX, 0, focusZ);
    const celestialDist = 76;
    const sunX = focusX + Math.cos(sunRad) * celestialDist;
    const sunY = Math.sin(sunRad) * celestialDist;
    const sunZ = focusZ - 28;
    this.sunDisc.position.set(sunX, sunY, sunZ);
    this.sunHalo.position.set(sunX, sunY, sunZ);
    const sunVisible = sunSin > -0.1;
    this.sunDisc.visible = sunVisible;
    this.sunHalo.visible = sunVisible;
    (this.sunDisc.material as THREE.MeshBasicMaterial).color.copy(_sunDiscCol);
    (this.sunHalo.material as THREE.MeshBasicMaterial).opacity = sunVisible
      ? THREE.MathUtils.clamp((sunSin + 0.1) * 0.45, 0.05, 0.26)
      : 0;

    const moonRad = sunRad + Math.PI;
    this.moonDisc.position.set(
      focusX + Math.cos(moonRad) * celestialDist,
      Math.sin(moonRad) * celestialDist,
      focusZ - 24
    );
    this.moonDisc.visible = Math.sin(moonRad) > -0.08;

    // Apply continuously interpolated light colors, intensities & fog
    this.sunKeyLight.intensity = atm.sunInt;
    this.hemiLight.intensity = atm.hemiInt;
    this.scene.environmentIntensity = atm.envInt;
    this.renderer.toneMappingExposure = atm.exposure;

    (this.scene.background as THREE.Color).copy(_skyColor);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(_skyColor);
      this.scene.fog.near = this.fogNear;
      this.scene.fog.far = this.fogFar;
    }
    this.hemiLight.color.copy(_hemiSky);
    this.hemiLight.groundColor.copy(_hemiGround);
    this.sunKeyLight.color.copy(_sunColor);

    // Smoothly modulate city night windows, shop banners, streetlights & villa gate lamps
    const emissiveGlow = nightFactor * 1.48;
    for (const mat of this.cityBundle.nightEmissiveMaterials) {
      const floor = typeof mat.userData.minEmissive === 'number' ? mat.userData.minEmissive : 0;
      mat.emissiveIntensity = Math.max(floor, emissiveGlow);
    }

    _cA.setHex(0x94a3b8);
    _cB.setHex(0xffecad);
    this.cityBundle.streetBulbMat.color.copy(_cA).lerp(_cB, nightFactor);
    this.cityBundle.streetLightPoolMat.opacity = Math.max(0, (nightFactor - 0.08) * 0.94);
    for (const lampMat of this.homeBundle.exteriorLampMaterials) {
      lampMat.color.copy(_cA).lerp(_cB, nightFactor);
    }

    // Dynamic nearest city streetlamp lights: move 3 real PointLights to the closest poles around player!
    const lampIntensity = nightFactor > 0.12 ? nightFactor * 22.0 : 0;
    if (lampIntensity > 0) {
      const movedSinceSnap = Math.hypot(
        focusX - this.lastStreetLightFocus.x,
        focusZ - this.lastStreetLightFocus.y
      );
      if (force || movedSinceSnap > 3.5) {
        this.lastStreetLightFocus.set(focusX, focusZ);
        let b0 = 1e9, b1 = 1e9, b2 = 1e9;
        let i0 = 0, i1 = 0, i2 = 0;
        const spots = this.cityBundle.lampWorldSpots;
        for (let i = 0; i < spots.length; i++) {
          const dx = spots[i][0] - focusX;
          const dz = spots[i][1] - focusZ;
          const d2 = dx * dx + dz * dz;
          if (d2 < b0) {
            b2 = b1; i2 = i1;
            b1 = b0; i1 = i0;
            b0 = d2; i0 = i;
          } else if (d2 < b1) {
            b2 = b1; i2 = i1;
            b1 = d2; i1 = i;
          } else if (d2 < b2) {
            b2 = d2; i2 = i;
          }
        }
        const picked = [i0, i1, i2];
        for (let k = 0; k < this.streetPoolLights.length; k++) {
          const pt = spots[picked[k]] ?? [focusX, focusZ];
          this.streetPoolLights[k].position.set(pt[0], 5.1, pt[1]);
        }
      }
    }
    for (let k = 0; k < this.streetPoolLights.length; k++) {
      this.streetPoolLights[k].intensity = lampIntensity;
    }

    // Smart Car Headlights: Strictly OFF when parked or daytime; ON when driving at dusk/night or manually toggled!
    const shouldLightsBeOn = this.isDriving && (this.manualHeadlights || nightFactor > 0.42);
    this.headlightsOn = shouldLightsBeOn;
    this.car.headlightMat.color.setHex(shouldLightsBeOn ? 0xfff8dc : 0x526074);
    this.car.headlightGlow.visible = shouldLightsBeOn;
    if (!this.isDriving) {
      this.car.brakeLightMat.color.setHex(0x591216);
    }

    // Warm interior villa lamps & exterior porch lamp stay brightly inviting at dusk/night
    this.roomAccentLight.intensity = 5.2 + nightFactor * 8.0;
    this.livingLampLight.intensity = 5.0 + nightFactor * 8.0;
    this.porchLight.intensity = nightFactor * 14.0;

    if (this.renderer.shadowMap.enabled) {
      const nowMs = performance.now();
      const movedDist = Math.hypot(focusX - this.lastShadowPos.x, focusZ - this.lastShadowPos.y);
      if (
        force ||
        ((movedDist > 4.0 || Math.abs(orbitAngle - this.lastShadowSunAngle) > 0.04) &&
          nowMs - this.lastShadowUpdateMs > 380)
      ) {
        this.renderer.shadowMap.needsUpdate = true;
        this.lastShadowPos.set(focusX, focusZ);
        this.lastShadowSunAngle = orbitAngle;
        this.lastShadowUpdateMs = nowMs;
      }
    }
  }

  private updateMainGate(delta: number) {
    let shadowDirty = false;

    // 1. Main Front Compound Gate (Double-leaf iron & teak gate)
    const gateTarget = this.gateIsOpen ? 1 : 0;
    const prevGate = this.gateOpenProgress;
    this.gateOpenProgress = THREE.MathUtils.damp(this.gateOpenProgress, gateTarget, 6.4, delta);
    if (Math.abs(this.gateOpenProgress - gateTarget) < 0.004) this.gateOpenProgress = gateTarget;
    this.homeBundle.gateCollider.disabled = this.gateIsOpen || this.gateOpenProgress > 0.2;
    if (Math.abs(this.gateOpenProgress - prevGate) > 0.0005) {
      const angle = this.gateOpenProgress * 1.54;
      this.homeBundle.gateLeftPivot.rotation.y = -angle;
      this.homeBundle.gateRightPivot.rotation.y = angle;
      shadowDirty = true;
    }

    // 2. Villa Front Entrance Door (Swings cleanly inward into Living Room)
    const frontTarget = this.frontDoorIsOpen ? 1 : 0;
    const prevFront = this.frontDoorProgress;
    this.frontDoorProgress = THREE.MathUtils.damp(this.frontDoorProgress, frontTarget, 7.2, delta);
    if (Math.abs(this.frontDoorProgress - frontTarget) < 0.004) this.frontDoorProgress = frontTarget;
    this.homeBundle.frontDoorCollider.disabled = this.frontDoorIsOpen || this.frontDoorProgress > 0.2;
    if (Math.abs(this.frontDoorProgress - prevFront) > 0.0005) {
      this.homeBundle.frontDoorPivot.rotation.y = -this.frontDoorProgress * 1.55;
      shadowDirty = true;
    }

    // 3. Bedroom Studio Door (Swings cleanly inward into Bedroom)
    const bedDoorTarget = this.bedroomDoorIsOpen ? 1 : 0;
    const prevBedDoor = this.bedroomDoorProgress;
    this.bedroomDoorProgress = THREE.MathUtils.damp(this.bedroomDoorProgress, bedDoorTarget, 7.2, delta);
    if (Math.abs(this.bedroomDoorProgress - bedDoorTarget) < 0.004) this.bedroomDoorProgress = bedDoorTarget;
    this.homeBundle.bedroomDoorCollider.disabled = this.bedroomDoorIsOpen || this.bedroomDoorProgress > 0.2;
    if (Math.abs(this.bedroomDoorProgress - prevBedDoor) > 0.0005) {
      this.homeBundle.bedroomDoorPivot.rotation.y = this.bedroomDoorProgress * 1.55;
    }

    // 4. Backyard Rear Garden Gate (Double-leaf gate leading onto South Ring Avenue)
    const backTarget = this.backGateIsOpen ? 1 : 0;
    const prevBack = this.backGateProgress;
    this.backGateProgress = THREE.MathUtils.damp(this.backGateProgress, backTarget, 6.4, delta);
    if (Math.abs(this.backGateProgress - backTarget) < 0.004) this.backGateProgress = backTarget;
    this.homeBundle.backGateCollider.disabled = this.backGateIsOpen || this.backGateProgress > 0.2;
    if (Math.abs(this.backGateProgress - prevBack) > 0.0005) {
      const bAngle = this.backGateProgress * 1.54;
      this.homeBundle.backGateLeftPivot.rotation.y = bAngle;
      this.homeBundle.backGateRightPivot.rotation.y = -bAngle;
      shadowDirty = true;
    }

    // 5. Interactive Kitchen Refrigerator Door (True Open/Close Toggle — stays open until closed!)
    const fridgeTarget = this.fridgeIsOpen ? 1 : 0;
    const prevFridge = this.fridgeOpenProgress;
    this.fridgeOpenProgress = THREE.MathUtils.damp(this.fridgeOpenProgress, fridgeTarget, 7.5, delta);
    if (Math.abs(this.fridgeOpenProgress - fridgeTarget) < 0.004) this.fridgeOpenProgress = fridgeTarget;
    if (Math.abs(this.fridgeOpenProgress - prevFridge) > 0.0005) {
      this.homeBundle.fridgeDoorPivot.rotation.y = -this.fridgeOpenProgress * 1.52;
    }

    // 6. Interactive Double-Door Bedroom Wardrobe (Swings both doors wide to reveal full interior!)
    const wardTarget = this.wardrobeIsOpen ? 1 : 0;
    const prevWard = this.wardrobeOpenProgress;
    this.wardrobeOpenProgress = THREE.MathUtils.damp(this.wardrobeOpenProgress, wardTarget, 7.2, delta);
    if (Math.abs(this.wardrobeOpenProgress - wardTarget) < 0.004) this.wardrobeOpenProgress = wardTarget;
    if (Math.abs(this.wardrobeOpenProgress - prevWard) > 0.0005) {
      const wAngle = this.wardrobeOpenProgress * 1.78;
      this.homeBundle.wardrobeLeftPivot.rotation.y = wAngle;
      this.homeBundle.wardrobeRightPivot.rotation.y = -wAngle;
    }

    if (shadowDirty && this.renderer.shadowMap.enabled) {
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onWindowResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onVisibilityChange = () => {
    this.tabHidden = document.hidden;
    if (!this.tabHidden) {
      this.clock.getDelta();
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebGLContextLost(true);
  };

  private onContextRestored = () => {
    this.callbacks.onWebGLContextLost(false);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (e.code === 'KeyH' && !e.repeat && this.isDriving) {
      sound.playCarHorn();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.activePointerId !== null) return;
    this.activePointerId = e.pointerId;
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;
    this.lookGlideVelYaw = 0;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.activePointerId !== e.pointerId) return;
    const rawDx = e.clientX - this.lastPointer.x;
    const rawDy = e.clientY - this.lastPointer.y;

    const dx = this.isCssRotated ? rawDy : rawDx;
    const dy = this.isCssRotated ? -rawDx : rawDy;

    // SILKY BALANCED PUBG-STYLE SCREEN TURN (effortless & fluid — neither stiff nor wildly loose!)
    const sensScale = this.lookSensitivity === 'LOW' ? 0.68 : this.lookSensitivity === 'FAST' ? 1.42 : 1.0;
    const clampedDx = THREE.MathUtils.clamp(dx, -110, 110);
    const clampedDy = THREE.MathUtils.clamp(dy, -85, 85);

    const sensX = (this.isDriving ? 0.0038 : 0.0044) * sensScale;
    const sensY = (this.isDriving ? 0.0024 : 0.003) * sensScale;

    const deltaYaw = -clampedDx * sensX;
    this.targetCameraYaw += deltaYaw;
    // Gentle micro-glide momentum (tightly capped so it feels buttery smooth without over-spinning!)
    this.lookGlideVelYaw = THREE.MathUtils.clamp(deltaYaw * 16, -2.4, 2.4);

    const pitchDir = this.cameraMode === 'FIRST_PERSON' && !this.isDriving ? -1 : 1;
    this.targetCameraPitch = THREE.MathUtils.clamp(
      this.targetCameraPitch + clampedDy * sensY * pitchDir,
      this.isDriving ? 0.1 : this.cameraMode === 'FIRST_PERSON' ? -0.82 : 0.12,
      this.isDriving ? 0.52 : this.cameraMode === 'FIRST_PERSON' ? 0.82 : 0.58
    );

    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.activePointerId !== e.pointerId) return;
    this.activePointerId = null;
  };

  private onWindowResize = () => {
    this.resize();
  };

  // ===== PUBLIC ENGINE CONTROLS =====
  public resize(explicitW?: number, explicitH?: number) {
    if (this.disposed) return;
    const width = explicitW ?? (this.container.clientWidth || window.innerWidth);
    const height = explicitH ?? (this.container.clientHeight || window.innerHeight);
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  public setCssRotated(rotated: boolean) {
    this.isCssRotated = rotated;
  }

  public setLookSensitivity(sens: LookSensitivity) {
    this.lookSensitivity = sens;
  }

  public setTimeOfDay(hours: number) {
    this.timeOfDayHours = ((hours % 24) + 24) % 24;
    this.updateDayNightCycle(0, true);
  }

  public toggleHeadlights(): boolean {
    this.manualHeadlights = !this.manualHeadlights;
    this.updateDayNightCycle(0, false);
    return this.headlightsOn;
  }

  public toggleFridge(): boolean {
    this.fridgeIsOpen = !this.fridgeIsOpen;
    this.lastPromptKey = '';
    return this.fridgeIsOpen;
  }

  public toggleWardrobe(): boolean {
    this.wardrobeIsOpen = !this.wardrobeIsOpen;
    this.lastPromptKey = '';
    return this.wardrobeIsOpen;
  }

  public toggleMainGate(): boolean {
    this.gateIsOpen = !this.gateIsOpen;
    this.lastPromptKey = '';
    return this.gateIsOpen;
  }

  public toggleFrontDoor(): boolean {
    this.frontDoorIsOpen = !this.frontDoorIsOpen;
    this.lastPromptKey = '';
    return this.frontDoorIsOpen;
  }

  public toggleBedroomDoor(): boolean {
    this.bedroomDoorIsOpen = !this.bedroomDoorIsOpen;
    this.lastPromptKey = '';
    return this.bedroomDoorIsOpen;
  }

  public toggleBackGate(): boolean {
    this.backGateIsOpen = !this.backGateIsOpen;
    this.lastPromptKey = '';
    return this.backGateIsOpen;
  }

  public setGraphicsQuality(quality: GraphicsQuality) {
    this.quality = quality;
    const dpr = window.devicePixelRatio || 1;

    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.sunKeyLight.castShadow = false;
      this.camera.far = 96;
      this.fogNear = 42;
      this.fogFar = 90;
    } else if (quality === 'LOW') {
      // Ultra Cool Phone Mode: 30 FPS, 0.75x DPR, tight vision streaming & horizon fog
      this.renderer.setPixelRatio(Math.min(dpr, 0.75));
      this.renderer.shadowMap.enabled = false;
      this.sunKeyLight.castShadow = false;
      this.camera.far = 92;
      this.fogNear = 40;
      this.fogFar = 86;
    } else if (quality === 'MEDIUM') {
      // Balanced Cool Mode: 36 FPS, 0.95x DPR, 512 cached shadows
      this.renderer.setPixelRatio(Math.min(dpr, 0.95));
      this.renderer.shadowMap.enabled = true;
      this.sunKeyLight.castShadow = true;
      this.sunKeyLight.shadow.mapSize.set(512, 512);
      this.sunKeyLight.shadow.map?.dispose();
      this.sunKeyLight.shadow.map = null;
      this.camera.far = 122;
      this.fogNear = 56;
      this.fogFar = 116;
    } else {
      // Smart High Mode (Zero Overheat!): 45 FPS cap, 1.2x DPR, 768 cached shadows
      this.renderer.setPixelRatio(Math.min(dpr, 1.2));
      this.renderer.shadowMap.enabled = true;
      this.sunKeyLight.castShadow = true;
      this.sunKeyLight.shadow.mapSize.set(768, 768);
      this.sunKeyLight.shadow.map?.dispose();
      this.sunKeyLight.shadow.map = null;
      this.camera.far = 152;
      this.fogNear = 72;
      this.fogFar = 146;
    }

    this.camera.updateProjectionMatrix();
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = this.fogNear;
      this.scene.fog.far = this.fogFar;
    }

    const bumpStrength = quality === 'LOW' ? 0 : quality === 'MEDIUM' ? 0.01 : 0.015;
    for (const mat of this.bumpMaterials) {
      mat.bumpScale = bumpStrength;
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.updateVisionStreaming(true);
  }

  public setRenderPaused(paused: boolean) {
    this.renderPaused = paused;
    if (!paused) {
      this.clock.getDelta();
    }
  }

  public setJoystickInput(x: number, y: number, sprint: boolean) {
    this.joystick.x = x;
    this.joystick.y = y;
    this.joystick.sprint = sprint;
  }

  public setDrivePedals(throttle: number, brake: number) {
    this.drivePedals.throttle = throttle;
    this.drivePedals.brake = brake;
  }

  public spawnInsideBedroom() {
    if (this.isDriving) {
      this.exitCar(false);
    }
    this.activeShootStall = null;
    this.cameraMode = this.preferredViewMode;
    this.playerPos.copy(this.homeBundle.spawnPos);
    this.walkVelX = 0;
    this.walkVelZ = 0;
    this.cameraYaw = this.targetCameraYaw = 0.06;
    this.cameraPitch = this.targetCameraPitch = this.cameraMode === 'FIRST_PERSON' ? -0.04 : 0.25;
    this.vlogger.root.position.copy(this.playerPos);
    this.vlogger.root.visible = this.cameraMode === 'CHASE';
    this.camera.position.set(this.playerPos.x, EYE_HEIGHT, this.playerPos.z);
    _currentLookAt.set(this.playerPos.x, EYE_HEIGHT - 0.08, this.playerPos.z - 6);
    this.lastPromptKey = '';
    this.renderer.shadowMap.needsUpdate = true;
  }

  public enterCar() {
    if (this.isDriving) return;
    this.isDriving = true;
    this.carSpeed = 0;
    this.walkVelX = 0;
    this.walkVelZ = 0;
    this.vlogger.root.visible = false;
    this.cameraYaw = this.targetCameraYaw = this.carYaw;
    this.cameraPitch = this.targetCameraPitch = 0.24;
    this.lastPromptKey = '';
    this.callbacks.onProximityChange(null);
    this.callbacks.onDrivingChange(true);
  }

  public exitCar(placeBesideCar = true) {
    if (!this.isDriving) return;
    this.isDriving = false;
    this.manualHeadlights = false;
    this.headlightsOn = false;
    this.carSpeed = 0;
    this.drivePedals.throttle = 0;
    this.drivePedals.brake = 0;
    this.car.headlightMat.color.setHex(0x526074);
    this.car.headlightGlow.visible = false;
    this.car.brakeLightMat.color.setHex(0x591216);

    if (placeBesideCar) {
      // Pick the cleanest unobstructed exit spot around the SUV (left -> right -> rear -> front)
      const cosY = Math.cos(this.carYaw);
      const sinY = Math.sin(this.carYaw);
      const candidates: [number, number][] = [
        [-cosY * 2.1, sinY * 2.1],
        [cosY * 2.1, -sinY * 2.1],
        [sinY * 3.1, cosY * 3.1],
        [-sinY * 3.1, -cosY * 3.1],
      ];
      let chosenX = this.carPos.x - cosY * 2.1;
      let chosenZ = this.carPos.z + sinY * 2.1;
      for (const [ox, oz] of candidates) {
        const tx = this.carPos.x + ox;
        const tz = this.carPos.z + oz;
        const [rx, rz] = this.resolveCollision(tx, tz, 0.36);
        if (Math.hypot(rx - tx, rz - tz) < 0.15) {
          chosenX = rx;
          chosenZ = rz;
          break;
        }
      }
      this.playerPos.set(chosenX, 0, chosenZ);
      this.cameraYaw = this.targetCameraYaw = this.carYaw;
      this.cameraPitch = this.targetCameraPitch = this.preferredViewMode === 'FIRST_PERSON' ? -0.04 : 0.24;
    }

    this.cameraMode = this.preferredViewMode;
    this.vlogger.root.position.copy(this.playerPos);
    this.vlogger.root.visible = this.cameraMode === 'CHASE';
    this.lastPromptKey = '';
    this.callbacks.onDrivingChange(false);
  }

  public setActiveWaypoint(offerId: string | null) {
    this.activeOfferId = offerId;
    const stall = offerId ? this.stalls.find((s) => s.offer.id === offerId) : null;
    if (stall) {
      this.waypointBeacon.position.set(stall.interactPos.x, 18, stall.interactPos.z);
      this.waypointBeacon.visible = true;
    } else {
      this.waypointBeacon.visible = false;
    }
    this.refreshStallBeacons();
  }

  public setGameProgression(level: number, activeOfferId: string | null, ownedGear: string[]) {
    this.currentLevel = level;
    this.activeOfferId = activeOfferId;

    this.vlogger.micMesh.visible = ownedGear.includes('collar_mic');
    this.vlogger.ringLightMesh.visible = ownedGear.includes('pro_gimbal');
    this.scootyMesh.visible = ownedGear.includes('vlog_scooty');

    this.setActiveWaypoint(activeOfferId);
  }

  private refreshStallBeacons() {
    for (const stall of this.stalls) {
      const unlocked = stall.offer.requiredLevel <= this.currentLevel;
      stall.lockBadgeMesh.visible = !unlocked;
      const mat = stall.beaconMesh.material as THREE.MeshBasicMaterial;
      if (stall.offer.id === this.activeOfferId) {
        mat.color.setHex(0x10b981);
      } else if (unlocked) {
        mat.color.setHex(0xf59e0b);
      } else {
        mat.color.setHex(0x64748b);
      }
    }
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    if (mode === 'FIRST_PERSON' || mode === 'CHASE') {
      this.preferredViewMode = mode;
      if (!this.isDriving) {
        this.cameraPitch = this.targetCameraPitch = mode === 'FIRST_PERSON' ? -0.04 : 0.28;
      }
    }
    this.vlogger.root.visible = !this.isDriving && mode === 'CHASE';
  }

  public setMovementLocked(locked: boolean) {
    this.movementLocked = locked;
  }

  public enterShootCamera(offerId: string) {
    if (this.isDriving) {
      this.exitCar(true);
    }
    const stall = this.stalls.find((s) => s.offer.id === offerId) || null;
    this.activeShootStall = stall;
    this.shootCameraShot = 'INTRO';
    this.memeShakeTimer = 0;
    if (stall) {
      this.playerPos.copy(stall.interactPos);
      this.vlogger.root.position.copy(this.playerPos);
      this.roomAccentLight.position.copy(stall.lightAnchorPos);
    }
    this.cameraMode = 'SHOOT';
    this.vlogger.root.visible = false;
    this.movementLocked = true;
  }

  public setShootCameraShot(shot: ShootCameraShot) {
    this.shootCameraShot = shot;
  }

  public triggerMemeShake() {
    this.memeShakeTimer = 0.65;
  }

  public exitShootCamera() {
    if (this.activeShootStall) {
      if (this.activeShootStall.pourStream) {
        this.activeShootStall.pourStream.visible = false;
      }
      this.activeShootStall.servePlate.position.set(0.02, 0.98, 0.24);
    }
    this.activeShootStall = null;
    this.shootCameraShot = 'INTRO';
    this.memeShakeTimer = 0;
    this.cameraMode = this.preferredViewMode;
    this.vlogger.root.visible = !this.isDriving && this.cameraMode === 'CHASE';
    this.movementLocked = false;
  }

  private resolveCollision(nextX: number, nextZ: number, radius: number): [number, number] {
    let x = THREE.MathUtils.clamp(nextX, CITY_LAYOUT.minX + radius, CITY_LAYOUT.maxX - radius);
    let z = THREE.MathUtils.clamp(nextZ, CITY_LAYOUT.minZ + radius, CITY_LAYOUT.maxZ - radius);

    for (let pass = 0; pass < 2; pass++) {
      for (const obs of this.worldColliders) {
        if (obs.disabled) continue;
        const minX = obs.minX - radius;
        const maxX = obs.maxX + radius;
        const minZ = obs.minZ - radius;
        const maxZ = obs.maxZ + radius;

        if (x > minX && x < maxX && z > minZ && z < maxZ) {
          const dxMin = Math.abs(x - minX);
          const dxMax = Math.abs(maxX - x);
          const dzMin = Math.abs(z - minZ);
          const dzMax = Math.abs(maxZ - z);
          const smallest = Math.min(dxMin, dxMax, dzMin, dzMax);
          if (smallest === dxMin) x = minX;
          else if (smallest === dxMax) x = maxX;
          else if (smallest === dzMin) z = minZ;
          else z = maxZ;
        }
      }
    }
    return [x, z];
  }

  private updateSmoothLook(delta: number) {
    // Subtle natural release glide (decays quickly at 14/s -> buttery smooth, never spins wildly!)
    if (this.activePointerId === null && Math.abs(this.lookGlideVelYaw) > 0.01) {
      this.targetCameraYaw += this.lookGlideVelYaw * delta;
      this.lookGlideVelYaw = THREE.MathUtils.damp(this.lookGlideVelYaw, 0, 14, delta);
    } else if (this.activePointerId !== null) {
      this.lookGlideVelYaw = THREE.MathUtils.damp(this.lookGlideVelYaw, 0, 18, delta);
    }

    // Fluid, natural camera interpolation (15.5 gives silky smoothness with zero lag)
    this.cameraYaw = THREE.MathUtils.damp(this.cameraYaw, this.targetCameraYaw, 15.5, delta);
    this.cameraPitch = THREE.MathUtils.damp(this.cameraPitch, this.targetCameraPitch, 16.5, delta);
  }

  private updateDriving(delta: number) {
    if (this.movementLocked) {
      this.carSpeed = THREE.MathUtils.damp(this.carSpeed, 0, 6, delta);
      return;
    }

    let throttleInput = this.drivePedals.throttle - this.drivePedals.brake;
    if (Math.abs(this.joystick.y) > 0.1) {
      throttleInput += -this.joystick.y;
    }
    if (this.keys['KeyW'] || this.keys['ArrowUp']) throttleInput += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) throttleInput -= 1;
    throttleInput = THREE.MathUtils.clamp(throttleInput, -1, 1);

    let steerInput = -this.joystick.x;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) steerInput += 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) steerInput -= 1;
    steerInput = THREE.MathUtils.clamp(steerInput, -1, 1);

    const shapedSteer = Math.sign(steerInput) * Math.pow(Math.abs(steerInput), 1.45);
    this.carSteerAngle = THREE.MathUtils.damp(this.carSteerAngle, shapedSteer * 0.48, 9, delta);
    this.car.frontLeftSteer.rotation.y = this.carSteerAngle;
    this.car.frontRightSteer.rotation.y = this.carSteerAngle;

    const maxFwd = 22.0;
    const maxRev = -8.0;
    if (throttleInput > 0.05) {
      const accel = this.carSpeed < 0 ? 28 : 13.0;
      this.carSpeed = Math.min(maxFwd, this.carSpeed + throttleInput * accel * delta);
      this.car.brakeLightMat.color.setHex(0x991b1b);
    } else if (throttleInput < -0.05) {
      const decel = this.carSpeed > 0.5 ? 26 : 10.0;
      this.carSpeed = Math.max(maxRev, this.carSpeed + throttleInput * decel * delta);
      this.car.brakeLightMat.color.setHex(0xff2e2e);
    } else {
      this.carSpeed = THREE.MathUtils.damp(this.carSpeed, 0, 2.8, delta);
      this.car.brakeLightMat.color.setHex(0xb91c1c);
    }

    if (Math.abs(this.carSpeed) > 0.15) {
      const speedFactor = Math.min(1, Math.abs(this.carSpeed) / 4.5);
      // Slight steering reduction at high speeds for stable highway cruising
      const highSpeedCalm = 1 - Math.min(0.32, Math.abs(this.carSpeed) / 55);
      const turnRate = 2.05 * speedFactor * highSpeedCalm * Math.sign(this.carSpeed);
      this.carYaw += shapedSteer * turnRate * delta;
    }

    const vx = -Math.sin(this.carYaw) * this.carSpeed * delta;
    const vz = -Math.cos(this.carYaw) * this.carSpeed * delta;
    const prevX = this.carPos.x;
    const prevZ = this.carPos.z;
    // Free 360° driving across the entire expanded city including South Ring Road (house walls naturally block house entry!)
    const [rx, rz] = this.resolveCollision(this.carPos.x + vx, this.carPos.z + vz, 1.24);

    const moved = Math.hypot(rx - prevX, rz - prevZ);
    const expected = Math.hypot(vx, vz);
    if (expected > 0.01 && moved < expected * 0.42) {
      this.carSpeed *= 0.62;
    }

    this.carPos.x = rx;
    this.carPos.z = rz;
    this.car.root.position.copy(this.carPos);
    this.car.root.rotation.y = this.carYaw;

    const wheelDelta = (this.carSpeed * delta) / 0.41;
    for (const w of this.car.wheelMeshes) {
      w.rotation.x -= wheelDelta;
    }

    this.playerPos.copy(this.carPos);

    // Smoothly align camera behind car while driving if player isn't actively dragging look
    if (this.activePointerId === null && Math.abs(this.carSpeed) > 0.6) {
      let yawDiff = this.carYaw - this.targetCameraYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      this.targetCameraYaw += yawDiff * Math.min(1, 3.8 * delta);
    }
  }

  private updateWalking(delta: number) {
    if (this.movementLocked) {
      this.walkVelX = THREE.MathUtils.damp(this.walkVelX, 0, 14, delta);
      this.walkVelZ = THREE.MathUtils.damp(this.walkVelZ, 0, 14, delta);
      this.headBobAmount = THREE.MathUtils.damp(this.headBobAmount, 0, 10, delta);
      return;
    }

    if (this.keys['KeyQ']) this.targetCameraYaw += 1.65 * delta;
    if (this.keys['KeyE']) this.targetCameraYaw -= 1.65 * delta;

    let inputX = this.joystick.x;
    let inputZ = this.joystick.y;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) inputX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) inputX += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) inputZ -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) inputZ += 1;

    const rawMag = Math.min(1, Math.hypot(inputX, inputZ));
    // Crisp zero-lag PUBG analog ramp (VirtualJoystick already applies deadzone cleanly!)
    const analogMag = rawMag > 0.02 ? rawMag : 0;

    const inHouse = this.playerPos.z > 32.5 && this.playerPos.x >= -11.5 && this.playerPos.x <= 7.5;
    const isSprinting = this.keys['ShiftLeft'] || this.joystick.sprint;
    const maxSpeed = inHouse ? (isSprinting ? 3.8 : 2.75) : (isSprinting ? 6.8 : 4.25);

    let desiredVx = 0;
    let desiredVz = 0;
    if (analogMag > 0.01) {
      _moveDir.set(inputX, 0, inputZ).normalize();
      _moveDir.applyAxisAngle(_yAxis, this.cameraYaw);
      desiredVx = _moveDir.x * maxSpeed * analogMag;
      desiredVz = _moveDir.z * maxSpeed * analogMag;
    }

    // Snappy PUBG-grade velocity response (zero floaty ice-skating, crisp instant stops!)
    const accelK = analogMag > 0.01 ? 20.0 : 26.0;
    this.walkVelX = THREE.MathUtils.damp(this.walkVelX, desiredVx, accelK, delta);
    this.walkVelZ = THREE.MathUtils.damp(this.walkVelZ, desiredVz, accelK, delta);

    const speed = Math.hypot(this.walkVelX, this.walkVelZ);
    if (speed > 0.04) {
      const [rx, rz] = this.resolveCollision(
        this.playerPos.x + this.walkVelX * delta,
        this.playerPos.z + this.walkVelZ * delta,
        0.34
      );
      this.playerPos.x = rx;
      this.playerPos.z = rz;

      const targetYaw = Math.atan2(this.walkVelX, this.walkVelZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, 12 * delta);

      const normSpeed = Math.min(1, speed / maxSpeed);
      this.walkPhase += delta * (6.2 + normSpeed * 4.4);
      this.headBobAmount = THREE.MathUtils.damp(this.headBobAmount, normSpeed, 10, delta);

      const swing = Math.sin(this.walkPhase) * (0.28 + 0.24 * normSpeed);
      if (this.vloggerSkeletalRig) {
        this.vloggerSkeletalRig.applyVloggerPose(
          this.walkPhase,
          normSpeed,
          this.cameraMode === 'SHOOT'
        );
      } else {
        this.vlogger.leftLeg.rotation.x = swing;
        this.vlogger.rightLeg.rotation.x = -swing;
        this.vlogger.leftArm.rotation.x = -swing * 0.6;
      }
    } else {
      this.headBobAmount = THREE.MathUtils.damp(this.headBobAmount, 0, 10, delta);
      if (this.vloggerSkeletalRig) {
        this.vloggerSkeletalRig.applyVloggerPose(
          this.walkPhase,
          0,
          this.cameraMode === 'SHOOT'
        );
      } else {
        this.vlogger.leftLeg.rotation.x = THREE.MathUtils.damp(this.vlogger.leftLeg.rotation.x, 0, 10, delta);
        this.vlogger.rightLeg.rotation.x = THREE.MathUtils.damp(this.vlogger.rightLeg.rotation.x, 0, 10, delta);
        this.vlogger.leftArm.rotation.x = THREE.MathUtils.damp(this.vlogger.leftArm.rotation.x, 0, 10, delta);
      }
    }

    // Ground height lifts gently onto Villa interior plinth when walking inside
    const floorY = inHouse ? 0.12 : 0.02;
    this.vlogger.root.position.set(this.playerPos.x, floorY, this.playerPos.z);
    this.vlogger.root.rotation.y = this.playerYaw;
  }

  /**
   * Prevents 3rd-person walking & SUV driving cameras from EVER clipping inside walls,
   * ceilings, kitchen cabinets, bedroom furniture, or the SUV roof!
   */
  private clampCameraAgainstWorld(
    pivotX: number,
    pivotY: number,
    pivotZ: number,
    desired: THREE.Vector3,
    isInHouse: boolean,
    minY: number
  ) {
    const pad = 0.32;
    const steps = 14;
    let safeT = 1.0;

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const sx = pivotX + (desired.x - pivotX) * t;
      const sz = pivotZ + (desired.z - pivotZ) * t;
      let hit = false;
      for (let c = 0; c < this.worldColliders.length; c++) {
        const obs = this.worldColliders[c];
        if (obs.disabled) continue;
        if (
          sx > obs.minX - pad &&
          sx < obs.maxX + pad &&
          sz > obs.minZ - pad &&
          sz < obs.maxZ + pad
        ) {
          hit = true;
          break;
        }
      }
      if (hit) {
        safeT = Math.max(0.18, (i - 1) / steps);
        break;
      }
    }

    desired.x = pivotX + (desired.x - pivotX) * safeT;
    desired.z = pivotZ + (desired.z - pivotZ) * safeT;
    const maxY = isInHouse ? 3.28 : 16.0;
    desired.y = THREE.MathUtils.clamp(desired.y, minY, maxY);
  }

  private updateCamera(delta: number, elapsed: number) {
    if (this.cameraMode === 'SHOOT' && this.activeShootStall) {
      const s = this.activeShootStall;
      if (this.shootCameraShot === 'FOOD_CLOSEUP') {
        _desiredCamPos.copy(s.foodCloseupCamPos);
        _desiredLookAt.copy(s.foodCloseupLookAt);
      } else if (this.shootCameraShot === 'REACTION') {
        _desiredCamPos.copy(s.reactionCamPos);
        _desiredLookAt.copy(s.reactionLookAt);
      } else if (this.shootCameraShot === 'MEME_ZOOM') {
        // Punchy comedic zoom-in toward vendor's reaction face!
        _desiredCamPos.copy(s.reactionCamPos).lerp(s.reactionLookAt, 0.32);
        _desiredLookAt.copy(s.reactionLookAt);
      } else {
        _desiredCamPos.copy(s.cameraPos);
        _desiredLookAt.copy(s.cameraLookAt);
      }

      // Authentic handheld YouTube vlog camera micro-breathing motion
      _desiredCamPos.x += Math.sin(elapsed * 1.9) * 0.025;
      _desiredCamPos.y += Math.cos(elapsed * 2.5) * 0.018;

      // High-energy comedic screen shake on "FAA!! FAA!!" / savage roast hits!
      if (this.memeShakeTimer > 0) {
        this.memeShakeTimer = Math.max(0, this.memeShakeTimer - delta);
        const amp = (this.memeShakeTimer / 0.65) * 0.085;
        _desiredCamPos.x += Math.sin(elapsed * 58) * amp;
        _desiredCamPos.y += Math.cos(elapsed * 66) * amp;
      }

      const dampSpeed = this.shootCameraShot === 'MEME_ZOOM' ? 16 : 6.8;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, dampSpeed, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, dampSpeed, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, dampSpeed, delta);
      _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _desiredLookAt.x, dampSpeed + 2, delta);
      _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _desiredLookAt.y, dampSpeed + 2, delta);
      _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _desiredLookAt.z, dampSpeed + 2, delta);
      this.camera.lookAt(_currentLookAt);
      return;
    } else if (this.cameraMode === 'HOME_DESK') {
      _desiredCamPos.set(-9.1, 1.5, 36.6);
      _desiredLookAt.set(-10.35, 1.32, 36.6);
    } else if (this.isDriving) {
      const speedExtra = Math.min(1.3, Math.abs(this.carSpeed) * 0.055);
      const dist = 6.2 + speedExtra;
      const horiz = Math.cos(this.cameraPitch) * dist;
      const vert = Math.sin(this.cameraPitch) * dist + 1.55;
      _desiredCamPos.set(
        this.carPos.x + Math.sin(this.cameraYaw) * horiz,
        this.carPos.y + vert,
        this.carPos.z + Math.cos(this.cameraYaw) * horiz
      );
      // Prevent chase camera from clipping walls, pillars, or SUV roof!
      this.clampCameraAgainstWorld(
        this.carPos.x,
        this.carPos.y + 1.45,
        this.carPos.z,
        _desiredCamPos,
        false,
        this.carPos.y + 1.92
      );
      _desiredLookAt.set(
        this.carPos.x - Math.sin(this.carYaw) * 2.4,
        this.carPos.y + 1.25,
        this.carPos.z - Math.cos(this.carYaw) * 2.4
      );

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, 12, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, 12, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, 12, delta);
      _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _desiredLookAt.x, 15, delta);
      _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _desiredLookAt.y, 15, delta);
      _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _desiredLookAt.z, 15, delta);
      this.camera.lookAt(_currentLookAt);
      return;
    } else if (this.cameraMode === 'FIRST_PERSON') {
      // Rock-solid PUBG first-person camera: ultra-subtle vertical step only, zero nauseating sideways sway!
      const bobY = Math.sin(this.walkPhase * 2) * 0.011 * this.headBobAmount;

      _desiredCamPos.set(
        this.playerPos.x,
        this.playerPos.y + EYE_HEIGHT + bobY,
        this.playerPos.z
      );

      const cosP = Math.cos(this.cameraPitch);
      const lookX = -Math.sin(this.cameraYaw) * cosP;
      const lookY = Math.sin(this.cameraPitch);
      const lookZ = -Math.cos(this.cameraYaw) * cosP;

      _desiredLookAt.set(
        _desiredCamPos.x + lookX * 6,
        _desiredCamPos.y + lookY * 6,
        _desiredCamPos.z + lookZ * 6
      );

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, 22, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, 22, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, 22, delta);
      _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _desiredLookAt.x, 28, delta);
      _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _desiredLookAt.y, 28, delta);
      _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _desiredLookAt.z, 28, delta);
      this.camera.lookAt(_currentLookAt);
      return;
    } else {
      // Collision-protected 3rd-person CHASE camera (tighter indoors, never clips walls/ceilings/furniture!)
      const inHouse =
        this.playerPos.z >= 32.6 &&
        this.playerPos.z <= 43.2 &&
        this.playerPos.x >= -11.4 &&
        this.playerPos.x <= 7.4;
      const dist = inHouse ? 2.25 : 3.5;
      const horiz = Math.cos(this.cameraPitch) * dist;
      const vert = Math.sin(this.cameraPitch) * dist + (inHouse ? 0.92 : 1.15);
      _desiredCamPos.set(
        this.playerPos.x + Math.sin(this.cameraYaw) * horiz,
        this.playerPos.y + vert,
        this.playerPos.z + Math.cos(this.cameraYaw) * horiz
      );
      this.clampCameraAgainstWorld(
        this.playerPos.x,
        this.playerPos.y + 1.4,
        this.playerPos.z,
        _desiredCamPos,
        inHouse,
        0.55
      );
      _desiredLookAt.set(this.playerPos.x, this.playerPos.y + 1.38, this.playerPos.z);
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, 14, delta);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, 14, delta);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, 14, delta);
    _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _desiredLookAt.x, 16, delta);
    _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _desiredLookAt.y, 16, delta);
    _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _desiredLookAt.z, 16, delta);
    this.camera.lookAt(_currentLookAt);
  }

  /**
   * Camera-Vision & Distance Chunk Streaming:
   * Only keeps props, trees, vehicles, enterable shops & rigged humans visible inside the player's
   * forward view cone and quality-scaled sight radius (with a 16m 360° close bubble for fast turns).
   */
  private updateVisionStreaming(force = false) {
    if (!force && (this.frameCounter & 3) !== 0) return;

    const camX = this.camera.position.x;
    const camZ = this.camera.position.z;
    this.camera.getWorldDirection(_camFwd);
    const fwdLen = Math.hypot(_camFwd.x, _camFwd.z);
    const fwdX = fwdLen > 0.001 ? _camFwd.x / fwdLen : 0;
    const fwdZ = fwdLen > 0.001 ? _camFwd.z / fwdLen : -1;

    const qualScale = this.quality === 'LOW' ? 0.68 : this.quality === 'MEDIUM' ? 0.92 : 1.18;
    const charCap = this.quality === 'LOW' ? 32 : this.quality === 'MEDIUM' ? 44 : 58;

    for (let i = 0; i < this.visionStreamItems.length; i++) {
      const item = this.visionStreamItems[i];
      if (item.dynamicPos) {
        item.x = item.obj.position.x;
        item.z = item.obj.position.z;
      }

      if (
        this.cameraMode === 'SHOOT' &&
        this.activeShootStall &&
        item.obj === this.activeShootStall.group
      ) {
        item.obj.visible = true;
        continue;
      }

      const dx = item.x - camX;
      const dz = item.z - camZ;
      const dSq = dx * dx + dz * dz;

      const maxR = item.isCharacter
        ? Math.min(charCap, item.maxDist * qualScale)
        : item.maxDist * qualScale;

      if (dSq > maxR * maxR) {
        item.obj.visible = false;
        continue;
      }

      if (dSq < 256) {
        item.obj.visible = true;
        continue;
      }

      const invD = 1 / Math.sqrt(dSq);
      const dot = (dx * fwdX + dz * fwdZ) * invD;
      item.obj.visible = dot > 0.12;
    }
  }

  private updateAmbientWorld(delta: number, elapsed: number) {
    this.frameCounter++;
    const px = this.isDriving ? this.carPos.x : this.playerPos.x;
    const pz = this.isDriving ? this.carPos.z : this.playerPos.z;

    this.homeBundle.fanBlades.rotation.y += delta * 6.0;
    this.homeBundle.livingFanBlades.rotation.y += delta * 5.4;

    // Spin ceiling fans & flicker coal embers inside nearby walk-in Indian shops only
    for (let i = 0; i < this.enterableShopsBundle.fanBlades.length; i++) {
      const f = this.enterableShopsBundle.fanBlades[i];
      const dx = f.wx - px;
      const dz = f.wz - pz;
      if (dx * dx + dz * dz < 1600) {
        f.group.rotation.y += delta * (4.8 + (i % 3) * 0.6);
      }
    }
    if ((this.frameCounter & 1) === 0) {
      for (let i = 0; i < this.enterableShopsBundle.emberMeshes.length; i++) {
        const e = this.enterableShopsBundle.emberMeshes[i];
        const dx = e.wx - px;
        const dz = e.wz - pz;
        if (dx * dx + dz * dz < 1600) {
          const em = e.mesh.material as THREE.MeshStandardMaterial;
          em.emissiveIntensity = 1.45 + Math.sin(elapsed * 7.5 + i * 1.9) * 0.35;
        }
      }
    }

    if (this.waypointBeacon.visible) {
      this.waypointBeacon.rotation.y += delta * 1.1;
    }

    // Move cruising traffic autos cleanly
    for (const t of this.trafficCars) {
      if (t.axis === 'z') {
        t.mesh.position.z += t.dir * t.speed * delta;
        if (t.dir > 0 && t.mesh.position.z > t.max) t.mesh.position.z = t.min;
        if (t.dir < 0 && t.mesh.position.z < t.min) t.mesh.position.z = t.max;
      } else {
        t.mesh.position.x += t.dir * t.speed * delta;
        if (t.dir > 0 && t.mesh.position.x > t.max) t.mesh.position.x = t.min;
        if (t.dir < 0 && t.mesh.position.x < t.min) t.mesh.position.x = t.max;
      }
    }

    // Animate walking footpath NPCs (strictly skipped when culled outside vision!)
    for (let i = 0; i < this.streetNpcs.length; i++) {
      const npc = this.streetNpcs[i];
      if (npc.walkAxis && npc.speed > 0) {
        if (npc.walkAxis === 'z') {
          npc.root.position.z += npc.dir * npc.speed * delta;
          if (npc.root.position.z > npc.max) {
            npc.dir = -1;
            npc.root.rotation.y = Math.PI;
          } else if (npc.root.position.z < npc.min) {
            npc.dir = 1;
            npc.root.rotation.y = 0;
          }
        } else {
          npc.root.position.x += npc.dir * npc.speed * delta;
          if (npc.root.position.x > npc.max) {
            npc.dir = -1;
            npc.root.rotation.y = -Math.PI / 2;
          } else if (npc.root.position.x < npc.min) {
            npc.dir = 1;
            npc.root.rotation.y = Math.PI / 2;
          }
        }
        if (!npc.root.visible) continue;
        const dx = npc.root.position.x - px;
        const dz = npc.root.position.z - pz;
        const dSq = dx * dx + dz * dz;
        if (dSq > 3000) continue;
        if (dSq > 780 && ((this.frameCounter + i) & 1) === 1) continue;

        const stridePhase = elapsed * 5.5 + npc.phase;
        if (npc.skeletalRig) {
          npc.skeletalRig.applyWalkPose(stridePhase, 0.85);
        } else {
          const stride = Math.sin(stridePhase) * 0.42;
          npc.leftLeg.rotation.x = stride;
          npc.rightLeg.rotation.x = -stride;
          npc.leftArm.rotation.x = -stride * 0.72;
          npc.rightArm.rotation.x = stride * 0.72;
        }
      }
    }

    // Animate visible enterable shopkeepers / halwais only
    for (let i = 0; i < this.enterableShopsBundle.shops.length; i++) {
      const shop = this.enterableShopsBundle.shops[i];
      if (!shop.shopkeeperRig || !shop.shopkeeperRig.root.visible) continue;
      const dx = shop.shopkeeperWorldPos.x - px;
      const dz = shop.shopkeeperWorldPos.z - pz;
      const dSq = dx * dx + dz * dz;
      if (dSq > 2400) continue;
      if (dSq > 625 && ((this.frameCounter + i) & 1) === 1) continue;

      if (shop.isCookingOutside) {
        shop.shopkeeperRig.applyVendorPose(elapsed, i * 1.3, false, false);
      } else {
        shop.shopkeeperRig.applyIdlePose(elapsed, i * 1.3);
      }
    }

    // Animate visible sitting & standing diners only
    for (let i = 0; i < this.eatingDiners.length; i++) {
      const diner = this.eatingDiners[i];
      if (!diner.root.visible) continue;
      const dx = diner.root.position.x - px;
      const dz = diner.root.position.z - pz;
      const dSq = dx * dx + dz * dz;
      if (dSq > 2200) continue;
      if (dSq > 576 && ((this.frameCounter + i) & 1) === 1) continue;

      if (diner.seated) {
        diner.rig.applySeatedEatingPose(elapsed, diner.phase);
      } else {
        diner.rig.applyStandingEatingPose(elapsed, diner.phase);
      }
    }

    // Gently bob beacons, steam puffs, nearby visible vendors & live cooking cutscenes!
    for (let i = 0; i < this.stalls.length; i++) {
      const s = this.stalls[i];
      if (!s.group.visible) continue;
      const isShootingHere = this.cameraMode === 'SHOOT' && this.activeShootStall === s;
      const dx = s.interactPos.x - px;
      const dz = s.interactPos.z - pz;
      if (isShootingHere || dx * dx + dz * dz < 900) {
        s.beaconMesh.position.y = 3.25 + Math.sin(elapsed * 2.8 + i) * 0.12;

        // Rising animated steam puffs over hot food (calibrated to Y = 0.94m human-scale counter!)
        for (const puff of s.steamPuffs) {
          const cycle = ((elapsed * (isShootingHere ? 1.1 : 0.65) + (puff.userData.phase as number)) % 2.4) / 2.4;
          puff.position.y = 1.15 + cycle * 0.72;
          const sc = 0.65 + cycle * 0.85;
          puff.scale.set(sc, sc, sc);
          (puff.material as THREE.MeshBasicMaterial).opacity = (1 - cycle) * (isShootingHere ? 0.34 : 0.18);
        }

        const vendorGlbRig = this.vendorSkeletalRigs.get(s);
        if (isShootingHere) {
          // LIVE ANIMATED STREET-FOOD PREPARATION & EXPRESSIVE VENDOR PERFORMANCE!
          const cookingActive = this.shootCameraShot === 'FOOD_CLOSEUP' || this.shootCameraShot === 'INTRO';
          const servingActive = this.shootCameraShot === 'REACTION' || this.shootCameraShot === 'MEME_ZOOM';

          if (vendorGlbRig) {
            vendorGlbRig.applyVendorPose(elapsed, i * 1.4, true, servingActive);
          } else {
            s.vendor.head.rotation.y = Math.sin(elapsed * 3.1) * 0.28;
            s.vendor.head.rotation.x = Math.sin(elapsed * 4.4) * 0.08;
            s.vendor.stirArm.rotation.x = -0.55 + Math.sin(elapsed * 6.5) * 0.34;
            s.vendor.leftArm.rotation.x = servingActive
              ? -0.92 + Math.sin(elapsed * 4.0) * 0.1
              : -0.35 + Math.cos(elapsed * 4.2) * 0.24;
          }

          if (s.prepKind === 'chai') {
            const pourWave = 0.5 + 0.5 * Math.sin(elapsed * 2.6);
            s.prepProp.position.y = THREE.MathUtils.damp(s.prepProp.position.y, 1.36 + pourWave * 0.2, 8, delta);
            s.prepProp.rotation.z = THREE.MathUtils.damp(s.prepProp.rotation.z, -0.25 - pourWave * 0.52, 8, delta);
            if (s.pourStream) {
              s.pourStream.visible = cookingActive && pourWave > 0.25;
              s.pourStream.scale.y = 0.75 + pourWave * 0.55;
            }
            if (s.tawaBun) {
              s.tawaBun.position.x = -0.02 + Math.sin(elapsed * 5.2) * 0.042;
              s.tawaBun.rotation.y = elapsed * 1.1;
            }
          } else if (s.prepKind === 'golgappa') {
            const dipWave = Math.sin(elapsed * 3.8);
            s.prepProp.position.y = THREE.MathUtils.damp(s.prepProp.position.y, 1.34 + dipWave * 0.1, 8, delta);
            if (s.pourStream) {
              s.pourStream.visible = cookingActive && dipWave > 0.1;
              s.pourStream.scale.y = 0.6 + Math.max(0, dipWave) * 0.65;
            }
          } else {
            s.prepProp.position.y = THREE.MathUtils.damp(s.prepProp.position.y, 1.18 + Math.abs(Math.sin(elapsed * 5.4)) * 0.11, 8, delta);
            s.prepProp.rotation.x = Math.sin(elapsed * 5.4) * 0.42;
          }

          // Smoothly slide & lift finished dish plate forward toward the vlogger camera!
          const targetPlateZ = servingActive ? 0.54 : 0.26;
          const targetPlateY = servingActive ? 1.1 : 0.98;
          s.servePlate.position.z = THREE.MathUtils.damp(s.servePlate.position.z, targetPlateZ, 6, delta);
          s.servePlate.position.y = THREE.MathUtils.damp(s.servePlate.position.y, targetPlateY, 6, delta);
        } else {
          if (vendorGlbRig) {
            vendorGlbRig.applyVendorPose(elapsed, i * 1.4, false, false);
          } else {
            s.vendor.head.rotation.y = Math.sin(elapsed * 1.4 + i) * 0.24;
            s.vendor.stirArm.rotation.x = -0.35 + Math.sin(elapsed * 3.2 + i) * 0.16;
            s.vendor.leftArm.rotation.x = -0.18 + Math.cos(elapsed * 2.2 + i) * 0.1;
          }
          if (s.pourStream) s.pourStream.visible = false;

          // Keep kettle/ladle/spatula grounded cleanly on stove/counter when not shooting!
          if (s.prepKind === 'chai') {
            s.prepProp.position.y = THREE.MathUtils.damp(s.prepProp.position.y, 1.15, 6, delta);
            s.prepProp.rotation.z = THREE.MathUtils.damp(s.prepProp.rotation.z, 0, 6, delta);
            if (s.tawaBun) {
              s.tawaBun.position.x = THREE.MathUtils.damp(s.tawaBun.position.x, -0.02, 5, delta);
            }
          } else if (s.prepKind === 'golgappa') {
            s.prepProp.position.y = THREE.MathUtils.damp(s.prepProp.position.y, 1.32, 6, delta);
          } else {
            s.prepProp.position.y = THREE.MathUtils.damp(s.prepProp.position.y, 1.13, 6, delta);
            s.prepProp.rotation.x = THREE.MathUtils.damp(s.prepProp.rotation.x, 0, 6, delta);
          }
          s.servePlate.position.z = THREE.MathUtils.damp(s.servePlate.position.z, 0.26, 6, delta);
          s.servePlate.position.y = THREE.MathUtils.damp(s.servePlate.position.y, 0.98, 6, delta);
        }
      }
    }
  }

  private checkProximity() {
    if (this.movementLocked) return;

    let prompt: ProximityPrompt | null = null;
    const px = this.isDriving ? this.carPos.x : this.playerPos.x;
    const pz = this.isDriving ? this.carPos.z : this.playerPos.z;
    const gateDist = Math.hypot(
      px - this.homeBundle.gateCenterPos.x,
      pz - this.homeBundle.gateCenterPos.z
    );
    const backGateDist = Math.hypot(
      px - this.homeBundle.backGatePos.x,
      pz - this.homeBundle.backGatePos.z
    );

    // While driving, show Open/Close Main Gate (or Backyard Gate) whenever approaching!
    if (this.isDriving) {
      if (gateDist < 8.4) {
        prompt = {
          kind: 'GATE',
          gateOpen: this.gateIsOpen,
          isOpen: this.gateIsOpen,
          label: this.gateIsOpen ? 'Close Main Gate' : 'Open Main Gate',
          sublabel: this.gateIsOpen ? 'Close Villa #14 compound gate' : 'Open Villa #14 main iron gate',
        };
      } else if (backGateDist < 6.5) {
        prompt = {
          kind: 'BACK_GATE',
          gateOpen: this.backGateIsOpen,
          isOpen: this.backGateIsOpen,
          label: this.backGateIsOpen ? 'Close Backyard Gate' : 'Open Backyard Gate',
          sublabel: this.backGateIsOpen ? 'Close rear garden gate' : 'Open rear garden gate',
        };
      }
      const key = prompt ? `${prompt.kind}:${prompt.isOpen ? 1 : 0}` : '';
      if (key !== this.lastPromptKey) {
        this.lastPromptKey = key;
        this.callbacks.onProximityChange(prompt);
      }
      return;
    }

    // Closest-wins proximity selection so doors, wardrobe, fridge, gates & car never overshadow each other!
    const candidates: { score: number; prompt: ProximityPrompt }[] = [];

    const deskDist = Math.hypot(px - this.homeBundle.deskPos.x, pz - this.homeBundle.deskPos.z);
    if (deskDist < 2.1) {
      candidates.push({
        score: deskDist,
        prompt: {
          kind: 'DESK',
          label: 'Use Studio PC',
          sublabel: 'Open Desktop OS · Offers & Shop',
        },
      });
    }

    const bedDist = Math.hypot(px - this.homeBundle.bedPos.x, pz - this.homeBundle.bedPos.z);
    if (bedDist < 2.0) {
      candidates.push({
        score: bedDist,
        prompt: {
          kind: 'BED',
          label: 'Rest & Chai Break',
          sublabel: 'Restore 100% Energy · Next Day',
        },
      });
    }

    const wardDist = Math.hypot(px - this.homeBundle.wardrobePos.x, pz - this.homeBundle.wardrobePos.z);
    if (wardDist < 2.25) {
      candidates.push({
        score: wardDist,
        prompt: {
          kind: 'WARDROBE',
          isOpen: this.wardrobeIsOpen,
          label: this.wardrobeIsOpen ? 'Close Wardrobe' : 'Open Wardrobe',
          sublabel: this.wardrobeIsOpen
            ? 'Shut bedroom almirah doors'
            : 'Inspect outfits, gear bag & shoes',
        },
      });
    }

    const bedDoorDist = Math.hypot(
      px - this.homeBundle.bedroomDoorPos.x,
      pz - this.homeBundle.bedroomDoorPos.z
    );
    if (bedDoorDist < 2.35) {
      candidates.push({
        score: bedDoorDist - 0.15,
        prompt: {
          kind: 'BEDROOM_DOOR',
          isOpen: this.bedroomDoorIsOpen,
          gateOpen: this.bedroomDoorIsOpen,
          label: this.bedroomDoorIsOpen ? 'Close Bedroom Door' : 'Open Bedroom Door',
          sublabel: this.bedroomDoorIsOpen ? 'Shut studio bedroom door' : 'Open door to TV Lounge',
        },
      });
    }

    const frontDoorDist = Math.hypot(
      px - this.homeBundle.frontDoorPos.x,
      pz - this.homeBundle.frontDoorPos.z
    );
    if (frontDoorDist < 2.55) {
      candidates.push({
        score: frontDoorDist - 0.15,
        prompt: {
          kind: 'FRONT_DOOR',
          isOpen: this.frontDoorIsOpen,
          gateOpen: this.frontDoorIsOpen,
          label: this.frontDoorIsOpen ? 'Close Front Door' : 'Open Front Door',
          sublabel: this.frontDoorIsOpen ? 'Close Villa #14 main door' : 'Step out to Front Garden',
        },
      });
    }

    const fridgeDist = Math.hypot(px - this.homeBundle.fridgePos.x, pz - this.homeBundle.fridgePos.z);
    if (fridgeDist < 2.3) {
      candidates.push({
        score: fridgeDist,
        prompt: {
          kind: 'FRIDGE',
          isOpen: this.fridgeIsOpen,
          label: this.fridgeIsOpen ? 'Close Kitchen Fridge' : 'Open Kitchen Fridge',
          sublabel: this.fridgeIsOpen
            ? 'Shut refrigerator door'
            : 'Grab Chilled Mango Lassi · +35 Energy',
        },
      });
    }

    if (gateDist < 6.0) {
      candidates.push({
        score: gateDist - 0.35,
        prompt: {
          kind: 'GATE',
          gateOpen: this.gateIsOpen,
          isOpen: this.gateIsOpen,
          label: this.gateIsOpen ? 'Close Main Gate' : 'Open Main Gate',
          sublabel: this.gateIsOpen ? 'Close Villa #14 compound gate' : 'Open Villa #14 main gate',
        },
      });
    }

    if (backGateDist < 3.6) {
      candidates.push({
        score: backGateDist - 0.25,
        prompt: {
          kind: 'BACK_GATE',
          gateOpen: this.backGateIsOpen,
          isOpen: this.backGateIsOpen,
          label: this.backGateIsOpen ? 'Close Backyard Gate' : 'Open Backyard Gate',
          sublabel: this.backGateIsOpen
            ? 'Close rear garden gate'
            : 'Open gate to South Ring Avenue',
        },
      });
    }

    const carDist = Math.hypot(px - this.carPos.x, pz - this.carPos.z);
    if (carDist < 3.5) {
      candidates.push({
        score: carDist,
        prompt: {
          kind: 'CAR_ENTER',
          label: 'Drive Your SUV',
          sublabel: 'Cruise Green Park & explore city',
        },
      });
    }

    let bestStallDist = 4.4;
    let bestStall: StallInstance | null = null;
    for (const s of this.stalls) {
      const d = Math.hypot(px - s.interactPos.x, pz - s.interactPos.z);
      if (d < bestStallDist) {
        bestStallDist = d;
        bestStall = s;
      }
    }
    if (bestStall) {
      const locked = bestStall.offer.requiredLevel > this.currentLevel;
      candidates.push({
        score: bestStallDist,
        prompt: {
          kind: 'STALL',
          offer: bestStall.offer,
          locked,
          label: locked
            ? `Locked (Need Lv.${bestStall.offer.requiredLevel})`
            : `Shoot Vlog: ${bestStall.offer.outletName}`,
          sublabel: locked
            ? `Grow subscribers to unlock ${bestStall.offer.dishName}`
            : `${bestStall.offer.dishName} · ${bestStall.offer.vendorName}`,
        },
      });
    }

    let bestShopDist = 4.2;
    let bestShop: EnterableShopInstance | null = null;
    for (const shop of this.enterableShopsBundle.shops) {
      const d = Math.hypot(px - shop.interactPos.x, pz - shop.interactPos.z);
      const dSk = Math.hypot(px - shop.shopkeeperWorldPos.x, pz - shop.shopkeeperWorldPos.z);
      const minD = Math.min(d, dSk);
      if (minD < bestShopDist) {
        bestShopDist = minD;
        bestShop = shop;
      }
    }
    if (bestShop) {
      candidates.push({
        score: bestShopDist,
        prompt: {
          kind: 'SHOPKEEPER',
          shopId: bestShop.id,
          shopName: bestShop.shopName,
          shopkeeperName: bestShop.shopkeeperName,
          greetingLine: bestShop.greetingLine,
          greetingMood: bestShop.greetingMood,
          label: `Talk: ${bestShop.shopkeeperName}`,
          sublabel: `${bestShop.shopName} · Walk Inside`,
        },
      });
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => a.score - b.score);
      prompt = candidates[0].prompt;
    }

    const key = prompt
      ? `${prompt.kind}:${prompt.offer?.id ?? prompt.shopId ?? ''}:${prompt.locked ? 1 : 0}:${prompt.isOpen ? 1 : 0}`
      : '';
    if (key !== this.lastPromptKey) {
      this.lastPromptKey = key;
      this.callbacks.onProximityChange(prompt);
    }
  }

  private emitTelemetry(nowMs: number) {
    if (nowMs - this.lastTelemetryTime < 125) return; // ~8Hz throttled HUD & MiniMap sync
    this.lastTelemetryTime = nowMs;
    const x = this.isDriving ? this.carPos.x : this.playerPos.x;
    const z = this.isDriving ? this.carPos.z : this.playerPos.z;
    const heading = this.isDriving ? this.carYaw : this.cameraYaw;
    const inHouse = !this.isDriving && z > 32.5 && x >= -11.5 && x <= 7.5;
    this.callbacks.onTelemetry({
      x,
      z,
      heading,
      carX: this.carPos.x,
      carZ: this.carPos.z,
      isDriving: this.isDriving,
      headlightsOn: this.headlightsOn,
      speedKmh: Math.round(Math.abs(this.carSpeed) * 3.6),
      district: getDistrictName(x, z),
      inHouse,
      formattedTime: formatGameClock(this.timeOfDayHours),
      timePhase: getTimePhase(this.timeOfDayHours),
      timeHours: this.timeOfDayHours,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = (now = performance.now()) => {
      if (this.disposed) return;

      if (this.tabHidden || this.renderPaused) {
        sound.stopAmbient();
        this.frameId = window.setTimeout(() => {
          if (!this.disposed) this.frameId = requestAnimationFrame(tick);
        }, 140);
        return;
      }

      // Smart Thermal Frame Pacing: LOW 30 FPS, MEDIUM 36 FPS, SMART HIGH 45 FPS (zero overheat!)
      if (!this.isSoftwareGl) {
        const minIntervalMs =
          this.quality === 'LOW' ? 33.3 : this.quality === 'MEDIUM' ? 27.7 : 22.2;
        if (now - this.lastRenderTime < minIntervalMs) {
          this.frameId = requestAnimationFrame(tick);
          return;
        }
        this.lastRenderTime = now;
      }

      const delta = Math.min(this.clock.getDelta(), 0.08);
      const elapsed = this.clock.elapsedTime;

      this.updateSmoothLook(delta);
      this.updateMainGate(delta);
      if (this.isDriving) {
        this.updateDriving(delta);
      } else {
        this.updateWalking(delta);
      }
      this.updateDayNightCycle(delta);
      this.updateCamera(delta, elapsed);
      this.updateAmbientWorld(delta, elapsed);
      this.updateVisionStreaming(this.frameCounter === 1);
      this.updateSpatialAudio(delta);
      this.checkProximity();
      this.emitTelemetry(now);

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(() => tick(performance.now()));
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    this.frameId = requestAnimationFrame(tick);
  }

  private updateSpatialAudio(delta: number) {
    const px = this.isDriving ? this.carPos.x : this.playerPos.x;
    const pz = this.isDriving ? this.carPos.z : this.playerPos.z;
    const inHouse = !this.isDriving && pz > 32.8 && pz < 43.2 && px >= -11.5 && px <= 7.5;

    let nearRoad = false;
    for (const rz of CITY_LAYOUT.ewRoadsZ) {
      if (Math.abs(pz - rz) < 10) {
        nearRoad = true;
        break;
      }
    }
    if (!nearRoad) {
      for (const rx of CITY_LAYOUT.nsRoadsX) {
        if (Math.abs(px - rx) < 10) {
          nearRoad = true;
          break;
        }
      }
    }

    let nearStall = false;
    for (const s of this.stalls) {
      const dx = s.interactPos.x - px;
      const dz = s.interactPos.z - pz;
      if (dx * dx + dz * dz < 110) {
        nearStall = true;
        break;
      }
    }

    let nearTrafficDist = 999;
    for (const t of this.trafficCars) {
      const d = Math.hypot(t.mesh.position.x - px, t.mesh.position.z - pz);
      if (d < nearTrafficDist) nearTrafficDist = d;
    }

    const walkSpeed = Math.hypot(this.walkVelX, this.walkVelZ);
    sound.updateAmbientEnvironment({
      inHouse,
      isDriving: this.isDriving,
      speedKmh: Math.abs(this.carSpeed) * 3.6,
      timeHours: this.timeOfDayHours,
      nearRoad,
      nearStall,
      nearTrafficDist,
      isWalking: !this.isDriving && !this.movementLocked && walkSpeed > 0.45,
      delta,
    });
  }

  public dispose() {
    this.disposed = true;
    sound.stopAmbient();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onWindowResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (!obj.userData?.sharedGlbAsset) {
          obj.geometry?.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m || m.userData?.sharedGlbAsset) continue;
          const std = m as THREE.MeshStandardMaterial;
          std.map?.dispose();
          std.bumpMap?.dispose();
          std.emissiveMap?.dispose();
          m.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
