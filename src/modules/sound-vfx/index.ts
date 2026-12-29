export const SOUND_VFX_MODULE_ID = 'sound-vfx' as const;

const MUTE_KEY = 'gbe_sound_muted_v1';

class SoundManager {
  private muted: boolean;
  private ctx: AudioContext | null = null;

  constructor() {
    this.muted = typeof window !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (typeof window !== 'undefined') {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    }
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(freq: number, durationSec: number, type: OscillatorType, startOffset = 0, gainValue = 0.12) {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime + startOffset);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + startOffset);
    osc.stop(ctx.currentTime + startOffset + durationSec);
  }

  playCorrect(): void {
    this.playTone(523.25, 0.12, 'triangle', 0);
    this.playTone(659.25, 0.16, 'triangle', 0.08);
  }

  playCrit(): void {
    this.playTone(523.25, 0.1, 'square', 0, 0.09);
    this.playTone(659.25, 0.1, 'square', 0.07, 0.09);
    this.playTone(783.99, 0.14, 'square', 0.14, 0.1);
    this.playTone(1046.5, 0.22, 'triangle', 0.21, 0.12);
  }

  playWrong(): void {
    this.playTone(220, 0.18, 'sawtooth', 0, 0.08);
    this.playTone(185, 0.24, 'sawtooth', 0.12, 0.08);
  }

  playVictory(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone(f, 0.18, 'triangle', idx * 0.1, 0.11);
    });
  }
}

export const soundVfx = new SoundManager();
