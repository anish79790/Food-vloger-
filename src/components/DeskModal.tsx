import { useState } from 'react';
import {
  ArrowUpRight,
  BatteryFull,
  CheckCircle2,
  FolderOpen,
  Lock,
  Mail,
  Map as MapIcon,
  MapPin,
  Minus,
  Monitor,
  Power,
  ShoppingBag,
  Trophy,
  Wifi,
  X,
  Youtube,
} from 'lucide-react';
import { FOOD_OFFERS, GEAR_SHOP, LEVEL_TIERS } from '../data/gameData';
import { FoodOffer, LevelTier, PlayerState } from '../types/game';
import { sound } from '../utils/sound';
import { formatIndianCount } from './GameHud';

interface DeskModalProps {
  player: PlayerState;
  levelTier: LevelTier;
  activeOfferId: string | null;
  formattedTime?: string;
  onOpenCityMap?: () => void;
  onAcceptAndTravel: (offer: FoodOffer) => void;
  onBuyGear: (gearId: string) => void;
  onClose: () => void;
}

type DesktopAppId = 'offers' | 'gear' | 'studio' | 'roadmap';

export function DeskModal({
  player,
  levelTier,
  activeOfferId,
  formattedTime = '03:36 PM',
  onOpenCityMap,
  onAcceptAndTravel,
  onBuyGear,
  onClose,
}: DeskModalProps) {
  // Starts on authentic PC Desktop screen so player clicks apps just like a real computer!
  const [openApp, setOpenApp] = useState<DesktopAppId | null>(null);
  const [startMenuOpen, setStartMenuOpen] = useState(false);

  const hasScooty = player.ownedGear.includes('vlog_scooty');
  const availableOffers = FOOD_OFFERS.filter((o) => o.requiredLevel <= levelTier.level);
  const upcomingOffers = FOOD_OFFERS.filter((o) => o.requiredLevel === levelTier.level + 1);

  const launchApp = (app: DesktopAppId) => {
    sound.playClick();
    setOpenApp(app);
    setStartMenuOpen(false);
  };

  const closeWindow = () => {
    sound.playClick();
    setOpenApp(null);
  };

  const desktopIcons: {
    id: DesktopAppId;
    title: string;
    subtitle: string;
    badge?: string;
    accent: string;
    icon: typeof Mail;
  }[] = [
    {
      id: 'offers',
      title: 'Brand Mail',
      subtitle: 'Food Offers',
      badge: `${availableOffers.length}`,
      accent: 'from-amber-500 to-orange-600 text-[#111318]',
      icon: Mail,
    },
    {
      id: 'gear',
      title: 'Gear Kart',
      subtitle: 'Vlog Shop',
      badge: `${GEAR_SHOP.length - player.ownedGear.length}`,
      accent: 'from-emerald-400 to-teal-600 text-[#0B1218]',
      icon: ShoppingBag,
    },
    {
      id: 'studio',
      title: 'YT Studio',
      subtitle: 'My Vlogs',
      badge: player.history.length > 0 ? `${player.history.length}` : undefined,
      accent: 'from-rose-500 to-red-600 text-white',
      icon: Youtube,
    },
    {
      id: 'roadmap',
      title: 'Creator Ranks',
      subtitle: `Lv.${levelTier.level} Path`,
      accent: 'from-indigo-400 to-blue-600 text-white',
      icon: Trophy,
    },
  ];

  const activeAppMeta = desktopIcons.find((a) => a.id === openApp);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/68 p-2 sm:p-4">
      {/* Realistic 4K Monitor Bezel Frame */}
      <div className="flex h-[84%] max-h-[560px] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-[5px] border-[#1F2430] bg-[#0B111C] shadow-[0_24px_65px_rgba(0,0,0,0.85)] ring-1 ring-white/15">
        {/* === PC DESKTOP WALLPAPER WORKSPACE === */}
        <div
          className="relative flex min-h-0 flex-1 flex-col overflow-hidden"
          style={{
            background:
              'radial-gradient(circle at 78% 22%, rgba(245, 158, 11, 0.22), transparent 45%), radial-gradient(circle at 18% 80%, rgba(14, 165, 233, 0.18), transparent 48%), linear-gradient(135deg, #0D1524 0%, #111827 52%, #181424 100%)',
          }}
          onClick={() => {
            if (startMenuOpen) setStartMenuOpen(false);
          }}
        >
          {/* Top-Right Live Creator Quick Widget on Desktop Wallpaper */}
          <div className="pointer-events-none absolute top-3 right-3 hidden sm:flex flex-col items-end rounded-xl border border-white/10 bg-[#0B101A]/75 px-3 py-2 text-right">
            <span className="font-display text-xs font-bold text-amber-300">
              {player.channelName}
            </span>
            <span className="font-mono text-[11px] text-white/85">
              {formatIndianCount(player.followers)} Subs · ₹{player.cash.toLocaleString('en-IN')}
            </span>
            <span className="text-[10px] text-emerald-300">
              Level {levelTier.level}: {levelTier.title}
            </span>
          </div>

          {/* DESKTOP HOME SCREEN: Real Clickable PC Icons Grid */}
          <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
            <div className="grid max-w-md grid-cols-2 gap-3 sm:grid-cols-3">
              {desktopIcons.map((app) => {
                const Icon = app.icon;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => launchApp(app.id)}
                    className="group relative flex flex-col items-center gap-1.5 rounded-xl border border-transparent bg-white/[0.03] p-3 text-center transition-all hover:border-white/20 hover:bg-white/[0.09] active:scale-95 cursor-pointer"
                  >
                    {app.badge && (
                      <span className="absolute top-2 right-2 rounded-full bg-rose-500 px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-white shadow">
                        {app.badge}
                      </span>
                    )}
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br shadow-lg transition-transform group-hover:scale-105 ${app.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white leading-tight">{app.title}</p>
                      <p className="text-[10px] text-white/60 leading-tight">{app.subtitle}</p>
                    </div>
                  </button>
                );
              })}

              {/* Extra Desktop Shortcut: City GPS Maps */}
              {onOpenCityMap && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onOpenCityMap();
                  }}
                  className="group flex flex-col items-center gap-1.5 rounded-xl border border-transparent bg-white/[0.03] p-3 text-center transition-all hover:border-white/20 hover:bg-white/[0.09] active:scale-95 cursor-pointer"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-cyan-600 text-[#0B1218] shadow-lg transition-transform group-hover:scale-105">
                    <MapIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white leading-tight">City GPS</p>
                    <p className="text-[10px] text-white/60 leading-tight">Vendor Pins</p>
                  </div>
                </button>
              )}
            </div>

            {!openApp && (
              <div className="mt-auto inline-flex items-center gap-2 self-start rounded-lg border border-white/10 bg-[#0B101A]/78 px-3 py-1.5 text-[11px] text-[#C8C2B6]">
                <FolderOpen className="h-3.5 w-3.5 text-amber-400" />
                <span>Click any desktop icon above to open Food Offers, Gear Shop, or YouTube Studio.</span>
              </div>
            )}
          </div>

          {/* === OPEN DESKTOP APPLICATION WINDOW (Authentic OS Titlebar + Scrollable Body) === */}
          {openApp && activeAppMeta && (
            <div className="absolute inset-2 sm:inset-3 z-20 flex flex-col overflow-hidden rounded-xl border border-white/20 bg-[#131823]/98 shadow-2xl">
              {/* OS Window Title Bar */}
              <div className="flex items-center justify-between border-b border-white/10 bg-[#1A202E] px-3 py-2">
                <div className="flex items-center gap-2">
                  <activeAppMeta.icon className="h-4 w-4 text-amber-400" />
                  <span className="font-display text-xs sm:text-sm font-bold text-white">
                    {activeAppMeta.title} — {activeAppMeta.subtitle}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={closeWindow}
                    title="Minimize to Desktop"
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-white/10 text-white/80 hover:bg-white/20 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={closeWindow}
                    title="Close Window"
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-rose-500/85 text-white hover:bg-rose-500 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Scrollable Application Content */}
              <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-4">
                {openApp === 'offers' && (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      {availableOffers.map((offer) => {
                        const baseFare = hasScooty
                          ? Math.round(offer.travelCost * 0.5)
                          : offer.travelCost;
                        const travelCost =
                          offer.requiredLevel === 1 && player.cash < baseFare ? 0 : baseFare;
                        const energyCost = hasScooty
                          ? Math.max(12, offer.energyCost - 10)
                          : offer.energyCost;
                        const canAfford = player.cash >= travelCost && player.energy >= energyCost;
                        const isActive = activeOfferId === offer.id;

                        return (
                          <div
                            key={offer.id}
                            className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                              isActive
                                ? 'border-emerald-400 bg-[#182420]'
                                : 'border-white/10 bg-[#1A202C]'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between text-[11px] text-white/55">
                                <span>
                                  {offer.regionTier} · Lv.{offer.requiredLevel}
                                </span>
                                <span
                                  className={
                                    offer.payout > 0
                                      ? 'font-mono font-bold text-emerald-400'
                                      : 'font-mono font-bold text-amber-300'
                                  }
                                >
                                  {offer.payout > 0
                                    ? `₹${offer.payout.toLocaleString('en-IN')}`
                                    : '₹0 Free Tasting'}
                                </span>
                              </div>
                              <h3 className="mt-1 font-display text-sm font-bold text-white">
                                {offer.outletName}
                              </h3>
                              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-300">
                                <MapPin className="h-3 w-3 shrink-0" />
                                <span>{offer.location}</span>
                              </p>
                              <p className="mt-1.5 text-xs text-[#E5E0D5]">Dish: {offer.dishName}</p>
                              <p className="mt-0.5 text-[11px] italic text-[#9C968A]">
                                {offer.offerPitch}
                              </p>
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                              <span className="font-mono text-[11px] text-white/60">
                                Fare ₹{travelCost} · {energyCost} En
                              </span>
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => onAcceptAndTravel(offer)}
                                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                                  canAfford
                                    ? 'bg-amber-500 text-[#111318] hover:bg-amber-400 cursor-pointer'
                                    : 'bg-white/5 text-white/35 cursor-not-allowed'
                                }`}
                              >
                                <span>{isActive ? 'GPS Active' : 'Accept & Set GPS'}</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {upcomingOffers.length > 0 && (
                      <div className="space-y-2.5 border-t border-white/10 pt-3">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-white/60">
                          <Lock className="h-3.5 w-3.5 text-amber-400" />
                          <span>
                            Unlocks at Level {levelTier.level + 1} (
                            {LEVEL_TIERS[levelTier.level]?.minFollowers.toLocaleString('en-IN')} Subs)
                          </span>
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {upcomingOffers.map((locked) => (
                            <div
                              key={locked.id}
                              className="rounded-xl border border-white/8 bg-[#10141D] p-3 opacity-75"
                            >
                              <div className="flex justify-between text-[11px] text-white/45">
                                <span>{locked.regionTier}</span>
                                <span className="font-mono text-emerald-400">
                                  ₹{locked.payout.toLocaleString('en-IN')}
                                </span>
                              </div>
                              <p className="mt-0.5 font-display text-xs font-bold text-white/85">
                                {locked.outletName}
                              </p>
                              <p className="text-[11px] text-white/50">{locked.dishName}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {openApp === 'gear' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {GEAR_SHOP.map((gear) => {
                      const owned = player.ownedGear.includes(gear.id);
                      const canAfford = player.cash >= gear.cost;
                      return (
                        <div
                          key={gear.id}
                          className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#1A202C] p-3.5"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <h3 className="font-display text-sm font-bold text-white">
                                {gear.name}
                              </h3>
                              <ShoppingBag className="h-4 w-4 text-amber-400" />
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#B9B3A7]">
                              {gear.description}
                            </p>
                            <p className="mt-1.5 text-xs font-semibold text-amber-300">
                              Effect: {gear.effectLabel}
                            </p>
                          </div>
                          <div className="mt-3 border-t border-white/10 pt-2.5">
                            {owned ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                                <CheckCircle2 className="h-4 w-4" />
                                <span>Equipped in 3D World</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => onBuyGear(gear.id)}
                                className={`w-full rounded-lg px-3 py-1.5 text-xs font-bold ${
                                  canAfford
                                    ? 'bg-amber-500 text-[#111318] hover:bg-amber-400 cursor-pointer'
                                    : 'bg-white/5 text-white/35 cursor-not-allowed'
                                }`}
                              >
                                Buy for ₹{gear.cost.toLocaleString('en-IN')}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {openApp === 'studio' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-xl border border-white/10 bg-[#1A202C] p-3">
                        <p className="text-[10px] uppercase tracking-wider text-white/50">
                          Subscribers
                        </p>
                        <p className="mt-0.5 font-mono text-base font-bold text-amber-300">
                          {formatIndianCount(player.followers)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#1A202C] p-3">
                        <p className="text-[10px] uppercase tracking-wider text-white/50">
                          Total Views
                        </p>
                        <p className="mt-0.5 font-mono text-base font-bold text-sky-300">
                          {formatIndianCount(player.totalViews)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#1A202C] p-3">
                        <p className="text-[10px] uppercase tracking-wider text-white/50">
                          Bank Balance
                        </p>
                        <p className="mt-0.5 font-mono text-base font-bold text-emerald-400">
                          ₹{player.cash.toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>

                    {player.history.length === 0 ? (
                      <p className="py-6 text-center text-xs text-white/55">
                        No vlogs uploaded yet. Open Brand Mail to pick a food stall and film your
                        first viral video!
                      </p>
                    ) : (
                      player.history.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1A202C] p-3"
                        >
                          <div>
                            <p className="text-[11px] text-white/50">
                              Day {item.day} · {item.outletName} ·{' '}
                              <span className="font-bold text-amber-300">{item.outcome}</span>
                            </p>
                            <p className="font-display text-sm font-bold text-white">{item.title}</p>
                          </div>
                          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                            <span>{formatIndianCount(item.views)} views</span>
                            <span className="text-amber-300">
                              +{formatIndianCount(item.followersGained)} subs
                            </span>
                            <span className="text-emerald-400">
                              ₹{item.cashEarned.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {openApp === 'roadmap' && (
                  <div className="space-y-2.5">
                    {LEVEL_TIERS.map((tier) => {
                      const unlocked = player.followers >= tier.minFollowers;
                      return (
                        <div
                          key={tier.level}
                          className={`rounded-xl border p-3.5 ${
                            tier.level === levelTier.level
                              ? 'border-amber-400 bg-[#1E2330]'
                              : unlocked
                                ? 'border-emerald-500/30 bg-[#171C26]'
                                : 'border-white/8 bg-[#10141D] opacity-70'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="font-display text-sm font-bold text-white">
                              Level {tier.level}: {tier.title}
                            </h3>
                            <span className="font-mono text-xs text-amber-300">
                              {tier.minFollowers.toLocaleString('en-IN')}+ subs
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#B9B3A7]">{tier.summary}</p>
                          <p className="mt-1 font-mono text-xs text-emerald-400">
                            {tier.payoutRangeLabel}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Optional Start Menu Popover */}
          {startMenuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-2 left-2 z-30 w-56 rounded-xl border border-white/15 bg-[#121824]/98 p-2.5 shadow-2xl"
            >
              <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                CreatorOS · {player.channelName}
              </p>
              <div className="space-y-1">
                {desktopIcons.map((app) => {
                  const Icon = app.icon;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => launchApp(app.id)}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-white/90 hover:bg-white/10 cursor-pointer"
                    >
                      <Icon className="h-3.5 w-3.5 text-amber-400" />
                      <span>
                        {app.title} ({app.subtitle})
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 border-t border-white/10 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex w-full items-center gap-2 rounded-lg bg-rose-500/20 px-2 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/30 cursor-pointer"
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>Stand Up From Desk</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* === AUTHENTIC BOTTOM PC TASKBAR === */}
        <div className="flex items-center justify-between border-t border-white/12 bg-[#0A0E16] px-2.5 py-1.5">
          {/* Left: Start Button + Pinned App Dock */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setStartMenuOpen((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors cursor-pointer ${
                startMenuOpen
                  ? 'bg-amber-500 text-[#111318]'
                  : 'bg-white/10 text-white hover:bg-white/18'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Start</span>
            </button>

            <div className="mx-1 h-4 w-[1px] bg-white/12" />

            {desktopIcons.map((app) => {
              const Icon = app.icon;
              const isOpen = openApp === app.id;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => launchApp(app.id)}
                  title={`${app.title} — ${app.subtitle}`}
                  className={`relative flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    isOpen
                      ? 'bg-white/18 text-amber-300'
                      : 'text-white/70 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">{app.title}</span>
                  {isOpen && (
                    <span className="absolute right-2 bottom-0.5 left-2 h-[2px] rounded-full bg-amber-400" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: System Tray (Wi-Fi, Battery, Clock) + Exit PC */}
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 text-[10px] text-white/65">
              <Wifi className="h-3 w-3 text-emerald-400" />
              <BatteryFull className="h-3.5 w-3.5 text-emerald-400" />
              <span className="font-mono font-semibold text-white/85">{formattedTime}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/35 cursor-pointer"
            >
              <Power className="h-3 w-3" />
              <span>Exit PC</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
