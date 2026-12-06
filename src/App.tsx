import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Car,
  Coffee,
  CupSoda,
  DoorClosed,
  DoorOpen,
  Home,
  Lightbulb,
  LogOut,
  Map as MapIcon,
  MessageCircle,
  Monitor,
  Shirt,
  Video,
} from 'lucide-react';
import { CityMapModal } from './components/CityMapModal';
import { ComedyShootOverlay } from './components/ComedyShootOverlay';
import { DeskModal } from './components/DeskModal';
import { GameHud } from './components/GameHud';
import { MiniMap } from './components/MiniMap';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { UploadSimulator } from './components/UploadSimulator';
import { VirtualJoystick } from './components/VirtualJoystick';
import { GEAR_SHOP, getLevelForFollowers } from './data/gameData';
import {
  CameraMode,
  FoodWorldEngine,
  GraphicsQuality,
  LookSensitivity,
  MapTelemetry,
  ProximityPrompt,
  ShootCameraShot,
} from './three/FoodWorldEngine';
import {
  FoodOffer,
  GameScreen,
  PlayerState,
  PublishedVlog,
  ShootSummary,
} from './types/game';
import { sound } from './utils/sound';

const STORAGE_KEY = 'chaat_camera_action_3d_save_v1';
const QUALITY_STORAGE_KEY = 'chaat_camera_action_3d_quality_v1';
const SENS_STORAGE_KEY = 'chaat_camera_action_3d_sens_v1';

const INITIAL_TELEMETRY: MapTelemetry = {
  x: -6.2,
  z: 37.8,
  heading: 0,
  carX: 7.6,
  carZ: 23.4,
  isDriving: false,
  headlightsOn: false,
  speedKmh: 0,
  district: 'Villa Bedroom Studio',
  inHouse: true,
  formattedTime: '03:36 PM',
  timePhase: 'DAY',
  timeHours: 15.6,
};

function loadSavedSensitivity(): LookSensitivity {
  try {
    const saved = window.localStorage.getItem(SENS_STORAGE_KEY);
    if (saved === 'LOW' || saved === 'NORMAL' || saved === 'FAST') return saved;
  } catch {
    // Ignore
  }
  return 'NORMAL';
}

function detectDefaultQuality(): GraphicsQuality {
  try {
    const saved = window.localStorage.getItem(QUALITY_STORAGE_KEY);
    if (saved === 'LOW' || saved === 'MEDIUM' || saved === 'HIGH') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  const isTouchOrMobile =
    (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) ||
    /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  return isTouchOrMobile ? 'LOW' : 'MEDIUM';
}

function createInitialPlayer(channelName: string): PlayerState {
  return {
    channelName,
    day: 1,
    followers: 0,
    cash: 250,
    energy: 100,
    maxEnergy: 100,
    totalViews: 0,
    ownedGear: [],
    history: [],
    completedOfferIds: [],
  };
}

function loadSavedPlayer(): PlayerState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerState;
    if (typeof parsed.followers !== 'number' || typeof parsed.channelName !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function requestMobileLandscape() {
  const isPortraitOrTouch =
    window.innerHeight > window.innerWidth ||
    window.matchMedia?.('(pointer: coarse)').matches;
  if (!isPortraitOrTouch) return;

  try {
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    if (!document.fullscreenElement) {
      if (docEl.requestFullscreen) {
        docEl.requestFullscreen().catch(() => {});
      } else if (docEl.webkitRequestFullscreen) {
        docEl.webkitRequestFullscreen().catch(() => {});
      }
    }
  } catch {
    // Fullscreen may be blocked inside embedded frames; CSS rotation fallback handles it smoothly
  }

  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    orientation?.lock?.('landscape').catch(() => {});
  } catch {
    // Orientation lock unsupported on iOS/iframe; CSS rotation fallback handles it seamlessly
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FoodWorldEngine | null>(null);
  const pedalsRef = useRef({ gas: false, brake: false });

  const [savedSnapshot, setSavedSnapshot] = useState<PlayerState | null>(() => loadSavedPlayer());
  const [player, setPlayer] = useState<PlayerState>(() => createInitialPlayer('@ChaatWithAdi'));
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [deskOpen, setDeskOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState<CameraMode>('FIRST_PERSON');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() =>
    detectDefaultQuality()
  );
  const [lookSensitivity, setLookSensitivity] = useState<LookSensitivity>(() =>
    loadSavedSensitivity()
  );
  const [autoLandscape, setAutoLandscape] = useState(true);
  const [muted, setMuted] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const [telemetry, setTelemetry] = useState<MapTelemetry>(INITIAL_TELEMETRY);
  const [isDriving, setIsDriving] = useState(false);
  const [gasPressed, setGasPressed] = useState(false);
  const [brakePressed, setBrakePressed] = useState(false);

  const [viewport, setViewport] = useState(() => ({
    w: window.innerWidth,
    h: window.innerHeight,
  }));

  const [activeOffer, setActiveOffer] = useState<FoodOffer | null>(null);
  const [shootOffer, setShootOffer] = useState<FoodOffer | null>(null);
  const [shootSummary, setShootSummary] = useState<ShootSummary | null>(null);
  const [proximity, setProximity] = useState<ProximityPrompt | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const qualityRef = useRef<GraphicsQuality>(graphicsQuality);
  const sensRef = useRef<LookSensitivity>(lookSensitivity);
  useEffect(() => {
    qualityRef.current = graphicsQuality;
  }, [graphicsQuality]);
  useEffect(() => {
    sensRef.current = lookSensitivity;
  }, [lookSensitivity]);

  const inGame = screen !== 'TITLE_MENU';
  const isCssRotated = inGame && autoLandscape && viewport.h > viewport.w;
  const stageWidth = isCssRotated ? viewport.h : viewport.w;
  const stageHeight = isCssRotated ? viewport.w : viewport.h;
  const anyOverlayOpen = deskOpen || settingsOpen || mapOpen;

  const currentLevel = getLevelForFollowers(player.followers);

  const showNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((curr) => (curr === msg ? null : curr));
    }, 3800);
  }, []);

  const syncPedals = useCallback((gas: boolean, brake: boolean) => {
    pedalsRef.current = { gas, brake };
    setGasPressed(gas);
    setBrakePressed(brake);
    engineRef.current?.setDrivePedals(gas ? 1 : 0, brake ? 1 : 0);
  }, []);

  // Track viewport size & orientation changes for seamless landscape handling
  useEffect(() => {
    const updateViewport = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);
    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
    };
  }, []);

  // Mount Three.js WebGL Engine ONLY when playing (0% GPU usage on Title Menu!)
  useEffect(() => {
    if (!inGame) {
      if (engineRef.current) {
        engineRef.current.dispose();
        engineRef.current = null;
      }
      return;
    }

    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new FoodWorldEngine(container, qualityRef.current, {
      onProximityChange: (prompt) => setProximity(prompt),
      onTelemetry: (data) => setTelemetry(data),
      onDrivingChange: (driving) => {
        setIsDriving(driving);
        if (!driving) {
          pedalsRef.current = { gas: false, brake: false };
          setGasPressed(false);
          setBrakePressed(false);
        }
      },
      onWebGLContextLost: (lost) => setContextLost(lost),
    });
    engineRef.current = engine;
    engine.setLookSensitivity(sensRef.current);
    engine.spawnInsideBedroom();

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [inGame]);

  // Keep engine aspect ratio & rotated touch mapping synced
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setCssRotated(isCssRotated);
    engine.resize(stageWidth, stageHeight);
  }, [inGame, isCssRotated, stageWidth, stageHeight]);

  // Sync player level, active target beacon, and 3D gear meshes
  useEffect(() => {
    engineRef.current?.setGameProgression(
      currentLevel.level,
      activeOffer?.id ?? null,
      player.ownedGear
    );
  }, [inGame, currentLevel.level, activeOffer?.id, player.ownedGear]);

  // Lock movement & pause GPU rendering whenever modals or upload screens cover the world
  useEffect(() => {
    const locked = screen !== 'WORLD_PLAY' || anyOverlayOpen;
    engineRef.current?.setMovementLocked(locked);
    engineRef.current?.setRenderPaused(anyOverlayOpen || screen === 'EDIT_UPLOAD');
    if (locked) {
      syncPedals(false, false);
    }
  }, [screen, anyOverlayOpen, syncPedals]);

  // Save career progress
  useEffect(() => {
    if (inGame) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
        setSavedSnapshot(player);
      } catch {
        // Ignore storage errors
      }
    }
  }, [player, inGame]);

  const handleChangeGraphics = (quality: GraphicsQuality) => {
    sound.playClick();
    setGraphicsQuality(quality);
    try {
      window.localStorage.setItem(QUALITY_STORAGE_KEY, quality);
    } catch {
      // Ignore storage errors
    }
    engineRef.current?.setGraphicsQuality(quality);
    showNotice(
      quality === 'LOW'
        ? 'Low Graphics — Ultra Cool mode (30 FPS, shadows off).'
        : quality === 'MEDIUM'
          ? 'Medium Graphics — Balanced cached shadows (36 FPS).'
          : 'Smart High Graphics — Crisp HD & cached shadows capped at 45 FPS (cool phone).'
    );
  };

  const handleChangeSensitivity = (sens: LookSensitivity) => {
    sound.playClick();
    setLookSensitivity(sens);
    try {
      window.localStorage.setItem(SENS_STORAGE_KEY, sens);
    } catch {
      // Ignore
    }
    engineRef.current?.setLookSensitivity(sens);
  };

  const handleJumpTimeOfDay = (hours: number) => {
    sound.playClick();
    engineRef.current?.setTimeOfDay(hours);
    setSettingsOpen(false);
  };

  const handleJoystickChange = useCallback((x: number, y: number, sprint: boolean) => {
    engineRef.current?.setJoystickInput(x, y, sprint);
  }, []);

  const handleStartNew = (channelName: string) => {
    if (autoLandscape) {
      requestMobileLandscape();
    }
    const fresh = createInitialPlayer(channelName);
    setPlayer(fresh);
    setActiveOffer(null);
    setShootOffer(null);
    setShootSummary(null);
    setDeskOpen(false);
    setSettingsOpen(false);
    setMapOpen(false);
    setIsDriving(false);
    setTelemetry(INITIAL_TELEMETRY);
    setCameraMode('FIRST_PERSON');
    sound.playNotification();
    setScreen('WORLD_PLAY');
    showNotice('Welcome home! Check Offers at PC Desk, walk through Living Room to your Garden Car & explore the city!');
  };

  const handleContinue = () => {
    if (!savedSnapshot) return;
    if (autoLandscape) {
      requestMobileLandscape();
    }
    setPlayer(savedSnapshot);
    setActiveOffer(null);
    setShootOffer(null);
    setShootSummary(null);
    setDeskOpen(false);
    setSettingsOpen(false);
    setMapOpen(false);
    setIsDriving(false);
    setTelemetry(INITIAL_TELEMETRY);
    setCameraMode('FIRST_PERSON');
    sound.playClick();
    setScreen('WORLD_PLAY');
  };

  const handleResetGame = () => {
    sound.playClick();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setSavedSnapshot(null);
    setActiveOffer(null);
    setShootOffer(null);
    setShootSummary(null);
    setDeskOpen(false);
    setSettingsOpen(false);
    setMapOpen(false);
    setIsDriving(false);
    setProximity(null);
    setScreen('TITLE_MENU');
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.muted = next;
    if (!next) sound.playClick();
  };

  const handleToggleCameraMode = () => {
    sound.playClick();
    const next: CameraMode = cameraMode === 'FIRST_PERSON' ? 'CHASE' : 'FIRST_PERSON';
    setCameraMode(next);
    engineRef.current?.setCameraMode(next);
  };

  const handleRestAtHome = useCallback(() => {
    sound.playNotification();
    setPlayer((prev) => ({
      ...prev,
      day: prev.day + 1,
      energy: prev.maxEnergy,
    }));
    showNotice('Rested with hot adrak chai! Energy restored to 100%.');
  }, [showNotice]);

  const handleBuyGear = (gearId: string) => {
    const item = GEAR_SHOP.find((g) => g.id === gearId);
    if (!item || player.ownedGear.includes(gearId) || player.cash < item.cost) return;
    sound.playCash();
    setPlayer((prev) => ({
      ...prev,
      cash: prev.cash - item.cost,
      ownedGear: [...prev.ownedGear, gearId],
    }));
    showNotice(`Equipped ${item.name} in 3D!`);
  };

  const handleAcceptAndTravel = (offer: FoodOffer) => {
    sound.playClick();
    setActiveOffer(offer);
    setDeskOpen(false);
    engineRef.current?.setActiveWaypoint(offer.id);
    engineRef.current?.setCameraMode(cameraMode);
    showNotice(
      `GPS set to ${offer.outletName} (${offer.location})! Walk to your Garden Car Parking & follow the green beacon.`
    );
  };

  const handleSelectMapWaypoint = (offer: FoodOffer) => {
    sound.playClick();
    setActiveOffer(offer);
    engineRef.current?.setActiveWaypoint(offer.id);
    setMapOpen(false);
    showNotice(`GPS Beacon locked onto ${offer.outletName} in ${offer.location}!`);
  };

  const handleExitCar = useCallback(() => {
    sound.playClick();
    syncPedals(false, false);
    engineRef.current?.exitCar(true);
    showNotice('Stepped out of your car.');
  }, [showNotice, syncPedals]);

  const startStallShoot = useCallback(
    (offer: FoodOffer) => {
      if (offer.requiredLevel > currentLevel.level) {
        sound.playCringe();
        showNotice(`Locked! Reach Level ${offer.requiredLevel} subscribers first.`);
        return;
      }

      const hasScooty = player.ownedGear.includes('vlog_scooty');
      const baseFare = hasScooty ? Math.round(offer.travelCost * 0.5) : offer.travelCost;
      const actualFare = offer.requiredLevel === 1 && player.cash < baseFare ? 0 : baseFare;
      const actualEnergy = hasScooty ? Math.max(12, offer.energyCost - 10) : offer.energyCost;

      if (player.energy < actualEnergy) {
        sound.playCringe();
        showNotice('Low Energy! Drive back home and rest on your Bedroom Bed.');
        return;
      }
      if (player.cash < actualFare) {
        sound.playCringe();
        showNotice(`Need ₹${actualFare} expenses! Shoot a Level 1 street stall first.`);
        return;
      }

      setPlayer((prev) => ({
        ...prev,
        cash: prev.cash - actualFare,
        energy: Math.max(0, prev.energy - actualEnergy),
      }));

      sound.playRecStart();
      setShootOffer(offer);
      engineRef.current?.enterShootCamera(offer.id);
      setScreen('SHOOT_COMEDY');
    },
    [currentLevel.level, player.cash, player.energy, player.ownedGear, showNotice]
  );

  const handleToggleFridge = useCallback(() => {
    const opened = engineRef.current?.toggleFridge() ?? false;
    if (opened) {
      sound.playNotification();
      setPlayer((prev) => ({
        ...prev,
        energy: Math.min(prev.maxEnergy, prev.energy + 35),
      }));
      showNotice('Fridge opened! Grabbed Chilled Mango Lassi (+35 Energy). Tap again to close.');
    } else {
      sound.playGateSound(false);
      showNotice('Kitchen Fridge closed.');
    }
  }, [showNotice]);

  const handleToggleWardrobe = useCallback(() => {
    const opened = engineRef.current?.toggleWardrobe() ?? false;
    sound.playGateSound(opened);
    showNotice(opened ? 'Wardrobe opened!' : 'Wardrobe closed.');
  }, [showNotice]);

  const handleToggleHeadlights = useCallback(() => {
    sound.playClick();
    const isOn = engineRef.current?.toggleHeadlights() ?? false;
    showNotice(isOn ? 'SUV Headlights ON.' : 'SUV Headlights OFF.');
  }, [showNotice]);

  const handleToggleMainGate = useCallback(() => {
    const opened = engineRef.current?.toggleMainGate() ?? false;
    sound.playGateSound(opened);
    showNotice(opened ? 'Main Gate opened!' : 'Main Gate closed.');
  }, [showNotice]);

  const handleToggleFrontDoor = useCallback(() => {
    const opened = engineRef.current?.toggleFrontDoor() ?? false;
    sound.playGateSound(opened);
    showNotice(opened ? 'Front Door opened!' : 'Front Door closed.');
  }, [showNotice]);

  const handleToggleBedroomDoor = useCallback(() => {
    const opened = engineRef.current?.toggleBedroomDoor() ?? false;
    sound.playGateSound(opened);
    showNotice(opened ? 'Bedroom Door opened!' : 'Bedroom Door closed.');
  }, [showNotice]);

  const handleToggleBackGate = useCallback(() => {
    const opened = engineRef.current?.toggleBackGate() ?? false;
    sound.playGateSound(opened);
    showNotice(opened ? 'Backyard Gate opened!' : 'Backyard Gate closed.');
  }, [showNotice]);

  const handleShootCameraShot = useCallback((shot: ShootCameraShot) => {
    engineRef.current?.setShootCameraShot(shot);
  }, []);

  const handleTriggerMemeShake = useCallback(() => {
    engineRef.current?.triggerMemeShake();
  }, []);

  const handleProximityAction = useCallback(() => {
    if (!proximity || screen !== 'WORLD_PLAY' || anyOverlayOpen) return;
    if (proximity.kind === 'DESK') {
      sound.playClick();
      setDeskOpen(true);
      engineRef.current?.setCameraMode('HOME_DESK');
    } else if (proximity.kind === 'BED') {
      handleRestAtHome();
    } else if (proximity.kind === 'FRIDGE') {
      handleToggleFridge();
    } else if (proximity.kind === 'WARDROBE') {
      handleToggleWardrobe();
    } else if (proximity.kind === 'GATE') {
      handleToggleMainGate();
    } else if (proximity.kind === 'FRONT_DOOR') {
      handleToggleFrontDoor();
    } else if (proximity.kind === 'BEDROOM_DOOR') {
      handleToggleBedroomDoor();
    } else if (proximity.kind === 'BACK_GATE') {
      handleToggleBackGate();
    } else if (proximity.kind === 'CAR_ENTER') {
      sound.playClick();
      engineRef.current?.enterCar();
      showNotice('Engine started! Use Joystick / WASD + Gas & Brake pedals to drive.');
    } else if (proximity.kind === 'STALL' && proximity.offer) {
      startStallShoot(proximity.offer);
    } else if (proximity.kind === 'SHOPKEEPER' && proximity.greetingLine) {
      sound.playClick();
      const speakerName = proximity.shopkeeperName || 'Shopkeeper';
      showNotice(`${speakerName}: "${proximity.greetingLine}"`);
      void sound.speakExpressiveLine(proximity.greetingLine, {
        speaker: 'shopkeeper',
        speakerName,
        mood: proximity.greetingMood || 'cheerful',
      });
    }
  }, [
    anyOverlayOpen,
    handleRestAtHome,
    handleToggleBackGate,
    handleToggleBedroomDoor,
    handleToggleFridge,
    handleToggleFrontDoor,
    handleToggleMainGate,
    handleToggleWardrobe,
    proximity,
    screen,
    showNotice,
    startStallShoot,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyM' && screen === 'WORLD_PLAY' && !deskOpen && !settingsOpen) {
        e.preventDefault();
        sound.playClick();
        setMapOpen((open) => !open);
        return;
      }
      if (e.code === 'KeyH' && screen === 'WORLD_PLAY' && !anyOverlayOpen && isDriving) {
        e.preventDefault();
        handleToggleHeadlights();
        return;
      }
      if (
        e.code === 'KeyG' &&
        screen === 'WORLD_PLAY' &&
        !anyOverlayOpen &&
        (proximity?.kind === 'GATE' || proximity?.kind === 'BACK_GATE')
      ) {
        e.preventDefault();
        if (proximity.kind === 'BACK_GATE') handleToggleBackGate();
        else handleToggleMainGate();
        return;
      }
      if (e.code === 'KeyF' && screen === 'WORLD_PLAY' && !anyOverlayOpen) {
        if (isDriving) {
          if (proximity?.kind === 'GATE') {
            e.preventDefault();
            handleToggleMainGate();
            return;
          }
          if (proximity?.kind === 'BACK_GATE') {
            e.preventDefault();
            handleToggleBackGate();
            return;
          }
          e.preventDefault();
          handleExitCar();
          return;
        }
        if (proximity) {
          e.preventDefault();
          handleProximityAction();
        }
      }
      if (e.code === 'Escape') {
        if (settingsOpen) {
          setSettingsOpen(false);
        } else if (mapOpen) {
          setMapOpen(false);
        } else if (deskOpen) {
          setDeskOpen(false);
          engineRef.current?.setCameraMode(cameraMode);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    anyOverlayOpen,
    cameraMode,
    deskOpen,
    handleExitCar,
    handleProximityAction,
    handleToggleBackGate,
    handleToggleHeadlights,
    handleToggleMainGate,
    isDriving,
    mapOpen,
    proximity,
    screen,
    settingsOpen,
  ]);

  const handleFinishShoot = (summary: ShootSummary) => {
    setShootSummary(summary);
    setScreen('EDIT_UPLOAD');
  };

  const handlePublishComplete = (vlog: PublishedVlog, newTotalFollowers: number) => {
    setPlayer((prev) => ({
      ...prev,
      followers: newTotalFollowers,
      cash: prev.cash + vlog.cashEarned,
      totalViews: prev.totalViews + vlog.views,
      history: [vlog, ...prev.history],
      completedOfferIds:
        shootOffer && !prev.completedOfferIds.includes(shootOffer.id)
          ? [...prev.completedOfferIds, shootOffer.id]
          : prev.completedOfferIds,
    }));
  };

  const handleReturnToWorld = () => {
    sound.playClick();
    engineRef.current?.exitShootCamera();
    engineRef.current?.setActiveWaypoint(null);
    setCameraMode('FIRST_PERSON');
    setShootOffer(null);
    setShootSummary(null);
    setActiveOffer(null);
    setScreen('WORLD_PLAY');
    showNotice('Vlog live! Open the City Map or drive home for new offers.');
  };

  const handleReturnHome = () => {
    sound.playClick();
    syncPedals(false, false);
    engineRef.current?.spawnInsideBedroom();
    setCameraMode('FIRST_PERSON');
    showNotice('Returned to your Home Bedroom Studio.');
  };

  // Clean Menu Screen (NO 3D rendered behind it at all!)
  if (!inGame) {
    return (
      <div className="relative h-screen w-screen overflow-hidden bg-[#0B0D12] select-none">
        <TitleScreen
          hasSavedGame={Boolean(savedSnapshot)}
          savedChannelName={savedSnapshot?.channelName}
          savedFollowers={savedSnapshot?.followers}
          graphicsQuality={graphicsQuality}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
          onOpenSettings={() => {
            sound.playClick();
            setSettingsOpen(true);
          }}
        />

        {settingsOpen && (
          <SettingsModal
            graphicsQuality={graphicsQuality}
            lookSensitivity={lookSensitivity}
            muted={muted}
            cameraMode={cameraMode}
            autoLandscape={autoLandscape}
            inGame={false}
            onChangeGraphics={handleChangeGraphics}
            onChangeSensitivity={handleChangeSensitivity}
            onToggleMute={handleToggleMute}
            onToggleCameraMode={handleToggleCameraMode}
            onToggleAutoLandscape={() => {
              sound.playClick();
              setAutoLandscape((v) => !v);
            }}
            onClose={() => {
              sound.playClick();
              setSettingsOpen(false);
            }}
          />
        )}
      </div>
    );
  }

  const renderProximityIcon = () => {
    if (!proximity) return <Video className="h-3.5 w-3.5 shrink-0" />;
    if (proximity.kind === 'CAR_ENTER') return <Car className="h-3.5 w-3.5 shrink-0" />;
    if (proximity.kind === 'DESK') return <Monitor className="h-3.5 w-3.5 shrink-0" />;
    if (proximity.kind === 'BED') return <Coffee className="h-3.5 w-3.5 shrink-0" />;
    if (proximity.kind === 'FRIDGE') return <CupSoda className="h-3.5 w-3.5 shrink-0" />;
    if (proximity.kind === 'WARDROBE') return <Shirt className="h-3.5 w-3.5 shrink-0" />;
    if (proximity.kind === 'SHOPKEEPER') return <MessageCircle className="h-3.5 w-3.5 shrink-0" />;
    if (
      proximity.kind === 'GATE' ||
      proximity.kind === 'FRONT_DOOR' ||
      proximity.kind === 'BEDROOM_DOOR' ||
      proximity.kind === 'BACK_GATE'
    ) {
      return proximity.isOpen || proximity.gateOpen ? (
        <DoorClosed className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <DoorOpen className="h-3.5 w-3.5 shrink-0" />
      );
    }
    return <Video className="h-3.5 w-3.5 shrink-0" />;
  };

  return (
    <div
      className="fixed overflow-hidden bg-[#111318] select-none"
      style={
        isCssRotated
          ? {
              top: 0,
              left: 0,
              width: `${viewport.h}px`,
              height: `${viewport.w}px`,
              transform: 'rotate(90deg) translateY(-100%)',
              transformOrigin: 'top left',
            }
          : {
              inset: 0,
              width: '100%',
              height: '100%',
            }
      }
    >
      {/* Full-Stage Seamless Open-World 3D WebGL Canvas */}
      <div ref={canvasMountRef} className="absolute inset-0 z-0" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111318] p-6 text-center">
          <div className="max-w-md rounded-2xl border border-white/15 bg-[#181B22] p-6">
            <h2 className="font-display text-xl font-bold text-white">3D Graphics Paused</h2>
            <p className="mt-2 text-sm text-[#B9B3A7]">
              WebGL context was temporarily interrupted. Restoring scene...
            </p>
          </div>
        </div>
      )}

      <GameHud
        player={player}
        levelTier={currentLevel}
        formattedTime={telemetry.formattedTime}
        timePhase={telemetry.timePhase}
        muted={muted}
        cameraMode={cameraMode}
        graphicsQuality={graphicsQuality}
        onOpenMap={() => {
          sound.playClick();
          setMapOpen(true);
        }}
        onToggleCameraMode={handleToggleCameraMode}
        onOpenSettings={() => {
          sound.playClick();
          setSettingsOpen(true);
        }}
        onToggleMute={handleToggleMute}
        onResetGame={handleResetGame}
      />

      {statusNotice && screen === 'WORLD_PLAY' && !anyOverlayOpen && (
        <div className="fixed top-12 left-1/2 z-20 max-w-[72%] -translate-x-1/2 rounded-xl border border-amber-400/35 bg-[#111318]/92 px-3 py-1 text-center text-[11px] font-medium text-amber-200 shadow-lg">
          {statusNotice}
        </div>
      )}

      {/* PUBG-Style Bottom-Left Smooth Virtual Joystick (Walk / Steer Car) */}
      {screen === 'WORLD_PLAY' && !anyOverlayOpen && (
        <VirtualJoystick
          isCssRotated={isCssRotated}
          isDriving={isDriving}
          onChange={handleJoystickChange}
        />
      )}

      {/* PUBG / GTA-Style Compact Bottom HUD Radar MiniMap */}
      {screen === 'WORLD_PLAY' && !anyOverlayOpen && (
        <MiniMap
          telemetry={telemetry}
          playerLevel={currentLevel.level}
          activeOffer={activeOffer}
          onOpenFullMap={() => {
            sound.playClick();
            setMapOpen(true);
          }}
        />
      )}

      {/* Sleek, Compact Bottom-Center Interaction Pill (Never blocks center view or overlaps joystick/pedals) */}
      {screen === 'WORLD_PLAY' &&
        !anyOverlayOpen &&
        proximity &&
        (!isDriving || proximity.kind === 'GATE' || proximity.kind === 'BACK_GATE') && (
          <button
            type="button"
            onClick={
              isDriving
                ? proximity.kind === 'BACK_GATE'
                  ? handleToggleBackGate
                  : handleToggleMainGate
                : handleProximityAction
            }
            className={`fixed bottom-3 left-1/2 z-20 flex max-w-[48%] -translate-x-1/2 items-center gap-2 rounded-full border px-3 py-1.5 shadow-lg transition-transform active:scale-95 cursor-pointer ${
              proximity.locked
                ? 'border-rose-400/55 bg-[#121620]/84 text-rose-200'
                : proximity.kind === 'CAR_ENTER'
                  ? 'border-sky-400/65 bg-[#0C1420]/86 text-sky-200 hover:border-sky-300'
                  : 'border-amber-400/70 bg-[#0F131C]/86 text-amber-200 hover:border-amber-300'
            }`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                proximity.locked
                  ? 'bg-rose-500/20 text-rose-300'
                  : proximity.kind === 'CAR_ENTER'
                    ? 'bg-sky-400 text-[#0B0F17]'
                    : 'bg-amber-400 text-[#111318]'
              }`}
            >
              {renderProximityIcon()}
            </span>
            <div className="min-w-0 text-left">
              <p className="truncate text-[11px] font-extrabold leading-tight text-white">
                {proximity.label}
              </p>
              <p className="truncate text-[9px] font-medium leading-tight text-white/65">
                {proximity.sublabel}
              </p>
            </div>
            <span className="hidden sm:inline-flex shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white/80">
              {proximity.kind === 'GATE' || proximity.kind === 'BACK_GATE' ? 'F/G' : 'F'}
            </span>
          </button>
        )}

      {/* Bottom-Right Controls: Driving Pedals OR On-Foot Actions */}
      {screen === 'WORLD_PLAY' && !anyOverlayOpen && (
        <div className="fixed right-3 bottom-3 z-20 flex flex-col items-end gap-2">
          {isDriving ? (
            <>
              <div className="flex items-center gap-1.5">
                <div className="rounded-lg border border-sky-400/35 bg-[#0E131D]/88 px-2.5 py-1 font-mono text-[11px] font-bold text-sky-300 shadow-md">
                  {telemetry.speedKmh} <span className="text-[9px] font-sans text-white/60">km/h</span>
                </div>
                <button
                  type="button"
                  onClick={handleToggleHeadlights}
                  title="Toggle Headlights (H)"
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold shadow-md cursor-pointer transition-colors ${
                    telemetry.headlightsOn
                      ? 'border-amber-300/75 bg-amber-400/25 text-amber-200'
                      : 'border-white/15 bg-[#121722]/88 text-white/75 hover:text-white'
                  }`}
                >
                  <Lightbulb className="h-3 w-3" />
                  <span>{telemetry.headlightsOn ? 'ON' : 'Lights'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExitCar}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-400/50 bg-[#1B1319]/90 px-2.5 py-1.5 text-[11px] font-bold text-rose-200 shadow-md hover:bg-rose-500/25 cursor-pointer"
                >
                  <LogOut className="h-3 w-3" />
                  <span>Exit</span>
                </button>
              </div>

              {/* Compact Tactile Touch Brake/Reverse & Gas Pedals */}
              <div className="flex items-end gap-2" style={{ touchAction: 'none' }}>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    syncPedals(pedalsRef.current.gas, true);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    syncPedals(pedalsRef.current.gas, false);
                  }}
                  onPointerLeave={() => {
                    if (pedalsRef.current.brake) syncPedals(pedalsRef.current.gas, false);
                  }}
                  onPointerCancel={() => {
                    if (pedalsRef.current.brake) syncPedals(pedalsRef.current.gas, false);
                  }}
                  className={`flex h-14 w-16 flex-col items-center justify-center rounded-xl border-2 text-[11px] font-extrabold shadow-lg cursor-pointer transition-transform ${
                    brakePressed
                      ? 'scale-95 border-rose-300 bg-rose-500 text-white'
                      : 'border-rose-400/50 bg-[#181B22]/86 text-rose-300'
                  }`}
                >
                  <span>BRAKE</span>
                  <span className="text-[8px] font-semibold opacity-75">REV</span>
                </button>

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    syncPedals(true, pedalsRef.current.brake);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    syncPedals(false, pedalsRef.current.brake);
                  }}
                  onPointerLeave={() => {
                    if (pedalsRef.current.gas) syncPedals(false, pedalsRef.current.brake);
                  }}
                  onPointerCancel={() => {
                    if (pedalsRef.current.gas) syncPedals(false, pedalsRef.current.brake);
                  }}
                  className={`flex h-16 w-16 flex-col items-center justify-center rounded-xl border-2 text-[11px] font-extrabold shadow-lg cursor-pointer transition-transform ${
                    gasPressed
                      ? 'scale-95 border-emerald-200 bg-emerald-400 text-[#0B0F17]'
                      : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                  }`}
                >
                  <span>GAS</span>
                  <span className="text-[8px] font-semibold opacity-80">DRIVE</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap justify-end gap-1.5 rounded-xl border border-white/12 bg-[#111318]/84 p-1.5 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setDeskOpen(true);
                  if (telemetry.inHouse) {
                    engineRef.current?.setCameraMode('HOME_DESK');
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-bold text-[#111318] hover:bg-amber-400 whitespace-nowrap cursor-pointer"
              >
                <Briefcase className="h-3 w-3" />
                <span>Offers</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setMapOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25 whitespace-nowrap cursor-pointer"
              >
                <MapIcon className="h-3 w-3" />
                <span>Map</span>
              </button>

              {telemetry.inHouse ? (
                <button
                  type="button"
                  onClick={handleRestAtHome}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-[#1B1F27] px-2.5 py-1.5 text-[11px] font-medium text-white/90 hover:text-amber-300 whitespace-nowrap cursor-pointer"
                >
                  <Coffee className="h-3 w-3 text-amber-400" />
                  <span>Rest</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleReturnHome}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-[#1B1F27] px-2.5 py-1.5 text-[11px] font-medium text-white/90 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  <Home className="h-3 w-3 text-amber-400" />
                  <span>Home</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {deskOpen && screen === 'WORLD_PLAY' && (
        <DeskModal
          player={player}
          levelTier={currentLevel}
          activeOfferId={activeOffer?.id ?? null}
          formattedTime={telemetry.formattedTime}
          onOpenCityMap={() => {
            setDeskOpen(false);
            engineRef.current?.setCameraMode(cameraMode);
            setMapOpen(true);
          }}
          onAcceptAndTravel={handleAcceptAndTravel}
          onBuyGear={handleBuyGear}
          onClose={() => {
            sound.playClick();
            setDeskOpen(false);
            engineRef.current?.setCameraMode(cameraMode);
          }}
        />
      )}

      {mapOpen && screen === 'WORLD_PLAY' && (
        <CityMapModal
          telemetry={telemetry}
          playerLevel={currentLevel.level}
          activeOfferId={activeOffer?.id ?? null}
          completedOfferIds={player.completedOfferIds}
          onSelectWaypoint={handleSelectMapWaypoint}
          onClose={() => {
            sound.playClick();
            setMapOpen(false);
          }}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          graphicsQuality={graphicsQuality}
          lookSensitivity={lookSensitivity}
          muted={muted}
          cameraMode={cameraMode}
          autoLandscape={autoLandscape}
          inGame={true}
          onChangeGraphics={handleChangeGraphics}
          onChangeSensitivity={handleChangeSensitivity}
          onJumpTimeOfDay={handleJumpTimeOfDay}
          onToggleMute={handleToggleMute}
          onToggleCameraMode={handleToggleCameraMode}
          onToggleAutoLandscape={() => {
            sound.playClick();
            setAutoLandscape((v) => !v);
          }}
          onClose={() => {
            sound.playClick();
            setSettingsOpen(false);
          }}
        />
      )}

      {screen === 'SHOOT_COMEDY' && shootOffer && (
        <ComedyShootOverlay
          offer={shootOffer}
          channelName={player.channelName}
          onFinishShoot={handleFinishShoot}
          onCameraShot={handleShootCameraShot}
          onTriggerMemeShake={handleTriggerMemeShake}
        />
      )}

      {screen === 'EDIT_UPLOAD' && shootSummary && (
        <UploadSimulator
          player={player}
          shoot={shootSummary}
          onPublishComplete={handlePublishComplete}
          onReturnToWorld={handleReturnToWorld}
        />
      )}
    </div>
  );
}
