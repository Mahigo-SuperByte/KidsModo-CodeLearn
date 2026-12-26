import type { AudioMixerState, LanguageCode, MusicPatternId } from '../types';
import { getLanguageMeta } from '../i18n/translations';

interface MusicPatternDef {
  label: string;
  stepMs: number;
  bass: number[]; // 32 steps (2 full bars, 0 = rest)
  guitar: number[][]; // 32 steps of chord/riff notes
  kickSteps: number[];
  snareSteps: number[];
  accentHatSteps: number[];
}

// Upgraded 32-step (2-bar) playful Nintendo-inspired music patterns with real chord progressions!
export const MUSIC_PATTERNS: Record<MusicPatternId, MusicPatternDef> = {
  sunny: {
    label: 'Sunny Pop',
    stepMs: 122, // ~123 BPM upbeat coding groove
    // C - G - Am - F progression
    bass: [
      130.81, 0, 130.81, 196.0, 0, 130.81, 0, 146.83,
      98.0, 0, 98.0, 146.83, 0, 98.0, 0, 110.0,
      110.0, 0, 110.0, 164.81, 0, 110.0, 0, 123.47,
      87.31, 0, 87.31, 130.81, 0, 146.83, 164.81, 196.0,
    ],
    guitar: [
      [523.25, 659.25], [], [783.99], [659.25], [], [523.25, 659.25], [783.99], [],
      [392.0, 587.33], [], [783.99], [587.33], [], [493.88, 587.33], [659.25], [],
      [440.0, 523.25], [], [659.25], [523.25], [], [440.0, 659.25], [783.99], [659.25],
      [349.23, 523.25], [], [698.46], [523.25], [659.25], [587.33], [523.25, 783.99], [],
    ],
    kickSteps: [0, 4, 8, 12, 14, 16, 20, 24, 28, 30],
    snareSteps: [4, 12, 20, 28, 31],
    accentHatSteps: [2, 6, 10, 14, 18, 22, 26, 30],
  },
  arcade: {
    label: 'Arcade Rush',
    stepMs: 108, // Fast chiptune energy
    // Am - F - C - G
    bass: [
      110.0, 220.0, 110.0, 0, 110.0, 220.0, 130.81, 0,
      87.31, 174.61, 87.31, 0, 87.31, 174.61, 110.0, 0,
      130.81, 261.63, 130.81, 0, 130.81, 261.63, 146.83, 0,
      98.0, 196.0, 98.0, 196.0, 110.0, 123.47, 146.83, 196.0,
    ],
    guitar: [
      [659.25], [523.25], [440.0], [659.25], [880.0], [], [783.99], [659.25],
      [698.46], [523.25], [440.0], [698.46], [880.0], [], [783.99], [698.46],
      [783.99], [659.25], [523.25], [783.99], [1046.5], [], [987.77], [783.99],
      [587.33, 783.99], [], [880.0], [783.99], [659.25], [587.33], [659.25], [783.99],
    ],
    kickSteps: [0, 3, 6, 8, 12, 16, 19, 22, 24, 28, 30],
    snareSteps: [4, 12, 20, 26, 28, 31],
    accentHatSteps: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30],
  },
  chill: {
    label: 'Chill Lo-Fi',
    stepMs: 162, // Relaxed cozy study groove (~92 BPM)
    // Fmaj7 - Em7 - Dm7 - Cmaj7
    bass: [
      87.31, 0, 0, 0, 130.81, 0, 87.31, 0,
      82.41, 0, 0, 0, 123.47, 0, 82.41, 0,
      73.42, 0, 0, 0, 110.0, 0, 73.42, 0,
      65.41, 0, 0, 0, 98.0, 0, 110.0, 123.47,
    ],
    guitar: [
      [349.23, 440.0, 523.25], [], [], [659.25], [], [], [523.25], [],
      [329.63, 392.0, 493.88], [], [], [587.33], [], [], [493.88], [],
      [293.66, 349.23, 440.0], [], [], [523.25], [], [], [440.0], [],
      [261.63, 329.63, 392.0], [], [493.88], [], [523.25], [], [392.0], [],
    ],
    kickSteps: [0, 6, 16, 22, 26],
    snareSteps: [8, 24],
    accentHatSteps: [4, 12, 20, 28],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private noiseBuffer: AudioBuffer | null = null;
  public state: AudioMixerState = {
    musicOn: false,
    sfxOn: true,
    drums: true,
    bass: true,
    guitar: true,
    pattern: 'sunny',
    volume: 0.45,
  };

  constructor() {
    try {
      if (typeof window !== 'undefined') {
        const raw = window.localStorage.getItem('km_audio_prefs_v1');
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AudioMixerState>;
          if (parsed.pattern && MUSIC_PATTERNS[parsed.pattern]) {
            this.state.pattern = parsed.pattern;
          }
          if (typeof parsed.volume === 'number') this.state.volume = Math.min(1, Math.max(0.05, parsed.volume));
          if (typeof parsed.drums === 'boolean') this.state.drums = parsed.drums;
          if (typeof parsed.bass === 'boolean') this.state.bass = parsed.bass;
          if (typeof parsed.guitar === 'boolean') this.state.guitar = parsed.guitar;
          if (typeof parsed.sfxOn === 'boolean') this.state.sfxOn = parsed.sfxOn;
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  private savePrefs(): void {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(
          'km_audio_prefs_v1',
          JSON.stringify({
            pattern: this.state.pattern,
            volume: this.state.volume,
            drums: this.state.drums,
            bass: this.state.bass,
            guitar: this.state.guitar,
            sfxOn: this.state.sfxOn,
          })
        );
      }
    } catch {
      // Ignore
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.connect(this.ctx.destination);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.state.volume;
        this.masterGain.connect(comp);

        const bufLen = Math.floor(this.ctx.sampleRate * 0.16);
        this.noiseBuffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public updateMixer(next: Partial<AudioMixerState>): AudioMixerState {
    const patternChanged = Boolean(next.pattern && next.pattern !== this.state.pattern);
    this.state = { ...this.state, ...next };
    this.savePrefs();

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.state.volume, this.ctx.currentTime, 0.04);
    }

    if (patternChanged && this.state.musicOn) {
      this.stopOst();
      this.step = 0;
      this.startOst();
    } else if (this.state.musicOn) {
      this.startOst();
    } else {
      this.stopOst();
    }
    return { ...this.state };
  }

  public startOst(): void {
    if (this.timer !== null) return;
    this.ensureContext();
    this.state.musicOn = true;
    const pat = MUSIC_PATTERNS[this.state.pattern] || MUSIC_PATTERNS.sunny;
    this.timer = window.setInterval(() => {
      if (!this.state.musicOn) return;
      this.playSequencerStep(this.step);
      this.step = (this.step + 1) % 32;
    }, pat.stepMs);
  }

  public stopOst(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.state.musicOn = false;
  }

  private playSequencerStep(s: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const pat = MUSIC_PATTERNS[this.state.pattern] || MUSIC_PATTERNS.sunny;

    // 1. Drums track (punchy kick, snappy snare, rhythmic hi-hat)
    if (this.state.drums) {
      if (pat.kickSteps.includes(s)) this.triggerKick(ctx, now);
      if (pat.snareSteps.includes(s)) this.triggerSnare(ctx, now);
      if (pat.accentHatSteps.includes(s)) {
        this.triggerHat(ctx, now, this.state.pattern === 'chill' ? 0.04 : 0.075);
      } else if (this.state.pattern !== 'chill' && s % 2 === 1) {
        this.triggerHat(ctx, now, 0.025);
      }
    }

    // 2. Bass track (warm low-pass groove)
    if (this.state.bass) {
      const freq = pat.bass[s];
      if (freq > 0) {
        const osc = ctx.createOscillator();
        const sub = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = this.state.pattern === 'arcade' ? 'square' : 'sawtooth';
        sub.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        sub.frequency.setValueAtTime(freq * 0.5, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(this.state.pattern === 'chill' ? 380 : 640, now);
        const dur = this.state.pattern === 'chill' ? 0.36 : 0.2;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(this.state.pattern === 'arcade' ? 0.12 : 0.18, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(filter);
        sub.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        sub.start(now);
        osc.stop(now + dur + 0.02);
        sub.stop(now + dur + 0.02);
      }
    }

    // 3. Guitar / Lead chord track
    if (this.state.guitar) {
      const chord = pat.guitar[s];
      if (chord && chord.length > 0) {
        chord.forEach((note, idx) => {
          const offset = this.state.pattern === 'chill' ? idx * 0.018 : 0;
          const t = now + offset;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const filter = ctx.createBiquadFilter();
          osc.type = this.state.pattern === 'arcade' ? 'triangle' : 'triangle';
          osc.frequency.setValueAtTime(note, t);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(this.state.pattern === 'chill' ? 1400 : 2800, t);
          const dur = this.state.pattern === 'chill' ? 0.42 : 0.19;
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(chord.length > 1 ? 0.075 : 0.12, t + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.masterGain!);
          osc.start(t);
          osc.stop(t + dur + 0.02);
        });
      }
    }
  }

  private triggerKick(ctx: AudioContext, now: number): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  private triggerSnare(ctx: AudioContext, now: number): void {
    if (!this.masterGain || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.11);
  }

  private triggerHat(ctx: AudioContext, now: number, level: number): void {
    if (!this.masterGain || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6800, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.05);
  }

  public playButton(): void {
    if (!this.state.sfxOn) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.055);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playHover(): void {
    if (!this.state.sfxOn) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playDialogOpen(): void {
    if (!this.state.sfxOn) return;
    this.playToneSequence([392.0, 523.25, 659.25], 0.055, 0.16);
  }

  public playDialogClose(): void {
    if (!this.state.sfxOn) return;
    this.playToneSequence([523.25, 392.0], 0.05, 0.12);
  }

  public playSuccess(): void {
    if (!this.state.sfxOn) return;
    this.playToneSequence([523.25, 659.25, 783.99, 1046.5], 0.085, 0.24);
  }

  public playOops(): void {
    if (!this.state.sfxOn) return;
    this.playToneSequence([290, 220], 0.09, 0.18, 'sawtooth');
  }

  public playBadgeUnlock(): void {
    if (!this.state.sfxOn) return;
    this.playToneSequence([587.33, 783.99, 987.77, 1174.66], 0.085, 0.26);
  }

  public playLanguageAlert(code: LanguageCode): void {
    const meta = getLanguageMeta(code);
    if (this.state.sfxOn) {
      this.playToneSequence(meta.chimeFreqs, 0.08, 0.24);
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(meta.alertGreeting);
        utter.lang = meta.speechLang;
        utter.rate = 1.02;
        utter.pitch = 1.15;
        utter.volume = Math.min(1, this.state.volume * 1.6);
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // Optional
    }
  }

  private playToneSequence(
    freqs: number[],
    spacingSec: number,
    peakGain: number,
    type: OscillatorType = 'triangle'
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const base = ctx.currentTime;
    freqs.forEach((f, idx) => {
      const t = base + idx * spacingSec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peakGain, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }
}

export const soundEngine = new SoundEngine();
