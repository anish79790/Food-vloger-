import { useState } from 'react';
import { Upload, TrendingUp, Flame, MessageSquare, ArrowRight, Award } from 'lucide-react';
import {
  FAN_COMMENTS,
  getLevelForFollowers,
  TITLE_HOOKS,
} from '../data/gameData';
import { LevelTier, PlayerState, PublishedVlog, ShootSummary } from '../types/game';
import { formatIndianCount } from './GameHud';
import { sound } from '../utils/sound';

interface UploadSimulatorProps {
  player: PlayerState;
  shoot: ShootSummary;
  onPublishComplete: (vlog: PublishedVlog, newTotalFollowers: number) => void;
  onReturnToWorld: () => void;
}

interface ComputedResult {
  vlog: PublishedVlog;
  comments: string[];
  newLevel: LevelTier;
  leveledUp: boolean;
}

export function UploadSimulator({
  player,
  shoot,
  onPublishComplete,
  onReturnToWorld,
}: UploadSimulatorProps) {
  const [selectedHookId, setSelectedHookId] = useState(TITLE_HOOKS[0].id);
  const [result, setResult] = useState<ComputedResult | null>(null);

  const handlePublish = () => {
    const hook = TITLE_HOOKS.find((h) => h.id === selectedHookId) ?? TITLE_HOOKS[0];
    const hasMic = player.ownedGear.includes('collar_mic');
    const hasGimbal = player.ownedGear.includes('pro_gimbal');
    const hasEditor = player.ownedGear.includes('meme_editor');

    const scoreFactor = shoot.comedyScore / 100;
    const gearViewBoost = (hasMic ? 1.2 : 1) * (hasGimbal ? 1.25 : 1);
    const luckRoll = 0.72 + Math.random() * 0.75;
    const viralIndex =
      scoreFactor *
      hook.viralMultiplier *
      shoot.offer.viralPotential *
      (hasGimbal ? 1.18 : 1) *
      luckRoll;

    let outcome: PublishedVlog['outcome'] = 'DECENT';
    if (viralIndex >= 1.7 && shoot.comedyScore >= 65) {
      outcome = 'VIRAL';
    } else if (viralIndex >= 1.2 && shoot.comedyScore >= 45) {
      outcome = 'TRENDING';
    } else if (shoot.comedyScore < 35 || viralIndex < 0.75) {
      outcome = 'FLOP';
    }

    const baseAudience = Math.max(450, player.followers * 0.9 + 550);
    const outcomeViewMultiplier =
      outcome === 'VIRAL' ? 4.6 : outcome === 'TRENDING' ? 2.3 : outcome === 'DECENT' ? 1.1 : 0.45;

    const views = Math.round(
      baseAudience * outcomeViewMultiplier * gearViewBoost * shoot.offer.viralPotential
    );

    const conversionRate =
      outcome === 'VIRAL' ? 0.085 : outcome === 'TRENDING' ? 0.055 : outcome === 'DECENT' ? 0.032 : 0.012;

    const followersGained = Math.max(25, Math.round(views * conversionRate * (hasEditor ? 1.4 : 1)));
    const adShareBonus = player.followers >= 5000 ? Math.round((views / 1000) * 18) : 0;
    const cashEarned = shoot.offer.payout + adShareBonus;

    const previousLevel = getLevelForFollowers(player.followers);
    const newTotalFollowers = player.followers + followersGained;
    const newLevel = getLevelForFollowers(newTotalFollowers);
    const leveledUp = newLevel.level > previousLevel.level;

    if (outcome === 'VIRAL' || leveledUp) {
      sound.playViral();
    } else if (cashEarned > 0) {
      sound.playCash();
    } else {
      sound.playGoodReply();
    }

    const vlog: PublishedVlog = {
      id: `vlog_${Date.now()}`,
      day: player.day,
      outletName: shoot.offer.outletName,
      dishName: shoot.offer.dishName,
      title: hook.template(shoot.offer.dishName, shoot.offer.outletName),
      outcome,
      views,
      followersGained,
      cashEarned,
      comedyScore: shoot.comedyScore,
    };

    setResult({
      vlog,
      comments: FAN_COMMENTS[outcome].slice(0, 3),
      newLevel,
      leveledUp,
    });

    onPublishComplete(vlog, newTotalFollowers);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[90%] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#161920] p-5 sm:p-6 shadow-2xl space-y-5">
        {!result ? (
          <>
            <div>
              <p className="text-xs font-medium text-amber-300">
                Shoot Complete · {shoot.offer.outletName}
              </p>
              <h2 className="font-display text-2xl font-bold text-white">
                Edit &amp; Upload Your 3D Vlog
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-[#111318] p-3">
                <span className="text-xs text-white/50">Comedy Score</span>
                <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-amber-300">
                  {shoot.comedyScore}%
                </p>
              </div>
              <div className="rounded-xl bg-[#111318] p-3">
                <span className="text-xs text-white/50">Comedy Gold</span>
                <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-emerald-400">
                  {shoot.goldCount}/3
                </p>
              </div>
              <div className="rounded-xl bg-[#111318] p-3">
                <span className="text-xs text-white/50">Quick-Draw</span>
                <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-white">
                  {shoot.fastCount}
                </p>
              </div>
              <div className="rounded-xl bg-[#111318] p-3">
                <span className="text-xs text-white/50">Collab Payout</span>
                <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-emerald-400">
                  {shoot.offer.payout > 0 ? `₹${shoot.offer.payout.toLocaleString('en-IN')}` : '₹0'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-white/80">Choose Video Title Hook:</p>
              {TITLE_HOOKS.map((hook) => {
                const selected = hook.id === selectedHookId;
                return (
                  <button
                    key={hook.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedHookId(hook.id);
                    }}
                    className={`w-full rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-amber-400 bg-[#1E222B]'
                        : 'border-white/10 bg-[#111318] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-amber-300">{hook.label}</span>
                      <span className="font-mono text-white/60">{hook.viralMultiplier}x Reach</span>
                    </div>
                    <p className="mt-1 font-display text-sm font-bold text-white">
                      “{hook.template(shoot.offer.dishName, shoot.offer.outletName)}”
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handlePublish}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3.5 text-sm font-bold text-[#111318] hover:bg-amber-400 cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Publish Vlog to Feed</span>
            </button>
          </>
        ) : (
          <>
            {result.leveledUp && (
              <div className="rounded-xl border border-amber-400 bg-[#1E222B] p-4">
                <div className="flex items-center gap-2.5 text-amber-300">
                  <Award className="h-5 w-5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold">LEVEL UP UNLOCKED!</p>
                    <h3 className="font-display text-lg font-extrabold text-white">
                      Level {result.newLevel.level}: {result.newLevel.title}
                    </h3>
                  </div>
                </div>
                <p className="mt-1 text-xs text-[#D3CEC4]">{result.newLevel.summary}</p>
              </div>
            )}

            <div className="rounded-xl border border-white/12 bg-[#111318] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                {result.vlog.outcome === 'VIRAL' ? <Flame className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
                <span>
                  {result.vlog.outcome === 'VIRAL'
                    ? 'VIDEO WENT VIRAL!'
                    : result.vlog.outcome === 'TRENDING'
                      ? 'TRENDING ON FEED!'
                      : result.vlog.outcome === 'DECENT'
                        ? 'STEADY VIEWS'
                        : 'FLOPPED 😅'}
                </span>
              </div>
              <h2 className="mt-1 font-display text-lg font-bold text-white">{result.vlog.title}</h2>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#111318] p-3.5">
                <span className="text-xs text-white/50">Views</span>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                  {formatIndianCount(result.vlog.views)}
                </p>
              </div>
              <div className="rounded-xl bg-[#111318] p-3.5">
                <span className="text-xs text-white/50">New Subs</span>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-300">
                  +{formatIndianCount(result.vlog.followersGained)}
                </p>
              </div>
              <div className="rounded-xl bg-[#111318] p-3.5">
                <span className="text-xs text-white/50">Earned</span>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-400">
                  {result.vlog.cashEarned > 0 ? `+₹${result.vlog.cashEarned.toLocaleString('en-IN')}` : '₹0'}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white/70">
                <MessageSquare className="h-3.5 w-3.5 text-amber-400" />
                <span>Audience Comments</span>
              </div>
              {result.comments.map((c, idx) => (
                <div key={idx} className="rounded-lg bg-[#111318] px-3.5 py-2.5 text-xs text-[#E5E0D5]">
                  {c}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onReturnToWorld}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3.5 text-sm font-bold text-[#111318] hover:bg-amber-400 cursor-pointer"
            >
              <span>Back to 3D Street World</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
