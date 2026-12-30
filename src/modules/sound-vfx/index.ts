import { getAssetUrl } from '@data/assets/assetManifest';

export const SOUND_VFX_MODULE_ID = 'sound-vfx' as const;

const MUTE_KEY = 'gbe_sound_muted_v1';
const BGM_KEY = 'gbe_bgm_enabled_v1';

export type BgmTrack = 'lobby' | 'battle' | 'demon' | 'island' | 'shop' | 'raid';

interface SynthStep {
  melody?: number;
  bass?: number;
  chord?: number[];
  kick?: boolean;
  hihat?: boolean;
}

/**
 * 多軌和聲奇幻 RPG 配樂編曲（當 Lyria MP3 尚未放進 public/assets/audio/ 時自動播放）：
 * - lobby：溫暖奇幻豎琴＋長笛五聲音階＋輕柔大三和弦
 * - battle：熱血 RPG 勇者進行曲＋低音貝斯＋輕鼓點節奏
 * - demon：深沉魔界管風琴和弦＋緊湊心跳底鼓＋懸疑半音旋律
 */
const POLYPHONIC_TRACKS: Record<BgmTrack, { tempoMs: number; melodyWave: OscillatorType; steps: SynthStep[] }> = {
  lobby: {
    tempoMs: 360,
    melodyWave: 'triangle',
    steps: [
      { melody: 523.25, bass: 130.81, chord: [261.63, 329.63, 392.0] },
      { melody: 659.25 },
      { melody: 783.99, hihat: true },
      { melody: 659.25 },
      { melody: 587.33, bass: 146.83, chord: [293.66, 349.23, 440.0] },
      { melody: 659.25 },
      { melody: 523.25, hihat: true },
      { melody: 440.0 },
      { melody: 392.0, bass: 196.0, chord: [196.0, 246.94, 293.66] },
      { melody: 440.0 },
      { melody: 523.25, hihat: true },
      { melody: 587.33 },
      { melody: 659.25, bass: 130.81, chord: [261.63, 329.63, 392.0] },
      { melody: 587.33 },
      { melody: 523.25, hihat: true },
      {},
    ],
  },
  battle: {
    tempoMs: 220,
    melodyWave: 'triangle',
    steps: [
      { melody: 440.0, bass: 110.0, chord: [220.0, 261.63, 329.63], kick: true },
      { hihat: true },
      { melody: 523.25, bass: 110.0 },
      { melody: 587.33, hihat: true },
      { melody: 659.25, bass: 146.83, chord: [293.66, 349.23, 440.0], kick: true },
      { melody: 587.33, hihat: true },
      { melody: 523.25, bass: 146.83 },
      { melody: 493.88, hihat: true },
      { melody: 440.0, bass: 130.81, chord: [261.63, 329.63, 392.0], kick: true },
      { melody: 523.25, hihat: true },
      { melody: 659.25, bass: 130.81 },
      { melody: 783.99, hihat: true },
      { melody: 659.25, bass: 164.81, chord: [164.81, 246.94, 329.63], kick: true },
      { melody: 587.33, hihat: true },
      { melody: 523.25, bass: 164.81 },
      { hihat: true },
    ],
  },
  demon: {
    tempoMs: 210,
    melodyWave: 'sawtooth',
    steps: [
      { melody: 220.0, bass: 82.41, chord: [164.81, 196.0, 246.94], kick: true },
      { hihat: true },
      { melody: 261.63, bass: 82.41, kick: true },
      { melody: 246.94, hihat: true },
      { melody: 329.63, bass: 98.0, chord: [196.0, 233.08, 293.66], kick: true },
      { melody: 311.13, hihat: true },
      { melody: 293.66, bass: 98.0 },
      { melody: 246.94, hihat: true },
      { melody: 220.0, bass: 73.42, chord: [146.83, 174.61, 220.0], kick: true },
      { melody: 261.63, hihat: true },
      { melody: 329.63, bass: 73.42, kick: true },
      { melody: 349.23, hihat: true },
      { melody: 329.63, bass: 82.41, chord: [164.81, 207.65, 246.94], kick: true },
      { melody: 293.66, hihat: true },
      { melody: 246.94, bass: 82.41 },
      { melody: 207.65, hihat: true },
    ],
  },
  island: {
    tempoMs: 400,
    melodyWave: 'triangle',
    steps: [
      { melody: 523.25, bass: 130.81, chord: [261.63, 329.63, 392.0] },
      { melody: 587.33 },
      { melody: 659.25 },
      { melody: 523.25 },
      { melody: 440.0, bass: 174.61, chord: [174.61, 220.0, 261.63] },
      { melody: 523.25 },
      { melody: 587.33 },
      { melody: 392.0 },
    ],
  },
  shop: {
    tempoMs: 280,
    melodyWave: 'triangle',
    steps: [
      { melody: 659.25, bass: 130.81, chord: [261.63, 329.63, 392.0] },
      { melody: 783.99, hihat: true },
      { melody: 880.0 },
      { melody: 783.99, hihat: true },
      { melody: 659.25, bass: 196.0, chord: [196.0, 246.94, 293.66] },
      { melody: 587.33, hihat: true },
      { melody: 523.25 },
      { hihat: true },
    ],
  },
  raid: {
    tempoMs: 195,
    melodyWave: 'sawtooth',
    steps: [
      { melody: 293.66, bass: 73.42, chord: [146.83, 220.0, 293.66], kick: true },
      { hihat: true },
      { melody: 349.23, bass: 73.42, kick: true },
      { melody: 440.0, hihat: true },
      { melody: 523.25, bass: 87.31, chord: [174.61, 261.63, 349.23], kick: true },
      { melody: 440.0, hihat: true },
      { melody: 392.0, bass: 98.0 },
      { melody: 349.23, hihat: true },
    ],
  },
};

class SoundManager {
  private muted: boolean;
  private bgmEnabled: boolean;
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmTrack: BgmTrack | null = null;
  private bgmStep = 0;
  private activeAudioEl: HTMLAudioElement | null = null;
  private unlockBound = false;

  constructor() {
    this.muted = typeof window !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';
    // 預設開啟背景音樂（僅當使用者手動關閉時才記為 '0'）
    this.bgmEnabled = typeof window !== 'undefined' ? localStorage.getItem(BGM_KEY) !== '0' : true;
    this.bindAutoplayUnlock();
  }

  private bindAutoplayUnlock(): void {
    if (typeof window === 'undefined' || this.unlockBound) return;
    this.unlockBound = true;
    const unlock = () => {
      if (this.muted || !this.bgmEnabled || !this.bgmTrack) return;
      if (this.activeAudioEl && this.activeAudioEl.paused) {
        void this.activeAudioEl.play().catch(() => {});
      } else if (!this.activeAudioEl && this.bgmTimer === null) {
        this.startBgm(this.bgmTrack);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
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
      this.stopBgmPlaybackOnly();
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
      this.stopBgmPlaybackOnly();
    }
    return this.bgmEnabled;
  }

  /**
   * 場景音樂播放：
   * 1. 若 AssetManifest 已登記 Google Lyria MP3（bgm-lobby / bgm-battle / bgm-demon），優先淡入播放真實 MP3。
   * 2. 若尚未生成 MP3，自動無縫使用多軌和聲奇幻 RPG 合成器演奏。
   */
  startBgm(track: BgmTrack): void {
    const isAlreadyPlayingSame =
      this.bgmTrack === track &&
      ((this.activeAudioEl !== null && !this.activeAudioEl.paused) || this.bgmTimer !== null);
    if (isAlreadyPlayingSame) {
      return;
    }
    this.bgmTrack = track;
    this.stopBgmPlaybackOnly();
    if (this.muted || !this.bgmEnabled || typeof window === 'undefined') return;

    const mp3Url = getAssetUrl('audio', `bgm-${track}`);
    if (mp3Url) {
      const audio = new Audio(mp3Url);
      audio.loop = true;
      audio.volume = 0.01;
      this.activeAudioEl = audio;
      void audio
        .play()
        .then(() => {
          // 柔和淡入
          const fade = window.setInterval(() => {
            if (!this.activeAudioEl || this.activeAudioEl !== audio) {
              window.clearInterval(fade);
              return;
            }
            audio.volume = Math.min(0.32, audio.volume + 0.03);
            if (audio.volume >= 0.32) window.clearInterval(fade);
          }, 80);
        })
        .catch(() => {
          // 若因瀏覽器尚未收到使用者互動而被攔截，保留 activeAudioEl 等待首次點擊自動解鎖播放
          audio.volume = 0.32;
        });
      return;
    }

    this.startPolyphonicSynth(track);
  }

  private startPolyphonicSynth(track: BgmTrack): void {
    if (typeof window === 'undefined') return;
    this.bgmStep = 0;
    const config = POLYPHONIC_TRACKS[track];
    const tick = () => {
      if (this.muted || !this.bgmEnabled) {
        this.stopBgmPlaybackOnly();
        return;
      }
      const step = config.steps[this.bgmStep % config.steps.length];
      this.bgmStep += 1;
      const beatSec = config.tempoMs / 1000;

      if (step.chord) {
        for (const f of step.chord) {
          this.playFilteredTone(f, beatSec * 2.6, 'sine', 0, 0.014, 900);
        }
      }
      if (step.bass) {
        this.playFilteredTone(step.bass, beatSec * 1.4, 'triangle', 0, 0.042, 420);
      }
      if (step.melody) {
        this.playFilteredTone(
          step.melody,
          beatSec * 0.92,
          config.melodyWave,
          0,
          track === 'demon' ? 0.026 : 0.036,
          track === 'demon' ? 1200 : 2400,
        );
      }
      if (step.kick) {
        this.playKick();
      }
      if (step.hihat) {
        this.playHihat();
      }
    };
    tick();
    this.bgmTimer = window.setInterval(tick, config.tempoMs);
  }

  stopBgm(): void {
    this.bgmTrack = null;
    this.stopBgmPlaybackOnly();
  }

  private stopBgmPlaybackOnly(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.activeAudioEl) {
      this.activeAudioEl.pause();
      this.activeAudioEl.src = '';
      this.activeAudioEl = null;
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

  private playFilteredTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    startOffset = 0,
    gainValue = 0.1,
    cutoffHz = 2800,
    slideToFreq?: number,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + durationSec);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, now);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(gainValue, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.015);
  }

  private playKick(): void {
    this.playFilteredTone(135, 0.12, 'sine', 0, 0.06, 300, 42);
  }

  private playHihat(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * 0.035);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, ctx.currentTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.018, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.035);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  /** 圓潤木琴點擊音 */
  playClick(): void {
    this.playFilteredTone(660, 0.06, 'sine', 0, 0.065, 2600, 880);
  }

  /** 答對施法＋劍擊和弦 */
  playCorrect(): void {
    this.playFilteredTone(523.25, 0.14, 'triangle', 0, 0.11, 3000);
    this.playFilteredTone(659.25, 0.16, 'triangle', 0.06, 0.12, 3200);
    this.playFilteredTone(783.99, 0.22, 'sine', 0.12, 0.1, 3600);
    this.playFilteredTone(1046.5, 0.22, 'sine', 0.15, 0.06, 4000);
  }

  /** 3 連擊星光必殺暴擊音 */
  playCrit(): void {
    this.playKick();
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      this.playFilteredTone(f, 0.22, idx % 2 === 0 ? 'triangle' : 'sine', idx * 0.05, 0.1, 4200);
    });
  }

  /** 迷霧反噬低沉衝擊音 */
  playWrong(): void {
    this.playKick();
    this.playFilteredTone(220, 0.18, 'sawtooth', 0, 0.065, 700, 145);
    this.playFilteredTone(165, 0.26, 'triangle', 0.1, 0.075, 600, 110);
  }

  /** 淨化勝利管弦號角 */
  playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playFilteredTone(f, idx === 3 ? 0.5 : 0.16, 'triangle', idx * 0.095, 0.11, 3500);
    });
    // 尾音大三和弦
    [523.25, 659.25, 783.99].forEach((f) => {
      this.playFilteredTone(f, 0.52, 'sine', 0.285, 0.055, 2400);
    });
  }

  /** 情報撤退柔和下行音 */
  playDefeat(): void {
    [392.0, 349.23, 329.63, 261.63].forEach((f, idx) => {
      this.playFilteredTone(f, 0.24, 'triangle', idx * 0.12, 0.08, 1600);
    });
  }

  /** 星光碎片購買清脆雙叮噹 */
  playCoin(): void {
    this.playFilteredTone(987.77, 0.1, 'sine', 0, 0.09, 4500);
    this.playFilteredTone(1318.51, 0.28, 'sine', 0.07, 0.1, 4800);
  }

  /** 裝備鏗鏘穿戴音 */
  playEquip(): void {
    this.playFilteredTone(392.0, 0.09, 'triangle', 0, 0.09, 2600, 587.33);
    this.playFilteredTone(783.99, 0.18, 'sine', 0.07, 0.09, 3400);
  }

  /** 稀有掉寶豎琴星光琶音 */
  playLoot(): void {
    [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0].forEach((f, idx) => {
      this.playFilteredTone(f, 0.24, 'sine', idx * 0.055, 0.085, 5000);
    });
  }

  /** 寵物餵食／升級愉悅彈跳音 */
  playPetHappy(): void {
    this.playFilteredTone(587.33, 0.1, 'sine', 0, 0.09, 3400, 783.99);
    this.playFilteredTone(783.99, 0.12, 'sine', 0.08, 0.095, 3600, 1046.5);
    this.playFilteredTone(1046.5, 0.22, 'triangle', 0.16, 0.09, 3800);
  }

  /** 坐騎召喚疾風升調音 */
  playMountSummon(): void {
    this.playKick();
    this.playFilteredTone(293.66, 0.16, 'triangle', 0, 0.09, 2400, 440);
    this.playFilteredTone(440.0, 0.18, 'triangle', 0.1, 0.1, 3000, 659.25);
    this.playFilteredTone(880.0, 0.28, 'sine', 0.2, 0.095, 4000);
  }
}

export const soundVfx = new SoundManager();
