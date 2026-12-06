// Synthesized Web Audio API feedback, street-food SFX, spoken voice lines & "FAA!! FAA!!" meme hit

class SoundManager {
  private ctx: AudioContext | null = null;
  private _muted = false;
  private noiseBuffer: AudioBuffer | null = null;

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(val: boolean) {
    this._muted = val;
    if (val) {
      this.stopSpeech();
    }
  }

  private getContext(): AudioContext | null {
    if (this._muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = ctx.sampleRate * 1.2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(540, 0.055, 'triangle', 0.055);
  }

  playNotification() {
    this.playTone(660, 0.09, 'sine', 0.07, 0);
    this.playTone(880, 0.14, 'sine', 0.07, 0.08);
  }

  playRecStart() {
    this.playTone(960, 0.08, 'square', 0.045, 0);
    this.playTone(1320, 0.11, 'square', 0.05, 0.1);
  }

  playShutter() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2400, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.06);
    this.playTone(1480, 0.045, 'triangle', 0.04, 0.02);
  }

  playGateSound(opening: boolean) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(opening ? 130 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(opening ? 210 : 105, now + 0.24);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  /** Street-food hot tawa sizzle SFX (butter bun, pav bhaji, momos, dhaba) */
  playSizzle(duration = 0.65) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(4200, now);
    band.frequency.linearRampToValueAtTime(2600, now + duration);
    band.Q.setValueAtTime(1.1, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(band);
    band.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  /** Pouring kadak chai / dipping spicy golgappa pani SFX */
  playPour(duration = 0.72) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.exponentialRampToValueAtTime(1950, now + duration);
    filter.Q.setValueAtTime(3.2, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  /** Crispy golgappa / kurkure momo ASMR crunch SFX */
  playCrunch() {
    const ctx = this.getContext();
    if (!ctx) return;
    [0, 0.075, 0.14].forEach((offset, i) => {
      const now = ctx.currentTime + offset;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(1800 + i * 650, now);
      hp.Q.setValueAtTime(1.8, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14 - i * 0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      src.connect(hp);
      hp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.075);
    });
  }

  /**
   * Iconic "FAA!! FAA!!" Meme Comedy Sound Effect!
   * Layered punchy brassy vocal-formant double blast ("FAAA!! FAAA!!")
   * triggered on savage roasts, extreme spicy reactions, & peak comedy moments.
   */
  playFaaMeme() {
    const ctx = this.getContext();
    if (!ctx) return;

    const triggerHit = (delay: number, baseFreq: number, dur: number) => {
      const now = ctx.currentTime + delay;

      // 1. Crisp "F-" fricative air burst right before the vowel hit
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const fricFilter = ctx.createBiquadFilter();
      fricFilter.type = 'highpass';
      fricFilter.frequency.setValueAtTime(3200, now);
      const fricGain = ctx.createGain();
      fricGain.gain.setValueAtTime(0.09, now);
      fricGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      noise.connect(fricFilter);
      fricFilter.connect(fricGain);
      fricGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.055);

      // 2. Stacked brassy sawtooth voices pushed through open "AAH!" vowel formant filter
      const formant1 = ctx.createBiquadFilter();
      formant1.type = 'bandpass';
      formant1.frequency.setValueAtTime(760, now + 0.02);
      formant1.frequency.exponentialRampToValueAtTime(1180, now + dur * 0.7);
      formant1.Q.setValueAtTime(2.6, now);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, now + 0.015);
      master.gain.linearRampToValueAtTime(0.18, now + 0.04);
      master.gain.setValueAtTime(0.16, now + dur * 0.65);
      master.gain.exponentialRampToValueAtTime(0.001, now + dur);

      [1, 1.008, 1.498, 2.0].forEach((mult, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(baseFreq * mult * 0.92, now + 0.015);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * mult * 1.06, now + 0.075);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * mult * 0.97, now + dur);
        const subGain = ctx.createGain();
        subGain.gain.setValueAtTime(idx < 2 ? 0.36 : 0.18, now);
        osc.connect(subGain);
        subGain.connect(formant1);
        subGain.connect(master);
        osc.start(now + 0.015);
        osc.stop(now + dur + 0.03);
      });

      formant1.connect(master);
      master.connect(ctx.destination);
    };

    // Classic double-punch comedic "FAA!! FAA!!" timing
    triggerHit(0.0, 293.66, 0.24);
    triggerHit(0.27, 329.63, 0.34);
  }

  // =========================================================================
  // EXPRESSIVE HUMAN VOICE DIALOGUE VIA GEMINI 3.8 FLASH TTS (/api/tts)
  // =========================================================================
  private activeVoiceAudio: HTMLAudioElement | null = null;
  private voiceSessionToken = 0;
  private ttsAudioCache = new Map<string, string>();
  private ttsInflight = new Map<string, Promise<string | null>>();
  private lastTtsError: string | null = null;
  private ttsCooldownUntil = 0;

  public getLastVoiceError(): string | null {
    return this.lastTtsError;
  }

  private buildVoiceProfile(options: {
    speaker: 'vendor' | 'vlogger' | 'shopkeeper';
    speakerName?: string;
    mood?: string;
  }): { voiceName: string; style: string } {
    const name = (options.speakerName || '').toLowerCase();
    const mood = options.mood || '';

    if (options.speaker === 'vlogger') {
      return {
        voiceName: 'Puck',
        style: `Charismatic, energetic young Indian YouTube street-food vlogger speaking natural Hinglish with playful humor and excitement. ${mood}`.trim(),
      };
    }

    const isFemale = /aunty|didi|mata|bhabhi|ma|behen|kavita|sunita|priya/i.test(name);
    if (isFemale) {
      return {
        voiceName: 'Kore',
        style: `Warm, expressive Indian street-food vendor woman speaking natural conversational Hinglish with pride, warmth and playful banter. ${mood}`.trim(),
      };
    }

    const isDeepElder = /chacha|papa|sardar|paaji|sharma|gupta|halwai|lala|baba|nawab|ustad/i.test(name);
    if (isDeepElder) {
      return {
        voiceName: 'Charon',
        style: `Jolly, seasoned Indian bazaar halwai and dhaba master speaking authentic lively Hinglish with booming warmth, witty teasing and natural street rhythm. ${mood}`.trim(),
      };
    }

    if (options.speaker === 'shopkeeper') {
      return {
        voiceName: 'Fenrir',
        style: `Friendly, welcoming Indian market shopkeeper speaking natural conversational Hinglish with lively bazaar warmth. ${mood}`.trim(),
      };
    }

    return {
      voiceName: 'Fenrir',
      style: `Lively, charismatic North Indian street-food vendor speaking authentic Hinglish with expressive humor, warmth and energetic flair. ${mood}`.trim(),
    };
  }

  private formatExpressiveDialogue(rawText: string): string {
    return rawText
      .replace(/["“”*]/g, '')
      .replace(/<\/?(?:laugh|gasp|breath)>/gi, '')
      .replace(/₹\s*(\d+)/g, '$1 rupees')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private async fetchGeminiTtsUrl(
    rawText: string,
    options: {
      speaker: 'vendor' | 'vlogger' | 'shopkeeper';
      speakerName?: string;
      mood?: string;
    }
  ): Promise<string | null> {
    const text = this.formatExpressiveDialogue(rawText);
    if (!text) return null;

    const { voiceName, style } = this.buildVoiceProfile(options);
    const cacheKey = `${voiceName}|${style}|${text}`;

    const cached = this.ttsAudioCache.get(cacheKey);
    if (cached) return cached;

    if (Date.now() < this.ttsCooldownUntil) {
      return null;
    }

    const inflight = this.ttsInflight.get(cacheKey);
    if (inflight) return inflight;

    const task = (async () => {
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            voiceName,
            style,
            speakerName: options.speakerName || options.speaker,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
          retryAfterSeconds?: number;
        };
        if (!res.ok || !data.audioBase64) {
          if (res.status === 429) {
            const waitSec = Math.min(300, Math.max(20, data.retryAfterSeconds || 60));
            this.ttsCooldownUntil = Date.now() + waitSec * 1000;
          }
          this.lastTtsError = data.error || `Voice API error (${res.status})`;
          return null;
        }
        this.lastTtsError = null;
        this.ttsCooldownUntil = 0;
        const mime = data.mimeType || 'audio/wav';
        const dataUrl = `data:${mime};base64,${data.audioBase64}`;
        if (this.ttsAudioCache.size > 90) {
          const oldest = this.ttsAudioCache.keys().next().value;
          if (oldest) this.ttsAudioCache.delete(oldest);
        }
        this.ttsAudioCache.set(cacheKey, dataUrl);
        return dataUrl;
      } catch (err) {
        this.lastTtsError = err instanceof Error ? err.message : 'Network error loading voice';
        return null;
      } finally {
        this.ttsInflight.delete(cacheKey);
      }
    })();

    this.ttsInflight.set(cacheKey, task);
    return task;
  }

  /** Pre-warm upcoming dialogue lines in background (skipped during quota cooldown) */
  prefetchSpeechLine(
    rawText: string,
    options: {
      speaker: 'vendor' | 'vlogger' | 'shopkeeper';
      speakerName?: string;
      mood?: string;
    }
  ) {
    if (this._muted || typeof window === 'undefined' || Date.now() < this.ttsCooldownUntil) return;
    void this.fetchGeminiTtsUrl(rawText, options);
  }

  /** Plays expressive human-like voice via Gemini 3.8 Flash TTS (/api/tts) */
  async speakExpressiveLine(
    rawText: string,
    options: {
      speaker: 'vendor' | 'vlogger' | 'shopkeeper';
      speakerName?: string;
      mood?: string;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (msg: string) => void;
    }
  ): Promise<boolean> {
    if (this._muted || typeof window === 'undefined') {
      options.onEnd?.();
      return false;
    }

    this.stopSpeech();
    const token = ++this.voiceSessionToken;

    const audioUrl = await this.fetchGeminiTtsUrl(rawText, options);
    if (this._muted || token !== this.voiceSessionToken) {
      options.onEnd?.();
      return false;
    }

    if (!audioUrl) {
      if (this.lastTtsError) {
        options.onError?.(this.lastTtsError);
      }
      options.onEnd?.();
      return false;
    }

    return new Promise<boolean>((resolve) => {
      if (this._muted || token !== this.voiceSessionToken) {
        options.onEnd?.();
        resolve(false);
        return;
      }
      const audio = new Audio(audioUrl);
      audio.volume = 0.96;
      this.activeVoiceAudio = audio;

      const finish = (ok: boolean) => {
        if (this.activeVoiceAudio === audio) {
          this.activeVoiceAudio = null;
        }
        options.onEnd?.();
        resolve(ok);
      };

      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      options.onStart?.();
      audio.play().catch(() => finish(false));
    });
  }

  /** Backwards-compatible wrapper for simple callers */
  speakLine(rawText: string, speaker: 'vendor' | 'vlogger', speakerName?: string, mood?: string) {
    void this.speakExpressiveLine(rawText, { speaker, speakerName, mood });
  }

  stopSpeech() {
    this.voiceSessionToken++;
    if (this.activeVoiceAudio) {
      try {
        this.activeVoiceAudio.pause();
        this.activeVoiceAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.activeVoiceAudio = null;
    }
  }

  playComedyGold() {
    this.playTone(523.25, 0.09, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.09, 'triangle', 0.09, 0.07);
    this.playTone(783.99, 0.12, 'triangle', 0.1, 0.14);
    this.playTone(1046.5, 0.22, 'triangle', 0.1, 0.22);
  }

  playGoodReply() {
    this.playTone(493.88, 0.08, 'sine', 0.07, 0);
    this.playTone(659.25, 0.14, 'sine', 0.08, 0.08);
  }

  playCringe() {
    this.playTone(280, 0.14, 'sawtooth', 0.05, 0);
    this.playTone(215, 0.22, 'sawtooth', 0.05, 0.13);
  }

  playCash() {
    this.playTone(1046.5, 0.07, 'sine', 0.07, 0);
    this.playTone(1318.5, 0.16, 'sine', 0.08, 0.06);
  }

  playViral() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.18, 'triangle', 0.08, idx * 0.075);
    });
  }

  // =========================================================================
  // LIVING OPEN-WORLD ENVIRONMENT, WEATHER, TRAFFIC & SUV ENGINE AUDIO
  // =========================================================================
  private ambientInitialized = false;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private cityHumGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private tireGain: GainNode | null = null;
  private natureTimer = 2.5;
  private trafficWhooshCooldown = 0;
  private footstepTimer = 0;

  private ensureAmbientGraph(): boolean {
    const ctx = this.getContext();
    if (!ctx || ctx.state !== 'running') return false;
    if (this.ambientInitialized) return true;

    try {
      // Looping 2.5s pink-tinted noise buffer for natural outdoor breeze, traffic hum & tire roll
      const len = Math.floor(ctx.sampleRate * 2.5);
      const pinkBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = pinkBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + white * 0.5362) * 0.08;
      }

      // 1. Soft Outdoor Weather Breeze
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = pinkBuf;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 0.7;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.0001;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      windSrc.start();

      // 2. Distant City & Bazaar Street Ambience Hum
      const citySrc = ctx.createBufferSource();
      citySrc.buffer = pinkBuf;
      citySrc.loop = true;
      const cityFilter = ctx.createBiquadFilter();
      cityFilter.type = 'lowpass';
      cityFilter.frequency.value = 210;
      const cityHumGain = ctx.createGain();
      cityHumGain.gain.value = 0.0001;
      citySrc.connect(cityFilter);
      cityFilter.connect(cityHumGain);
      cityHumGain.connect(ctx.destination);
      citySrc.start();

      // 3. SUV Engine Purr (Dual Harmonic Oscillators through Warm Lowpass Filter)
      const engineOsc1 = ctx.createOscillator();
      engineOsc1.type = 'sawtooth';
      engineOsc1.frequency.value = 48;
      const engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'triangle';
      engineOsc2.frequency.value = 96;
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 180;
      engineFilter.Q.value = 1.4;
      const engineGain = ctx.createGain();
      engineGain.gain.value = 0.0001;
      engineOsc1.connect(engineFilter);
      engineOsc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc1.start();
      engineOsc2.start();

      // 4. SUV Asphalt Tire Roll Rumble
      const tireSrc = ctx.createBufferSource();
      tireSrc.buffer = pinkBuf;
      tireSrc.loop = true;
      const tireFilter = ctx.createBiquadFilter();
      tireFilter.type = 'bandpass';
      tireFilter.frequency.value = 290;
      tireFilter.Q.value = 0.9;
      const tireGain = ctx.createGain();
      tireGain.gain.value = 0.0001;
      tireSrc.connect(tireFilter);
      tireFilter.connect(tireGain);
      tireGain.connect(ctx.destination);
      tireSrc.start();

      this.windGain = windGain;
      this.windFilter = windFilter;
      this.cityHumGain = cityHumGain;
      this.engineOsc1 = engineOsc1;
      this.engineOsc2 = engineOsc2;
      this.engineFilter = engineFilter;
      this.engineGain = engineGain;
      this.tireGain = tireGain;
      this.ambientInitialized = true;
      return true;
    } catch {
      return false;
    }
  }

  /** Called smoothly every frame from the 3D engine to drive wind, birds/crickets, traffic, footsteps & SUV engine */
  updateAmbientEnvironment(params: {
    inHouse: boolean;
    isDriving: boolean;
    speedKmh: number;
    timeHours: number;
    nearRoad: boolean;
    nearStall: boolean;
    nearTrafficDist: number;
    isWalking: boolean;
    delta: number;
  }) {
    const { inHouse, isDriving, speedKmh, timeHours, nearRoad, nearStall, nearTrafficDist, isWalking, delta } = params;

    if (this._muted) {
      this.silenceAmbient();
      return;
    }
    if (!this.ensureAmbientGraph() || !this.ctx) return;

    const now = this.ctx.currentTime;
    const isNight = timeHours >= 18.8 || timeHours < 5.5;

    // 1. Natural Weather Breeze (gentle outdoor air movement, softly muffled indoors)
    const breezeSwell = 0.78 + 0.22 * Math.sin(now * 0.35);
    const targetWind = inHouse ? 0.012 : (isDriving ? 0.065 + Math.min(0.08, speedKmh * 0.0012) : 0.052) * breezeSwell;
    this.windGain?.gain.setTargetAtTime(targetWind, now, 0.18);
    this.windFilter?.frequency.setTargetAtTime(inHouse ? 220 : isDriving ? 460 + speedKmh * 6 : 360 + breezeSwell * 90, now, 0.2);

    // 2. Distant Indian City / Street Traffic Ambience
    const targetCity = inHouse ? 0.01 : nearRoad ? 0.075 : nearStall ? 0.062 : 0.04;
    this.cityHumGain?.gain.setTargetAtTime(targetCity, now, 0.25);

    // 3. Dynamic SUV Engine & Road Tire-Roll Audio
    if (isDriving) {
      const absSpeed = Math.min(85, Math.abs(speedKmh));
      const baseHz = 44 + absSpeed * 1.15;
      this.engineOsc1?.frequency.setTargetAtTime(baseHz, now, 0.08);
      this.engineOsc2?.frequency.setTargetAtTime(baseHz * 2.02, now, 0.08);
      this.engineFilter?.frequency.setTargetAtTime(160 + absSpeed * 5.2, now, 0.08);
      this.engineGain?.gain.setTargetAtTime(0.042 + absSpeed * 0.00055, now, 0.08);
      this.tireGain?.gain.setTargetAtTime(Math.min(0.075, absSpeed * 0.0011), now, 0.1);
    } else {
      this.engineGain?.gain.setTargetAtTime(0.0001, now, 0.12);
      this.tireGain?.gain.setTargetAtTime(0.0001, now, 0.12);
    }

    // 4. Natural Passing Traffic Car Whoosh when standing/driving near moving traffic!
    if (this.trafficWhooshCooldown > 0) this.trafficWhooshCooldown -= delta;
    if (!inHouse && nearTrafficDist < 11.5 && this.trafficWhooshCooldown <= 0) {
      this.playTrafficWhoosh(Math.max(0.25, 1 - nearTrafficDist / 12));
      this.trafficWhooshCooldown = 2.6;
    }

    // 5. Natural Time-of-Day Wildlife (Morning/Day Indian Garden Birdsong & Night Crickets!)
    this.natureTimer -= delta;
    if (this.natureTimer <= 0) {
      if (!inHouse && !isDriving) {
        if (isNight) {
          this.playCricketChirp();
          this.natureTimer = 2.8 + Math.random() * 3.5;
        } else {
          this.playBirdChirp();
          this.natureTimer = 4.2 + Math.random() * 5.2;
        }
      } else {
        this.natureTimer = 2.5;
      }
    }

    // 6. Soft Synced Footsteps while walking
    if (isWalking && !isDriving) {
      this.footstepTimer -= delta;
      if (this.footstepTimer <= 0) {
        this.playFootstep(inHouse);
        this.footstepTimer = 0.42;
      }
    } else {
      this.footstepTimer = 0.08;
    }
  }

  private silenceAmbient() {
    if (!this.ctx || !this.ambientInitialized) return;
    const now = this.ctx.currentTime;
    this.windGain?.gain.setTargetAtTime(0.0001, now, 0.06);
    this.cityHumGain?.gain.setTargetAtTime(0.0001, now, 0.06);
    this.engineGain?.gain.setTargetAtTime(0.0001, now, 0.06);
    this.tireGain?.gain.setTargetAtTime(0.0001, now, 0.06);
  }

  stopAmbient() {
    this.silenceAmbient();
  }

  private playTrafficWhoosh(intensity: number) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(190, now + 0.72);
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.048 * intensity, now + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.8);
  }

  private playBirdChirp() {
    const ctx = this.getContext();
    if (!ctx) return;
    const base = 2400 + Math.random() * 900;
    [0, 0.14].forEach((offset, idx) => {
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * (idx === 0 ? 1.28 : 1.16), now + 0.075);
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(0.018, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    });
  }

  private playCricketChirp() {
    const ctx = this.getContext();
    if (!ctx) return;
    [0, 0.07, 0.14].forEach((offset) => {
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4150 + Math.random() * 140, now);
      gain.gain.setValueAtTime(0.0006, now);
      gain.gain.linearRampToValueAtTime(0.011, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.048);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    });
  }

  private playFootstep(inHouse: boolean) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(inHouse ? 460 : 880, now);
    filter.Q.value = inHouse ? 2.2 : 1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(inHouse ? 0.022 : 0.028, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.065);
  }

  /** Realistic Indian SUV Dual-Tone Horn (press H while driving!) */
  playCarHorn() {
    this.playTone(415, 0.22, 'sawtooth', 0.042, 0);
    this.playTone(523, 0.22, 'sawtooth', 0.038, 0);
  }
}

export const sound = new SoundManager();
