/**
 * 星星森林小樂園 — Web Audio API 幼兒音樂盒背景音樂與互動音效引擎
 * 由 Antigravity 負責製作：完全無外部音檔依賴、零延遲、專為 3-5 歲耳膜調校柔和音色
 */

import type { IslandId, SoundEngineAPI } from '../types/game';

type BgmTheme = 'home' | 'story' | IslandId;

interface MelodyNote {
  freq: number;
  beats: number;
  bassFreq?: number;
}

// 音高對照表（Hz）
const N = {
  REST: 0,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, C6: 1046.5,
};

// 四大主題輕快溫柔童謠循環旋律
const THEMES: Record<BgmTheme, { tempo: number; notes: MelodyNote[] }> = {
  home: {
    tempo: 112,
    notes: [
      { freq: N.C5, beats: 1, bassFreq: N.C3 },
      { freq: N.E5, beats: 1 },
      { freq: N.G5, beats: 1, bassFreq: N.G3 },
      { freq: N.E5, beats: 1 },
      { freq: N.A5, beats: 1, bassFreq: N.F3 },
      { freq: N.G5, beats: 1 },
      { freq: N.E5, beats: 2, bassFreq: N.C3 },
      { freq: N.D5, beats: 1, bassFreq: N.G3 },
      { freq: N.F5, beats: 1 },
      { freq: N.E5, beats: 1, bassFreq: N.C3 },
      { freq: N.D5, beats: 1 },
      { freq: N.C5, beats: 2, bassFreq: N.C3 },
      { freq: N.REST, beats: 2 },
    ],
  },
  bopomofo: {
    tempo: 118,
    notes: [
      { freq: N.F4, beats: 1, bassFreq: N.F3 },
      { freq: N.G4, beats: 1 },
      { freq: N.A4, beats: 1, bassFreq: N.C3 },
      { freq: N.C5, beats: 1 },
      { freq: N.D5, beats: 1, bassFreq: N.D3 },
      { freq: N.C5, beats: 1 },
      { freq: N.A4, beats: 2, bassFreq: N.F3 },
      { freq: N.G4, beats: 1, bassFreq: N.C3 },
      { freq: N.A4, beats: 1 },
      { freq: N.C5, beats: 1, bassFreq: N.G3 },
      { freq: N.G4, beats: 1 },
      { freq: N.F4, beats: 2, bassFreq: N.F3 },
      { freq: N.REST, beats: 2 },
    ],
  },
  alphabet: {
    tempo: 122,
    notes: [
      { freq: N.G4, beats: 1, bassFreq: N.G3 },
      { freq: N.G4, beats: 1 },
      { freq: N.D5, beats: 1, bassFreq: N.D3 },
      { freq: N.D5, beats: 1 },
      { freq: N.E5, beats: 1, bassFreq: N.C3 },
      { freq: N.E5, beats: 1 },
      { freq: N.D5, beats: 2, bassFreq: N.G3 },
      { freq: N.C5, beats: 1, bassFreq: N.C3 },
      { freq: N.C5, beats: 1 },
      { freq: N.B4, beats: 1, bassFreq: N.G3 },
      { freq: N.B4, beats: 1 },
      { freq: N.A4, beats: 1, bassFreq: N.D3 },
      { freq: N.A4, beats: 1 },
      { freq: N.G4, beats: 2, bassFreq: N.G3 },
    ],
  },
  numbers: {
    tempo: 124,
    notes: [
      { freq: N.C5, beats: 0.75, bassFreq: N.C3 },
      { freq: N.D5, beats: 0.75 },
      { freq: N.E5, beats: 1, bassFreq: N.E3 },
      { freq: N.C5, beats: 1 },
      { freq: N.E5, beats: 0.75, bassFreq: N.F3 },
      { freq: N.F5, beats: 0.75 },
      { freq: N.G5, beats: 1.5, bassFreq: N.G3 },
      { freq: N.G5, beats: 0.5 },
      { freq: N.A5, beats: 0.5, bassFreq: N.F3 },
      { freq: N.G5, beats: 0.5 },
      { freq: N.F5, beats: 0.5 },
      { freq: N.E5, beats: 1, bassFreq: N.C3 },
      { freq: N.C5, beats: 1 },
      { freq: N.D5, beats: 1, bassFreq: N.G3 },
      { freq: N.C5, beats: 2, bassFreq: N.C3 },
    ],
  },
  // 繪本故事專屬：慢板溫暖搖籃音樂盒旋律（3/4 拍圓舞曲感，不搶旁白人聲）
  story: {
    tempo: 88,
    notes: [
      { freq: N.E5, beats: 1.5, bassFreq: N.C3 },
      { freq: N.G5, beats: 0.5 },
      { freq: N.C5, beats: 1 },
      { freq: N.D5, beats: 1.5, bassFreq: N.G3 },
      { freq: N.F5, beats: 0.5 },
      { freq: N.B4, beats: 1 },
      { freq: N.C5, beats: 1.5, bassFreq: N.A3 },
      { freq: N.E5, beats: 0.5 },
      { freq: N.A4, beats: 1 },
      { freq: N.G4, beats: 2, bassFreq: N.F3 },
      { freq: N.REST, beats: 1 },
      { freq: N.F4, beats: 1, bassFreq: N.F3 },
      { freq: N.A4, beats: 1 },
      { freq: N.C5, beats: 1 },
      { freq: N.E5, beats: 1.5, bassFreq: N.C3 },
      { freq: N.D5, beats: 0.5 },
      { freq: N.C5, beats: 1 },
      { freq: N.D5, beats: 2, bassFreq: N.G3 },
      { freq: N.C5, beats: 2, bassFreq: N.C3 },
      { freq: N.REST, beats: 2 },
    ],
  },
};

class SoundEngine implements SoundEngineAPI {
  private ctx: AudioContext | null = null;
  private bgmEnabled = true;
  private sfxEnabled = true;
  private bgmVolume = 0.22;
  private sfxVolume = 0.6;
  private currentTheme: BgmTheme | null = null;
  private bgmTimer: number | null = null;
  private noteIndex = 0;
  private lastSparkleTime = 0;

  public init(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private ensureContext(): AudioContext | null {
    this.init();
    return this.ctx;
  }

  /** 播放柔和木琴／音樂盒單音 */
  private playTone(
    freq: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'sine',
    delay = 0,
    slideToFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || freq <= 0) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), now + duration);
    }

    // 柔和低通濾波，避免刺耳高頻
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, volume), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  public playClick(): void {
    if (!this.sfxEnabled) return;
    this.playTone(N.G5, 0.09, this.sfxVolume * 0.35, 'triangle', 0, N.C6);
  }

  public playPop(): void {
    if (!this.sfxEnabled) return;
    this.playTone(360, 0.12, this.sfxVolume * 0.45, 'sine', 0, 880);
    this.playTone(720, 0.07, this.sfxVolume * 0.2, 'triangle', 0.04, 1100);
  }

  /** 繪本翻頁紙張輕柔沙沙聲 + 溫柔木琴尾音 */
  public playPageTurn(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (ctx) {
      const length = Math.floor(ctx.sampleRate * 0.18);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const env = Math.sin((i / length) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.22;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, ctx.currentTime);
      filter.Q.setValueAtTime(1.2, ctx.currentTime);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(this.sfxVolume * 0.35, ctx.currentTime);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    }
    this.playTone(N.E5, 0.14, this.sfxVolume * 0.2, 'sine', 0.05, N.G5);
  }

  /** 繪本彩蛋互動魔法風鈴音 */
  public playMagicChime(): void {
    if (!this.sfxEnabled) return;
    [N.E5, N.G5, N.B4 * 2, N.C6].forEach((f, idx) => {
      this.playTone(f, 0.26, this.sfxVolume * 0.28, 'sine', idx * 0.055);
    });
  }

  public playStrokeStep(stepIndex: number): void {
    if (!this.sfxEnabled) return;
    const scale = [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6];
    const freq = scale[stepIndex % scale.length];
    this.playTone(freq, 0.16, this.sfxVolume * 0.32, 'sine');
  }

  public playStrokeComplete(): void {
    if (!this.sfxEnabled) return;
    this.playTone(N.E5, 0.16, this.sfxVolume * 0.4, 'triangle', 0);
    this.playTone(N.G5, 0.24, this.sfxVolume * 0.45, 'sine', 0.09);
  }

  public playSuccessFanfare(): void {
    if (!this.sfxEnabled) return;
    const chord = [N.C5, N.E5, N.G5, N.C6];
    chord.forEach((f, idx) => {
      this.playTone(f, 0.32, this.sfxVolume * 0.42, 'triangle', idx * 0.09);
      this.playTone(f * 0.5, 0.35, this.sfxVolume * 0.18, 'sine', idx * 0.09);
    });
  }

  public playGentleOops(): void {
    if (!this.sfxEnabled) return;
    // 非常溫柔的下降波浪音，不具懲罰感
    this.playTone(330, 0.18, this.sfxVolume * 0.3, 'sine', 0, 260);
    this.playTone(260, 0.2, this.sfxVolume * 0.25, 'sine', 0.12, 220);
  }

  public playStarCollect(): void {
    if (!this.sfxEnabled) return;
    [N.G5, N.A5, N.C6].forEach((f, i) => {
      this.playTone(f, 0.18, this.sfxVolume * 0.35, 'sine', i * 0.06);
    });
  }

  public playStickerUnlock(): void {
    if (!this.sfxEnabled) return;
    const harp = [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6];
    harp.forEach((f, i) => {
      this.playTone(f, 0.3, this.sfxVolume * 0.36, 'triangle', i * 0.065);
    });
  }

  public playBrushSparkle(): void {
    if (!this.sfxEnabled) return;
    const now = performance.now();
    if (now - this.lastSparkleTime < 140) return;
    this.lastSparkleTime = now;
    const sparkleNotes = [N.C5, N.E5, N.G5, N.A5, N.C6];
    const freq = sparkleNotes[Math.floor(Math.random() * sparkleNotes.length)];
    this.playTone(freq, 0.1, this.sfxVolume * 0.14, 'sine');
  }

  public startBgm(theme: BgmTheme): void {
    if (this.currentTheme === theme && this.bgmTimer !== null) return;
    this.currentTheme = theme;
    this.noteIndex = 0;
    this.clearBgmTimer();
    if (!this.bgmEnabled) return;
    this.scheduleNextNote();
  }

  private scheduleNextNote(): void {
    if (!this.bgmEnabled || !this.currentTheme) return;
    const themeData = THEMES[this.currentTheme];
    const note = themeData.notes[this.noteIndex % themeData.notes.length];
    const beatMs = (60 / themeData.tempo) * 1000;
    const durSec = (note.beats * beatMs) / 1000;

    if (this.ctx && this.ctx.state === 'running') {
      if (note.freq > 0) {
        this.playTone(note.freq, Math.min(durSec * 1.15, 0.9), this.bgmVolume * 0.42, 'sine');
        this.playTone(note.freq * 2, Math.min(durSec * 0.5, 0.35), this.bgmVolume * 0.08, 'triangle');
      }
      if (note.bassFreq && note.bassFreq > 0) {
        this.playTone(note.bassFreq, Math.min(durSec * 1.6, 1.2), this.bgmVolume * 0.25, 'triangle');
      }
    }

    this.noteIndex = (this.noteIndex + 1) % themeData.notes.length;
    this.bgmTimer = window.setTimeout(() => this.scheduleNextNote(), note.beats * beatMs);
  }

  private clearBgmTimer(): void {
    if (this.bgmTimer !== null) {
      window.clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public stopBgm(): void {
    this.clearBgmTimer();
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (!enabled) {
      this.clearBgmTimer();
    } else if (this.currentTheme) {
      this.clearBgmTimer();
      this.scheduleNextNote();
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  public setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
  }
}

export const soundEngine = new SoundEngine();
