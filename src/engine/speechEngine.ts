/**
 * 星星森林小樂園 — 雙語語音發音引擎
 * 全面採用預先生成的 Neural 真人感 MP3 語音（台灣親切女聲 zh-TW-HsiaoChenNeural & 美式兒童女聲 en-US-AnaNeural），
 * 已完全停用瀏覽器／Google 系統內建機械語音，確保跨裝置 100% 一致溫柔音色；
 * 重複使用單一 HTMLAudioElement 以確保 iOS Safari 連續朗讀流暢不中斷。
 */

import { AUDIO_MANIFEST } from '../audio/audioManifest';

type Language = 'zh-TW' | 'en-US';

interface SpeechItem {
  text: string;
  lang?: Language;
}

function getAudioBaseUrl(): string {
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  return `${base.endsWith('/') ? base : `${base}/`}assets/audio/`;
}

function lookupAudioUrl(text: string, lang: Language): string | null {
  const key = `${lang}|${text.trim()}`;
  const file = AUDIO_MANIFEST[key];
  if (!file) return null;
  return `${getAudioBaseUrl()}${file}?v=10`;
}

class SpeechEngine {
  private generation = 0;
  private finishPending?: () => void;
  /** 共用單一 Audio 實例，確保 iOS Safari 在使用者點擊後能流暢連續播放多句語音 */
  private sharedAudio: HTMLAudioElement | null = null;

  private getAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.sharedAudio) {
      this.sharedAudio = new Audio();
      this.sharedAudio.preload = 'auto';
    }
    return this.sharedAudio;
  }

  isSupported(): boolean {
    return typeof window !== 'undefined' && typeof Audio !== 'undefined';
  }

  speak(text: string, lang: Language = 'zh-TW', rate = 0.8): Promise<void> {
    return this.speakSequence([{ text, lang }], rate);
  }

  async speakSequence(items: SpeechItem[], rate = 0.8): Promise<void> {
    this.stop();
    const generation = this.generation;
    if (typeof window === 'undefined') return;

    for (const { text, lang = 'zh-TW' } of items) {
      if (generation !== this.generation) return;
      const cleaned = text.trim();
      if (!cleaned) continue;

      const audioUrl = lookupAudioUrl(cleaned, lang);
      if (audioUrl) {
        await this.playAudioFile(audioUrl, rate, generation);
      }
    }
  }

  stop(): void {
    this.generation++;
    this.finishPending?.();
    this.finishPending = undefined;
    if (this.sharedAudio) {
      try {
        this.sharedAudio.pause();
        this.sharedAudio.currentTime = 0;
        this.sharedAudio.onended = null;
        this.sharedAudio.onerror = null;
      } catch {
        // 忽略停止音訊時的瀏覽器狀態錯誤。
      }
    }
  }

  private playAudioFile(url: string, rate: number, generation: number): Promise<boolean> {
    const audio = this.getAudioElement();
    if (!audio) return Promise.resolve(false);

    return new Promise((resolve) => {
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        audio.onended = null;
        audio.onerror = null;
        if (this.finishPending === cancelHandler) {
          this.finishPending = undefined;
        }
        resolve(ok);
      };

      const cancelHandler = () => {
        try {
          audio.pause();
        } catch {
          // 忽略暫停例外
        }
        done(true);
      };

      // 預錄語音本身已調校為溫柔慢速，故以 0.8 對應 1.0x 原速
      const safeRate = Number.isFinite(rate) ? rate : 0.8;
      const playbackRate = Math.max(0.75, Math.min(1.25, safeRate / 0.8));

      const timer = window.setTimeout(() => done(true), 15000);
      this.finishPending = cancelHandler;

      audio.onended = () => done(true);
      audio.onerror = () => done(false);

      try {
        audio.pause();
        audio.src = url;
        audio.playbackRate = playbackRate;
        audio.currentTime = 0;
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise.catch(() => {
            if (generation === this.generation) done(false);
            else done(true);
          });
        }
      } catch {
        done(false);
      }
    });
  }
}

export const speechEngine = new SpeechEngine();
