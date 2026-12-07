/**
 * 星星森林小樂園 — 雙語語音發音引擎
 * 優先播放預先生成的 Neural 真人感 MP3 語音（台灣親切女聲 zh-TW-HsiaoChenNeural & 美式兒童女聲 en-US-AnaNeural），
 * 並重複使用單一 HTMLAudioElement 以確保 iOS Safari 連續朗讀不被阻擋；
 * 僅於極少數未收錄之動態句子時安全降級至瀏覽器 Web Speech API。
 */

import { AUDIO_MANIFEST } from '../audio/audioManifest';

type Language = 'zh-TW' | 'en-US';

interface SpeechItem {
  text: string;
  lang?: Language;
}

function getSynthesis(): SpeechSynthesis | undefined {
  if (typeof window === 'undefined' || typeof window.SpeechSynthesisUtterance !== 'function') return;
  return window.speechSynthesis;
}

function getAudioBaseUrl(): string {
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  return `${base.endsWith('/') ? base : `${base}/`}assets/audio/`;
}

function lookupAudioUrl(text: string, lang: Language): string | null {
  const key = `${lang}|${text.trim()}`;
  const file = AUDIO_MANIFEST[key];
  if (!file) return null;
  return `${getAudioBaseUrl()}${file}?v=3`;
}

function chooseVoice(voices: SpeechSynthesisVoice[], lang: Language): SpeechSynthesisVoice | undefined {
  const language = lang.toLowerCase();
  const prefix = language.split('-')[0];
  let best: SpeechSynthesisVoice | undefined;
  let bestScore = -1;
  for (const voice of voices) {
    const locale = voice.lang.toLowerCase().replace(/_/g, '-');
    if (locale.split('-')[0] !== prefix && !(lang === 'zh-TW' && locale.startsWith('cmn'))) continue;
    const exact = locale === language || (lang === 'zh-TW' && /^(zh|cmn)(-hant)?-tw$/.test(locale));
    const score = (exact ? 100 : 0)
      + (lang === 'zh-TW' && locale.includes('-hant') ? 24 : 0)
      + (/natural|premium|enhanced|neural|自然/i.test(voice.name) ? 16 : 0)
      + (/female|samantha|zira|jenny|aria|hsiao|yating|meijia|曉|雅婷|美佳|女聲/i.test(voice.name) ? 8 : 0)
      + (voice.localService ? 2 : 0)
      + (voice.default ? 1 : 0);
    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }
  return best;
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
    return typeof window !== 'undefined' && (typeof Audio !== 'undefined' || !!getSynthesis());
  }

  speak(text: string, lang: Language = 'zh-TW', rate = 0.8): Promise<void> {
    return this.speakSequence([{ text, lang }], rate);
  }

  async speakSequence(items: SpeechItem[], rate = 0.8): Promise<void> {
    this.stop();
    const generation = this.generation;
    if (typeof window === 'undefined') return;

    let cachedVoices: SpeechSynthesisVoice[] | null = null;

    for (const { text, lang = 'zh-TW' } of items) {
      if (generation !== this.generation) return;
      const cleaned = text.trim();
      if (!cleaned) continue;

      // 優先播放預先生成的 Neural 真人感 MP3 語音檔
      const audioUrl = lookupAudioUrl(cleaned, lang);
      if (audioUrl) {
        const played = await this.playAudioFile(audioUrl, rate, generation);
        if (played) continue;
        if (generation !== this.generation) return;
      }

      // 降級方案：若無對應預錄語音檔，才使用瀏覽器內建語音合成
      const synthesis = getSynthesis();
      if (!synthesis) continue;
      try {
        if (cachedVoices === null) {
          cachedVoices = synthesis.getVoices();
          if (!cachedVoices.length) {
            cachedVoices = await this.waitForVoices(synthesis);
          }
        }
        if (generation !== this.generation) return;
        await this.playFallbackTts(synthesis, cleaned, lang, rate, chooseVoice(cachedVoices, lang));
      } catch {
        // 語音服務無法使用時，不中斷學習流程。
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
    try {
      getSynthesis()?.cancel();
    } catch {
      // 部分瀏覽器可能停用語音服務。
    }
  }

  /** 播放單一 MP3 語音檔，成功播完回傳 true，載入/播放失敗回傳 false 以觸發降級 */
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

  private waitForVoices(synthesis: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
    return new Promise((resolve) => {
      const finish = () => {
        window.clearTimeout(timer);
        synthesis.removeEventListener('voiceschanged', onVoicesChanged);
        this.finishPending = undefined;
        try {
          resolve(synthesis.getVoices());
        } catch {
          resolve([]);
        }
      };
      const onVoicesChanged = () => {
        try {
          if (synthesis.getVoices().length) finish();
        } catch {
          finish();
        }
      };
      const timer = window.setTimeout(finish, 350);
      this.finishPending = finish;
      synthesis.addEventListener('voiceschanged', onVoicesChanged);
      onVoicesChanged();
    });
  }

  private playFallbackTts(
    synthesis: SpeechSynthesis,
    text: string,
    lang: Language,
    rate: number,
    voice?: SpeechSynthesisVoice,
  ): Promise<void> {
    return new Promise((resolve) => {
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = Number.isFinite(rate) ? Math.max(0.1, Math.min(10, rate)) : 0.8;
      if (voice) utterance.voice = voice;

      const finish = () => {
        window.clearTimeout(timer);
        utterance.onend = null;
        utterance.onerror = null;
        this.finishPending = undefined;
        resolve();
      };
      const timeout = () => {
        try {
          synthesis.cancel();
        } catch {
          // 忽略取消例外
        } finally {
          finish();
        }
      };
      const timer = window.setTimeout(timeout, Math.max(8000, 2000 + (text.length * 350) / utterance.rate));
      this.finishPending = finish;
      utterance.onend = finish;
      utterance.onerror = finish;
      try {
        synthesis.speak(utterance);
      } catch {
        finish();
      }
    });
  }
}

export const speechEngine = new SpeechEngine();
