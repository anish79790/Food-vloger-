import {
  Camera,
  Clock,
  Cpu,
  Flame,
  Gauge,
  Smartphone,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CameraMode, GraphicsQuality, LookSensitivity } from '../three/FoodWorldEngine';

interface SettingsModalProps {
  graphicsQuality: GraphicsQuality;
  lookSensitivity: LookSensitivity;
  muted: boolean;
  cameraMode: CameraMode;
  autoLandscape: boolean;
  inGame: boolean;
  onChangeGraphics: (quality: GraphicsQuality) => void;
  onChangeSensitivity: (sens: LookSensitivity) => void;
  onJumpTimeOfDay?: (hours: number) => void;
  onToggleMute: () => void;
  onToggleCameraMode: () => void;
  onToggleAutoLandscape: () => void;
  onClose: () => void;
}

const QUALITY_OPTIONS: {
  id: GraphicsQuality;
  label: string;
  badge: string;
  desc: string;
}[] = [
  {
    id: 'LOW',
    label: 'Low',
    badge: 'Ultra Cool · 30 FPS',
    desc: 'Zero shadows & lightest shading. Maximum battery life and coolest phone temperature.',
  },
  {
    id: 'MEDIUM',
    label: 'Medium',
    badge: 'Balanced · 36 FPS',
    desc: 'Crisp textures & cached shadows with smooth thermal control.',
  },
  {
    id: 'HIGH',
    label: 'Smart High',
    badge: 'HD Cool · 45 FPS',
    desc: 'Sharp textures, detailed bump depth & dirty-flagged shadows capped at 45 FPS so phones never overheat.',
  },
];

const TIME_PRESETS: { label: string; hours: number }[] = [
  { label: 'Morning (09:00)', hours: 9.0 },
  { label: 'Day (13:30)', hours: 13.5 },
  { label: 'Sunset (17:45)', hours: 17.75 },
  { label: 'Night (21:15)', hours: 21.25 },
];

export function SettingsModal({
  graphicsQuality,
  lookSensitivity,
  muted,
  cameraMode,
  autoLandscape,
  inGame,
  onChangeGraphics,
  onChangeSensitivity,
  onJumpTimeOfDay,
  onToggleMute,
  onToggleCameraMode,
  onToggleAutoLandscape,
  onClose,
}: SettingsModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/62 p-2.5 sm:p-4">
      <div className="flex max-h-[84%] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#14171F]/95 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
          <div>
            <h2 className="font-display text-base font-bold text-white">Game Settings</h2>
            <p className="text-[11px] text-[#A8A296]">
              Smart thermal graphics, camera stability &amp; day/night cycle
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#1B1F27] text-white/80 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-3.5 sm:p-4 space-y-3.5">
          {/* Graphics Quality Selector */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Graphics &amp; Thermal Mode
              </h3>
              <span className="text-[11px] text-[#9E988C]">Applies instantly</span>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {QUALITY_OPTIONS.map((opt) => {
                const selected = graphicsQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeGraphics(opt.id)}
                    className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-white/12 bg-[#1A1E27] hover:border-white/25'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="font-display text-xs sm:text-sm font-bold text-white">{opt.label}</span>
                      {opt.id === 'LOW' ? (
                        <Cpu className={`h-3.5 w-3.5 ${selected ? 'text-emerald-400' : 'text-white/45'}`} />
                      ) : opt.id === 'MEDIUM' ? (
                        <Sparkles className={`h-3.5 w-3.5 ${selected ? 'text-amber-300' : 'text-white/45'}`} />
                      ) : (
                        <Flame className={`h-3.5 w-3.5 ${selected ? 'text-orange-400' : 'text-white/45'}`} />
                      )}
                    </div>
                    <span
                      className={`mt-1 text-[10px] font-mono font-semibold ${
                        opt.id === 'LOW'
                          ? 'text-emerald-400'
                          : opt.id === 'MEDIUM'
                            ? 'text-amber-300'
                            : 'text-orange-300'
                      }`}
                    >
                      {opt.badge}
                    </span>
                    <p className="mt-1 text-[10px] leading-snug text-[#B9B3A7]">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Camera Turn Sensitivity */}
          <section className="border-t border-white/10 pt-3.5">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1A1E27] px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <Gauge className="h-4 w-4 text-amber-300 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-white">Camera Turn Sensitivity</p>
                  <p className="text-[11px] text-[#A8A296]">Zero-slip precision drag rotation speed</p>
                </div>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-[#12151C] p-1">
                {(['LOW', 'NORMAL', 'FAST'] as LookSensitivity[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onChangeSensitivity(lvl)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                      lookSensitivity === lvl
                        ? 'bg-amber-500 text-[#111318]'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    {lvl === 'LOW' ? 'Low' : lvl === 'NORMAL' ? 'Med' : 'Fast'}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Quick Day / Evening / Night Jump (while in-game) */}
          {inGame && onJumpTimeOfDay && (
            <section className="border-t border-white/10 pt-3.5">
              <div className="mb-2 flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-amber-300" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Day / Evening / Night Cycle
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {TIME_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onJumpTimeOfDay(preset.hours)}
                    className="rounded-lg border border-white/12 bg-[#1A1E27] px-2.5 py-2 text-[11px] font-semibold text-[#E5E0D5] hover:border-amber-400/60 hover:text-amber-300 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Display & Audio Toggles */}
          <section className="space-y-2 border-t border-white/10 pt-3.5">
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1A1E27] px-3.5 py-2">
              <div className="flex items-center gap-2.5">
                <Smartphone className="h-4 w-4 text-amber-300 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-white">Auto Landscape on Start</p>
                  <p className="text-[11px] text-[#A8A296]">Auto-rotates portrait phones into wide landscape</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleAutoLandscape}
                className={`rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
                  autoLandscape
                    ? 'bg-emerald-500 text-[#111318]'
                    : 'border border-white/15 bg-[#12151C] text-white/75'
                }`}
              >
                {autoLandscape ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1A1E27] px-3.5 py-2">
              <div className="flex items-center gap-2.5">
                {muted ? (
                  <VolumeX className="h-4 w-4 text-rose-400 shrink-0" />
                ) : (
                  <Volume2 className="h-4 w-4 text-emerald-400 shrink-0" />
                )}
                <p className="text-xs font-semibold text-white">Sound Effects</p>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                className={`rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
                  !muted
                    ? 'bg-emerald-500 text-[#111318]'
                    : 'border border-white/15 bg-[#12151C] text-white/75'
                }`}
              >
                {muted ? 'MUTED' : 'ON'}
              </button>
            </div>

            {inGame && (
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1A1E27] px-3.5 py-2">
                <div className="flex items-center gap-2.5">
                  <Camera className="h-4 w-4 text-amber-300 shrink-0" />
                  <p className="text-xs font-semibold text-white">Camera Perspective</p>
                </div>
                <button
                  type="button"
                  onClick={onToggleCameraMode}
                  className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300 cursor-pointer"
                >
                  {cameraMode === 'FIRST_PERSON' ? '1st Person' : '3rd Person'}
                </button>
              </div>
            )}
          </section>
        </div>

        <div className="flex items-center justify-end border-t border-white/10 px-5 py-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-amber-500 px-5 py-1.5 text-xs font-bold text-[#111318] hover:bg-amber-400 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
