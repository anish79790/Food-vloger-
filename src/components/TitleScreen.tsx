import { useState } from 'react';
import { Play, Camera, Settings } from 'lucide-react';
import { LEVEL_TIERS } from '../data/gameData';
import { GraphicsQuality } from '../three/FoodWorldEngine';
import titleArtUrl from '../assets/images/game_hud_visual_concept_1796502138162.jpg';

interface TitleScreenProps {
  hasSavedGame: boolean;
  savedChannelName?: string;
  savedFollowers?: number;
  graphicsQuality: GraphicsQuality;
  onStartNew: (channelName: string) => void;
  onContinue: () => void;
  onOpenSettings: () => void;
}

export function TitleScreen({
  hasSavedGame,
  savedChannelName,
  savedFollowers = 0,
  graphicsQuality,
  onStartNew,
  onContinue,
  onOpenSettings,
}: TitleScreenProps) {
  const [channelInput, setChannelInput] = useState('@ChaatWithAdi');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = channelInput.trim() || '@ChaatWithAdi';
    onStartNew(cleaned.startsWith('@') ? cleaned : `@${cleaned}`);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#0A0D14] p-3 sm:p-5">
      {/* Full-Bleed Golden-Hour Indian Street Key-Art Backdrop with High-Contrast Scrim */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 50% 28%, rgba(245,158,11,0.18), rgba(10,13,20,0.96) 72%)',
        }}
      >
        <img
          src={titleArtUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090C13] via-[#0A0E17]/75 to-[#090C13]/65" />
      </div>

      <div className="relative z-10 w-full max-w-3xl overflow-hidden rounded-2xl border border-amber-400/25 bg-[#10151F]/92 shadow-2xl">
        {/* Compact Atmospheric Key-Art Banner Strip */}
        <div className="relative h-28 sm:h-36 w-full overflow-hidden border-b border-amber-400/20 bg-[#141A26]">
          <img
            src={titleArtUrl}
            alt="Chaat, Camera, Action! 3D open-world Indian street food scene"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#10151F] via-[#10151F]/45 to-transparent" />

          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-5 pb-3.5 sm:px-7">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Open-World Indian Street Food Vlogger
              </p>
              <h1 className="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl drop-shadow">
                Chaat, Camera, Action! 3D
              </h1>
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/30 bg-[#0D121C]/90 px-3 py-2 text-xs font-semibold text-white/90 transition-colors hover:border-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings className="h-4 w-4 text-amber-400" />
              <span>Graphics: {graphicsQuality}</span>
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-7">
          <div className="grid gap-6 md:grid-cols-12 md:items-start">
            <div className="md:col-span-7 space-y-4">
              <p className="text-sm leading-relaxed text-[#D7D1C6]">
                Wake up in Villa #14, plan shoots on your studio PC, cruise your SUV across Midtown
                Bazaar and Downtown Cyber Hub, and film live 3D street-food vlogs to grow from 0 to
                100K+ subscribers.
              </p>

              <form onSubmit={handleSubmit} className="space-y-2.5">
                <label
                  htmlFor="channel-handle-3d"
                  className="block text-xs font-semibold text-[#C2BCB0]"
                >
                  Your Channel Handle
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="channel-handle-3d"
                    type="text"
                    maxLength={24}
                    value={channelInput}
                    onChange={(e) => setChannelInput(e.target.value)}
                    placeholder="@ChaatWithAdi"
                    className="flex-1 rounded-xl border border-white/15 bg-[#0B0F17] px-4 py-2.5 text-sm font-medium text-white placeholder:text-white/35 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-extrabold text-[#10131A] transition-transform hover:bg-amber-400 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                    <span>Start Game</span>
                  </button>
                </div>
              </form>

              {hasSavedGame && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/25 bg-[#151D2A] px-4 py-2.5">
                  <div className="text-xs text-[#CEC8BE]">
                    Saved Career: <span className="font-bold text-white">{savedChannelName}</span>
                    <span className="mx-2 text-white/30">·</span>
                    <span className="font-mono tabular-nums text-amber-300">
                      {savedFollowers.toLocaleString('en-IN')} subs
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onContinue}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-extrabold text-[#0E131B] hover:bg-emerald-400 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Continue</span>
                  </button>
                </div>
              )}

              <p className="text-xs text-[#9C968B]">
                Landscape mobile joystick + silky touch camera · WASD + H horn on desktop · 11 numbered city vendors
              </p>
            </div>

            <div className="md:col-span-5 space-y-2 border-t border-white/10 pt-4 md:border-t-0 md:border-l md:pl-5 md:pt-0">
              <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-amber-300/90">
                5-Level Career Path
              </h2>
              {LEVEL_TIERS.map((tier) => (
                <div
                  key={tier.level}
                  className="rounded-lg border border-white/8 bg-[#161C29] px-3 py-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">
                      Lv.{tier.level} {tier.title}
                    </span>
                    <span className="font-mono tabular-nums text-amber-300">
                      {tier.minFollowers === 0
                        ? '0 subs'
                        : `${tier.minFollowers.toLocaleString('en-IN')}+`}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono tabular-nums text-[11px] text-emerald-400">
                    {tier.payoutRangeLabel}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
