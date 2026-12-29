export const SOUND_VFX_MODULE_ID = 'sound-vfx' as const;

const MUTE_KEY = 'gbe_sound_muted_v1';
const BGM_KEY = 'gbe_bgm_enabled_v1';

export type BgmTrack = 'lobby' | 'battle' | 'demon';

const BGM_MELODIES: Record<BgmTrack, { tempoMs: number; wave: OscillatorType; notes: number[] }> = {
  // 溫暖輕快的五聲音階冒險島旋律
  lobby: {
    tempoMs: 420,
    wave: 'triangle',
    notes: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 0, 440, 523.25, 587.33, 659.25, 587.33, 523.25, 392, 0],
  },
  // 明快有節奏的 RPG 回合戰鬥旋律
  battle: {
    tempoMs: 260,
    wave: 'square',
    notes: [440, 440, 523.25, 587.33, 659.25, 587.33, 523.25, 493.88, 440, 523.25, 659.25, 783.99, 659.25, 523.25, 587.33, 0],
  },
  // 緊張神秘的魔界終極副本旋律
  demon: {
    tempoMs: 240,
    wave: 'sawtooth',
    notes: [220, 261.63, 246.94, 220, 329.63, 311.13, 293.66, 246.94, 220, 261.63, 329.63, 311.13, 293.66, 261.63, 246.94, 196],
  },
};

class SoundManager {
  private muted: boolean;
  private bgmEnabled: boolean;
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmTrack: BgmTrack | null = null;
  private bgmStep = 0;

  constructor() {
    this.muted = typeof window !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';
    // 預設關閉 BGM（避免教室突發聲音），學生可一鍵開啟
    this.bgmEnabled = typeof window !== 'undefined' && localStorage.getItem(BGM_KEY) === '1';
  }

  isMuted(): boolean {
    return this.muted;
  }

  isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (typeof window !== 'undefined') {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    }
    if (this.muted) {
      this.stopBgmTimerOnly();
    } else if (this.bgmEnabled && this.bgmTrack) {
      this.startBgm(this.bgmTrack);
    }
    return this.muted;
  }

  toggleBgm(preferredTrack: BgmTrack = 'lobby'): boolean {
    this.bgmEnabled = !this.bgmEnabled;
    if (typeof window !== 'undefined') {
      localStorage.setItem(BGM_KEY, this.bgmEnabled ? '1' : '0');
    }
    if (this.bgmEnabled && !this.muted) {
      this.startBgm(this.bgmTrack ?? preferredTrack);
    } else {
      this.stopBgmTimerOnly();
    }
    return this.bgmEnabled;
  }

  startBgm(track: BgmTrack): void {
    this.bgmTrack = track;
    if (this.muted || !this.bgmEnabled || typeof window === 'undefined') {
      this.stopBgmTimerOnly();
      return;
    }
    this.stopBgmTimerOnly();
    this.bgmStep = 0;
    const config = BGM_MELODIES[track];
    const tick = () => {
      if (this.muted || !this.bgmEnabled) {
        this.stopBgmTimerOnly();
        return;
      }
      const freq = config.notes[this.bgmStep % config.notes.length];
      this.bgmStep += 1;
      if (freq > 0) {
        this.playTone(freq, (config.tempoMs / 1000) * 0.75, config.wave, 0, 0.028);
      }
    };
    tick();
    this.bgmTimer = window.setInterval(tick, config.tempoMs);
  }

  stopBgm(): void {
    this.bgmTrack = null;
    this.stopBgmTimerOnly();
  }

  private stopBgmTimerOnly(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    startOffset = 0,
    gainValue = 0.11,
    slideToFreq?: number,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + durationSec);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainValue, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }

  /** 圓潤按鈕點擊音 */
  playClick(): void {
    this.playTone(620, 0.055, 'sine', 0, 0.07, 760);
  }

  /** 答對攻擊音效 */
  playCorrect(): void {
    this.playTone(523.25, 0.11, 'triangle', 0, 0.12);
    this.playTone(659.25, 0.15, 'triangle', 0.07, 0.13);
    this.playTone(783.99, 0.18, 'sine', 0.13, 0.09);
  }

  /** 連擊暴擊音效 */
  playCrit(): void {
    this.playTone(523.25, 0.09, 'square', 0, 0.08);
    this.playTone(659.25, 0.09, 'square', 0.06, 0.08);
    this.playTone(783.99, 0.12, 'square', 0.12, 0.09);
    this.playTone(1046.5, 0.24, 'triangle', 0.18, 0.13);
    this.playTone(1318.5, 0.22, 'sine', 0.22, 0.08);
  }

  /** 答錯反擊音效 */
  playWrong(): void {
    this.playTone(240, 0.16, 'sawtooth', 0, 0.08, 175);
    this.playTone(180, 0.24, 'sawtooth', 0.11, 0.08, 130);
  }

  /** 戰鬥勝利號角 */
  playVictory(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone(f, idx === 3 ? 0.36 : 0.15, 'triangle', idx * 0.095, 0.12);
    });
    this.playTone(523.25, 0.34, 'sine', 0.285, 0.07);
    this.playTone(783.99, 0.34, 'sine', 0.285, 0.07);
  }

  /** 戰鬥失敗撤退音 */
  playDefeat(): void {
    [392, 349.23, 311.13, 261.63].forEach((f, idx) => {
      this.playTone(f, 0.2, 'triangle', idx * 0.13, 0.09);
    });
  }

  /** 金幣購買叮噹音 */
  playCoin(): void {
    this.playTone(987.77, 0.09, 'sine', 0, 0.1);
    this.playTone(1318.51, 0.22, 'sine', 0.075, 0.11);
  }

  /** 裝備穿戴音 */
  playEquip(): void {
    this.playTone(392, 0.08, 'triangle', 0, 0.1, 587.33);
    this.playTone(783.99, 0.14, 'triangle', 0.07, 0.1);
  }

  /** 稀有掉寶星光琶音 */
  playLoot(): void {
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, idx) => {
      this.playTone(f, 0.18, 'sine', idx * 0.065, 0.1);
    });
  }

  /** 寵物餵食／開心升級音 */
  playPetHappy(): void {
    this.playTone(587.33, 0.09, 'sine', 0, 0.1, 783.99);
    this.playTone(783.99, 0.11, 'sine', 0.08, 0.1, 1046.5);
    this.playTone(1046.5, 0.18, 'triangle', 0.16, 0.1);
  }

  /** 坐騎召喚疾風升調音 */
  playMountSummon(): void {
    this.playTone(293.66, 0.14, 'triangle', 0, 0.1, 440);
    this.playTone(440, 0.16, 'triangle', 0.1, 0.11, 659.25);
    this.playTone(880, 0.24, 'sine', 0.2, 0.11);
  }
}

export const soundVfx = new SoundManager();
