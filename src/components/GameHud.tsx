import {
  Camera,
  Map as MapIcon,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { CameraMode, GraphicsQuality, TimePhase } from '../three/FoodWorldEngine';
import { LevelTier, PlayerState } from '../types/game';

interface GameHudProps {
  player: PlayerState;
  levelTier: LevelTier;
  formattedTime: string;
  timePhase: TimePhase;
  muted: boolean;
  cameraMode: CameraMode;
  graphicsQuality: GraphicsQuality;
  onOpenMap: () => void;
  onToggleCameraMode: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onResetGame: () => void;
}

export function formatIndianCount(num: number): string {
  if (num >= 100000) {
    return `${(num / 100000).toFixed(num % 100000 === 0 ? 0 : 1)}L`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(num >= 10000 || num % 1000 === 0 ? 1 : 2).replace(/\.0+$/, '')}K`;
  }
  return num.toLocaleString('en-IN');
}

export function GameHud({
  player,
  levelTier,
  formattedTime,
  timePhase,
  muted,
  cameraMode,
  graphicsQuality,
  onOpenMap,
  onToggleCameraMode,
  onOpenSettings,
  onToggleMute,
  onResetGame,
}: GameHudProps) {
  const renderTimeIcon = () => {
    if (timePhase === 'MORNING') return <Sunrise className="h-3 w-3 text-amber-300" />;
    if (timePhase === 'DAY') return <Sun className="h-3 w-3 text-yellow-300" />;
    if (timePhase === 'EVENING') return <Sunset className="h-3 w-3 text-orange-400" />;
    return <Moon className="h-3 w-3 text-sky-300" />;
  };

  const energyPct = Math.max(0, Math.min(100, player.energy));

  return (
    <header className="fixed top-2.5 right-2.5 left-[126px] z-20 flex items-center justify-between gap-2 pointer-events-none">
      {/* Sleek Obsidian + Saffron Telemetry Bar */}
      <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-amber-400/28 bg-[#0C1018]/92 px-2.5 py-1.5 text-[11px] font-mono tabular-nums text-[#F0EBE1] shadow-xl overflow-hidden">
        <span className="inline-flex items-center rounded-md bg-amber-400 px-1.5 py-0.5 font-sans text-[10px] font-black tracking-tight text-[#0D1017] whitespace-nowrap shrink-0">
          Lv.{levelTier.level}
        </span>

        <span className="whitespace-nowrap shrink-0">
          <strong className="text-white">{formatIndianCount(player.followers)}</strong>
          <span className="ml-0.5 font-sans text-[10px] text-amber-100/55">subs</span>
        </span>

        <span className="text-white/20" aria-hidden="true">·</span>

        <span className="font-bold text-emerald-400 whitespace-nowrap shrink-0">
          ₹{player.cash.toLocaleString('en-IN')}
        </span>

        <span className="hidden sm:inline text-white/20" aria-hidden="true">·</span>

        <span
          className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          title={`Energy ${energyPct}%`}
        >
          <Zap
            className={`h-3 w-3 ${energyPct < 30 ? 'text-rose-400' : 'text-amber-300'}`}
          />
          <span className="h-1.5 w-11 overflow-hidden rounded-full bg-white/12">
            <span
              className={`block h-full rounded-full transition-all ${
                energyPct < 30 ? 'bg-rose-400' : 'bg-amber-400'
              }`}
              style={{ width: `${energyPct}%` }}
            />
          </span>
          <span className={energyPct < 30 ? 'font-bold text-rose-400' : 'text-amber-100/85'}>
            {energyPct}%
          </span>
        </span>

        <span className="text-white/20" aria-hidden="true">·</span>

        <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-amber-50/90">
          {renderTimeIcon()}
          <span>{formattedTime}</span>
        </span>
      </div>

      {/* Compact Top-Right Utility Controls */}
      <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-amber-400/24 bg-[#0C1018]/92 p-1 shadow-xl shrink-0">
        <button
          type="button"
          onClick={onOpenMap}
          title="City Vendor Map (M)"
          className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-500/18 px-2 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/28 whitespace-nowrap cursor-pointer transition-colors"
        >
          <MapIcon className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Map</span>
        </button>
        <button
          type="button"
          onClick={onToggleCameraMode}
          title="Switch 1st/3rd Person Camera"
          className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#171D29] px-2 text-[11px] font-semibold text-white/85 hover:text-amber-300 whitespace-nowrap cursor-pointer transition-colors"
        >
          <Camera className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden lg:inline">{cameraMode === 'FIRST_PERSON' ? '1st' : '3rd'}</span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          title="Graphics, Sensitivity & Time Settings"
          className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#171D29] px-2 text-[11px] font-semibold text-amber-300 hover:bg-[#222A3A] whitespace-nowrap cursor-pointer transition-colors"
        >
          <Settings className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{graphicsQuality === 'MEDIUM' ? 'MED' : graphicsQuality}</span>
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#171D29] text-white/80 hover:text-amber-300 cursor-pointer transition-colors"
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={onResetGame}
          aria-label="Menu & Reset"
          title="Return to menu / reset"
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#171D29] text-white/75 hover:text-rose-300 cursor-pointer transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
