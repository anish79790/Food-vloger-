import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Flame,
  Mic,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import { GAME_IMAGES } from '../data/gameData';
import { ShootCameraShot } from '../three/FoodWorldEngine';
import { DialogueChoice, FoodOffer, ShootSummary } from '../types/game';
import { sound } from '../utils/sound';

interface ComedyShootOverlayProps {
  offer: FoodOffer;
  channelName: string;
  onCameraShot?: (shot: ShootCameraShot) => void;
  onTriggerMemeShake?: () => void;
  onFinishShoot: (summary: ShootSummary) => void;
}

function formatTimecode(tenths: number): string {
  const totalSec = Math.floor(tenths / 10);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const frames = (tenths % 10) * 6;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

export function ComedyShootOverlay({
  offer,
  channelName,
  onCameraShot,
  onTriggerMemeShake,
  onFinishShoot,
}: ComedyShootOverlayProps) {
  const [beatIndex, setBeatIndex] = useState(0);
  const [hype, setHype] = useState(40);
  const [selectedChoice, setSelectedChoice] = useState<DialogueChoice | null>(null);
  const [goldCount, setGoldCount] = useState(0);
  const [fastCount, setFastCount] = useState(0);
  const [cringeCount, setCringeCount] = useState(0);
  const [beatStartMs, setBeatStartMs] = useState(() => Date.now());
  const [highlights, setHighlights] = useState<ShootSummary['highlights']>([]);
  const [recTenths, setRecTenths] = useState(0);
  const [vuLevels, setVuLevels] = useState<number[]>([35, 62, 48, 76, 52]);
  const [activeShot, setActiveShot] = useState<ShootCameraShot>('INTRO');
  const [memeBanner, setMemeBanner] = useState<string | null>(null);
  const [voiceActive, setVoiceActive] = useState<'vendor' | 'vlogger' | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const beat = offer.dialogueBeats[beatIndex];
  const isLastBeat = beatIndex === offer.dialogueBeats.length - 1;

  // Live ticking REC timecode & animated audio VU meter bars
  useEffect(() => {
    const id = window.setInterval(() => {
      setRecTenths((t) => t + 1);
      setVuLevels([
        22 + Math.round(Math.random() * 68),
        28 + Math.round(Math.random() * 70),
        18 + Math.round(Math.random() * 78),
        32 + Math.round(Math.random() * 64),
        20 + Math.round(Math.random() * 60),
      ]);
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  // Stop speech cleanly if overlay unmounts
  useEffect(() => {
    return () => {
      sound.stopSpeech();
    };
  }, []);

  // Auto-direct cinematic camera angles, street-food cooking SFX & vendor spoken voice lines per beat!
  useEffect(() => {
    if (!beat) return;
    setBeatStartMs(Date.now());
    const shot: ShootCameraShot =
      beatIndex === 0 ? 'INTRO' : beatIndex === 1 ? 'FOOD_CLOSEUP' : 'REACTION';
    setActiveShot(shot);
    onCameraShot?.(shot);

    const dishText = `${offer.id} ${offer.dishName} ${beat.stageAction}`.toLowerCase();
    if (dishText.includes('crunch') || dishText.includes('crisp')) {
      sound.playCrunch();
    } else if (dishText.includes('chai') || dishText.includes('pour') || dishText.includes('pani') || dishText.includes('dip')) {
      sound.playPour();
    } else {
      sound.playSizzle();
    }

    let cancelled = false;
    const speakTimer = window.setTimeout(() => {
      if (cancelled) return;
      void sound.speakExpressiveLine(beat.vendorLine, {
        speaker: 'vendor',
        speakerName: offer.vendorName,
        mood: `Cooking ${offer.dishName} at ${offer.outletName}. ${beat.stageAction}`,
        onStart: () => {
          if (!cancelled) {
            setVoiceNotice(null);
            setVoiceActive('vendor');
          }
        },
        onEnd: () => {
          if (!cancelled) setVoiceActive((curr) => (curr === 'vendor' ? null : curr));
        },
        onError: (msg) => {
          if (!cancelled) setVoiceNotice(msg);
        },
      });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(speakTimer);
    };
  }, [beat, beatIndex, offer.dialogueBeats, offer.dishName, offer.id, offer.outletName, offer.vendorName, onCameraShot]);

  const triggerFaaMoment = (label: string) => {
    sound.playFaaMeme();
    onTriggerMemeShake?.();
    setActiveShot('MEME_ZOOM');
    onCameraShot?.('MEME_ZOOM');
    setMemeBanner(label);
    window.setTimeout(() => {
      setMemeBanner((curr) => (curr === label ? null : curr));
    }, 1550);
  };

  const handleManualShot = (shot: ShootCameraShot) => {
    sound.playShutter();
    setActiveShot(shot);
    onCameraShot?.(shot);
  };

  const handleChoose = (choice: DialogueChoice) => {
    if (selectedChoice) return;
    setSelectedChoice(choice);

    const fastBonus = Date.now() - beatStartMs <= 5500;
    const bonusPoints = fastBonus && choice.quality !== 'CRINGE' ? 5 : 0;
    const nextHype = Math.max(15, Math.min(100, hype + choice.hypeDelta + bonusPoints));
    setHype(nextHype);

    if (fastBonus && choice.quality !== 'CRINGE') {
      setFastCount((c) => c + 1);
    }

    setHighlights((prev) => [
      ...prev,
      {
        vloggerLine: choice.vloggerLine,
        vendorComeback: choice.vendorComeback,
        quality: choice.quality,
        fastBonus,
      },
    ]);

    const isVolcanoSpiceBeat = offer.id === 'offer_gupta_golgappa' && beatIndex === 1;
    const isPeakMemeMoment =
      choice.quality === 'GOLD' ||
      choice.tone === 'Roast' ||
      isVolcanoSpiceBeat ||
      nextHype >= 82;

    if (choice.quality === 'GOLD') {
      setGoldCount((c) => c + 1);
      sound.playComedyGold();
    } else if (choice.quality === 'GOOD') {
      sound.playGoodReply();
    } else {
      setCringeCount((c) => c + 1);
      sound.playCringe();
    }

    const vloggerMood =
      choice.tone === 'Roast'
        ? 'Cheeky playful roast with big grin and comedic timing'
        : choice.tone === 'Dramatic'
          ? 'Over-the-top excited food vlogger hype and awe'
          : choice.tone === 'Witty'
            ? 'Clever, upbeat witty joke with chuckle'
            : 'Polite conversational Indian vlogger tone';

    const vendorMood =
      choice.quality === 'GOLD'
        ? 'Bursting with laughter, super impressed and delighted street vendor comeback'
        : choice.quality === 'CRINGE'
          ? 'Playfully annoyed, teasing and sarcastic street vendor scolding'
          : 'Amused, friendly Indian vendor banter';

    if (isPeakMemeMoment) {
      const badgeText = isVolcanoSpiceBeat
        ? 'FAA!! FAA!! VOLCANO SPICE!!'
        : choice.tone === 'Roast'
          ? 'FAA!! FAA!! SAVAGE ROAST!!'
          : 'FAA!! FAA!! COMEDY GOLD!!';
      triggerFaaMoment(badgeText);
    } else {
      setActiveShot('REACTION');
      onCameraShot?.('REACTION');
    }

    // Play two-way human dialogue: Vlogger punchline -> Vendor expressive comeback!
    void (async () => {
      await sound.speakExpressiveLine(choice.vloggerLine, {
        speaker: 'vlogger',
        speakerName: channelName,
        mood: vloggerMood,
        onStart: () => setVoiceActive('vlogger'),
        onEnd: () => setVoiceActive((curr) => (curr === 'vlogger' ? null : curr)),
        onError: (msg) => setVoiceNotice(msg),
      });
      await sound.speakExpressiveLine(choice.vendorComeback, {
        speaker: 'vendor',
        speakerName: offer.vendorName,
        mood: vendorMood,
        onStart: () => setVoiceActive('vendor'),
        onEnd: () => setVoiceActive((curr) => (curr === 'vendor' ? null : curr)),
        onError: (msg) => setVoiceNotice(msg),
      });
    })();
  };

  const handleNext = () => {
    sound.stopSpeech();
    sound.playClick();
    if (!isLastBeat) {
      setBeatIndex((i) => i + 1);
      setSelectedChoice(null);
      return;
    }

    onFinishShoot({
      offer,
      comedyScore: hype,
      goldCount,
      fastCount,
      cringeCount,
      highlights,
    });
  };

  const toneBadgeStyle = (tone: DialogueChoice['tone']) => {
    if (tone === 'Roast') return 'bg-rose-500/25 text-rose-200 border-rose-400/45';
    if (tone === 'Witty') return 'bg-amber-500/25 text-amber-200 border-amber-400/45';
    if (tone === 'Dramatic') return 'bg-purple-500/25 text-purple-200 border-purple-400/45';
    return 'bg-sky-500/20 text-sky-200 border-sky-400/40';
  };

  const toneLabel = (tone: DialogueChoice['tone']) => {
    if (tone === 'Roast') return 'SAVAGE ROAST';
    if (tone === 'Witty') return 'WITTY';
    if (tone === 'Dramatic') return 'DRAMATIC HYPE';
    return 'DESI SAFE';
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-2.5 sm:p-4">
      {/* === 1. AUTHENTIC YOUTUBE VLOG CAMERA VIEWFINDER CORNER BRACKETS === */}
      <div className="pointer-events-none fixed inset-3 top-12 z-20">
        <div className="absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-white/65 rounded-tl-sm" />
        <div className="absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-white/65 rounded-tr-sm" />
        <div className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-white/65 rounded-bl-sm" />
        <div className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-white/65 rounded-br-sm" />
        {/* Subtle center focus crosshairs */}
        <div className="absolute top-[34%] left-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 opacity-45">
          <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-white/80" />
          <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-white/80" />
        </div>
      </div>

      {/* === 2. TOP VIEWFINDER REC TELEMETRY BAR (Compact, clears top HUD) === */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-2 px-2">
        {/* Blinking REC Badge + Live Timecode + Audio VU Level Bars */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-white/15 bg-[#0A0E16]/82 px-2.5 py-1 shadow-lg">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-wider text-rose-400">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse shadow-[0_0_8px_#f43f5e]" />
            REC
          </span>
          <span className="font-mono text-[11px] font-bold text-white/95">
            {formatTimecode(recTenths)}
          </span>
          <span className="hidden sm:inline text-[10px] font-mono text-white/50">
            4K 60 · ISO 400
          </span>

          {/* Live Animated Microphone Audio VU Bars */}
          <div className="ml-1 flex items-end gap-[2px] h-3.5 border-l border-white/15 pl-2">
            <Mic className="h-3 w-3 text-emerald-400 mr-0.5 self-center" />
            {vuLevels.map((lv, idx) => (
              <span
                key={idx}
                className={`w-[3px] rounded-t-sm transition-all duration-75 ${
                  lv > 72 ? 'bg-rose-400' : lv > 48 ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ height: `${Math.max(20, lv)}%` }}
              />
            ))}
          </div>
        </div>

        {/* Right: Camera Angle Switcher + Live Comedy Hype Meter */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <div className="hidden sm:flex items-center gap-1 rounded-lg border border-white/15 bg-[#0A0E16]/82 p-0.5">
            {(
              [
                ['INTRO', 'Wide'],
                ['FOOD_CLOSEUP', 'Food'],
                ['REACTION', 'Face'],
              ] as const
            ).map(([shotKey, label]) => (
              <button
                key={shotKey}
                type="button"
                onClick={() => handleManualShot(shotKey)}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                  activeShot === shotKey
                    ? 'bg-amber-400 text-[#111318]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <Camera className="h-2.5 w-2.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-[#0A0E16]/85 px-2.5 py-1 shadow-lg">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-mono text-[11px] font-extrabold text-amber-300">
              {hype}%
            </span>
            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-300"
                style={{ width: `${hype}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* === 3. PEAK COMEDY "FAA!! FAA!!" MEME STAMP (Upper-Center, Never Blocks Dialogue) === */}
      {memeBanner && (
        <div className="pointer-events-none mx-auto my-auto flex flex-col items-center animate-bounce">
          <div className="-rotate-3 rounded-xl border-2 border-yellow-300 bg-gradient-to-r from-rose-600 via-orange-500 to-amber-500 px-4 py-1.5 shadow-[0_0_28px_rgba(249,115,22,0.75)]">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 fill-yellow-200 text-yellow-100" />
              <span className="font-display text-base sm:text-xl font-black tracking-wider text-white drop-shadow">
                {memeBanner}
              </span>
              <Volume2 className="h-4 w-4 text-yellow-100" />
            </div>
          </div>
        </div>
      )}

      {/* === 4. COMPACT BOTTOM VISUAL NOVEL DIALOGUE DOCK (Upper 65%+ 3D Cutscene Open!) === */}
      <div className="pointer-events-auto mx-auto w-full max-w-2xl rounded-2xl border border-white/18 bg-[#0C101A]/88 p-2.5 sm:p-3 shadow-2xl">
        {/* Live Food-Prep Action Subtitle + Beat Progress */}
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px]">
          <span className="inline-flex items-center gap-1 truncate font-semibold text-amber-300">
            <Sparkles className="h-3 w-3 shrink-0" />
            <span className="truncate">{beat.stageAction}</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {voiceActive && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                <Volume2 className="h-3 w-3 animate-pulse" />
                <span>{voiceActive === 'vlogger' ? 'You' : offer.vendorName.split(' ')[0]}</span>
              </span>
            )}
            {voiceNotice && (
              <span className="max-w-[140px] truncate text-[9px] text-rose-300" title={voiceNotice}>
                Voice unavailable
              </span>
            )}
            <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white/80">
              {beat.phaseLabel} · {beatIndex + 1}/{offer.dialogueBeats.length}
            </span>
          </div>
        </div>

        {/* Visual Novel Speaker Portrait + Crisp Speech Box */}
        <div className="flex items-start gap-2.5">
          {/* Speaker Portrait Thumbnail */}
          <div className="relative shrink-0">
            <img
              src={selectedChoice ? GAME_IMAGES.vendorAvatar : GAME_IMAGES.vendorAvatar}
              alt={offer.vendorName}
              className="h-12 w-12 sm:h-14 sm:w-14 rounded-xl border-2 border-amber-400/75 object-cover shadow-lg"
            />
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-amber-400 px-1.5 py-0.2 text-[8px] font-black uppercase text-[#111318]">
              {offer.vendorName.split(' ')[0]}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            {!selectedChoice ? (
              <>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-extrabold text-amber-300">
                    {offer.vendorName}
                  </span>
                  <span className="text-[10px] text-white/45">· {offer.outletName}</span>
                </div>
                <p className="mt-0.5 text-xs sm:text-sm font-semibold leading-snug text-[#F7F4EC]">
                  {beat.vendorLine}
                </p>
              </>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 rounded-lg border border-sky-400/30 bg-sky-500/12 px-2 py-1">
                  <img
                    src={GAME_IMAGES.vloggerAvatar}
                    alt={channelName}
                    className="h-6 w-6 rounded-full border border-sky-300/70 object-cover shrink-0"
                  />
                  <p className="text-[11px] font-medium leading-tight text-sky-100">
                    <span className="font-bold text-sky-300">{channelName}: </span>
                    {selectedChoice.vloggerLine}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-white/12 bg-white/6 px-2.5 py-1.5">
                  <p className="text-xs font-semibold leading-snug text-white">
                    {selectedChoice.vendorComeback}
                  </p>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-black ${
                      selectedChoice.quality === 'GOLD'
                        ? 'bg-emerald-500/25 text-emerald-300'
                        : selectedChoice.quality === 'GOOD'
                          ? 'bg-amber-500/25 text-amber-300'
                          : 'bg-rose-500/25 text-rose-300'
                    }`}
                  >
                    {selectedChoice.hypeDelta >= 0 ? `+${selectedChoice.hypeDelta}` : selectedChoice.hypeDelta}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Compact Branching Visual Novel Choice Chips OR Next Beat Button */}
        {!selectedChoice ? (
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
            {beat.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => handleChoose(choice)}
                className="group flex flex-col justify-between rounded-xl border border-white/14 bg-[#171C28]/92 px-2.5 py-1.5 text-left transition-all hover:border-amber-400/75 hover:bg-[#1F2636] active:scale-[0.98] cursor-pointer"
              >
                <span
                  className={`mb-1 inline-flex w-fit items-center rounded border px-1.5 py-0.2 text-[9px] font-extrabold tracking-wide ${toneBadgeStyle(
                    choice.tone
                  )}`}
                >
                  {toneLabel(choice.tone)}
                </span>
                <span className="text-[11px] leading-tight text-[#F1ECE2] line-clamp-2">
                  {choice.vloggerLine}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => triggerFaaMoment('FAA!! FAA!! REPLAY!!')}
              className="inline-flex items-center gap-1 rounded-lg border border-orange-400/45 bg-orange-500/18 px-2.5 py-1.5 text-[11px] font-extrabold text-orange-200 hover:bg-orange-500/30 cursor-pointer"
            >
              <Zap className="h-3.5 w-3.5 text-yellow-300" />
              <span>FAA!! Sound</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-1.5 text-xs font-extrabold text-[#111318] shadow-lg transition-colors hover:bg-amber-300 cursor-pointer"
            >
              <span>{isLastBeat ? 'Wrap Shoot & Edit Vlog' : 'Next Cutscene Shot'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
