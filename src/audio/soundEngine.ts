import type { AudioMixerState, LanguageCode } from '../types';
import { getLanguageMeta } from '../i18n/translations';

// Playful Nintendo-inspired 120 BPM sequencer with Drums, Bass, and Guitar tracks
const STEP_MS = 125; // 16th-note feel at 120 BPM (8th-note groove with swing)
const BASS_PATTERN = [130.81, 0, 130.81, 0, 146.83, 0, 164.81, 0, 174.61, 0, 174.61, 0, 196.0, 0, 164.81, 0];
const GUITAR_CHORD_NOTES = [
  [523.25, 659.25], // C
  [0, 0],
  [523.25, 783.99],
  [659.25, 0],
  [587.33, 698.46], // Dm
  [0, 0],
  [659.25, 783.99],
  [587.33, 0],
  [523.25, 698.46], // F
  [0, 0],
  [698.46, 880.0],
  [659.25, 0],
  [587.33, 783.99], // G
  [0, 0],
  [783.99, 987.77],
  [659.25, 0],
];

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
    volume: 0.45,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.state.volume;
        this.masterGain.connect(this.ctx.destination);

        // Pre-build short noise buffer for snare & hi-hat
        const bufLen = Math.floor(this.ctx.sampleRate * 0.15);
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
    this.state = { ...this.state, ...next };
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.state.volume, this.ctx.currentTime, 0.04);
    }
    if (this.state.musicOn) {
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
    this.timer = window.setInterval(() => {
      if (!this.state.musicOn) return;
      this.playSequencerStep(this.step);
      this.step = (this.step + 1) % 16;
    }, STEP_MS);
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

    // 1. Drums track (Kick, Snare, Hi-Hat)
    if (this.state.drums) {
      if (s === 0 || s === 4 || s === 8 || s === 12 || s === 14) {
        this.triggerKick(ctx, now);
      }
      if (s === 4 || s === 12) {
        this.triggerSnare(ctx, now);
      }
      if (s % 2 === 0 || s === 15) {
        this.triggerHat(ctx, now, s % 4 === 2 ? 0.08 : 0.045);
      }
    }

    // 2. Bass track (bouncy round triangle-saw hybrid)
    if (this.state.bass) {
      const freq = BASS_PATTERN[s];
      if (freq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(520, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.21);
      }
    }

    // 3. Guitar track (plucky upbeat chords / riffs)
    if (this.state.guitar) {
      const pair = GUITAR_CHORD_NOTES[s];
      for (const note of pair) {
        if (!note) continue;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, now);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(note * 1.8, now);
        filter.Q.value = 1.6;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.18);
      }
    }
  }

  private triggerKick(ctx: AudioContext, now: number): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.11);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  private triggerSnare(ctx: AudioContext, now: number): void {
    if (!this.masterGain || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1100, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.1);
  }

  private triggerHat(ctx: AudioContext, now: number, level: number): void {
    if (!this.masterGain || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.045);
  }

  // Tactile Switch-style button click sound
  public playButton(): void {
    if (!this.state.sfxOn) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.055);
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
    osc.frequency.setValueAtTime(620, now);
    gain.gain.setValueAtTime(0.06, now);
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
    this.playToneSequence([523.25, 659.25, 783.99, 1046.5], 0.09, 0.24);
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
      // Speech synthesis optional on headless browsers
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
