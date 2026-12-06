type Language = 'zh-TW' | 'en-US';

interface SpeechItem {
  text: string;
  lang?: Language;
}

function getSynthesis(): SpeechSynthesis | undefined {
  if (typeof window === 'undefined' || typeof window.SpeechSynthesisUtterance !== 'function') return;
  return window.speechSynthesis;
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
    // 語音介面沒有性別欄位，依常見女聲名稱與音質標示加權。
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

  isSupported(): boolean {
    return !!getSynthesis();
  }

  speak(text: string, lang: Language = 'zh-TW', rate = 0.8): Promise<void> {
    return this.speakSequence([{ text, lang }], rate);
  }

  async speakSequence(items: SpeechItem[], rate = 0.8): Promise<void> {
    this.stop();
    const generation = this.generation;
    const synthesis = getSynthesis();
    if (!synthesis) return;

    try {
      let voices = synthesis.getVoices();
      if (!voices.length && items.some(({ text }) => text.trim())) {
        voices = await this.waitForVoices(synthesis);
      }
      for (const { text, lang = 'zh-TW' } of items) {
        if (generation !== this.generation) return;
        if (!text.trim()) continue;
        await this.play(synthesis, text, lang, rate, chooseVoice(voices, lang));
      }
    } catch {
      // 語音服務無法使用時，讓學習活動繼續。
    }
  }

  stop(): void {
    this.generation++;
    this.finishPending?.();
    try {
      getSynthesis()?.cancel();
    } catch {
      // 部分瀏覽器可能停用語音服務。
    }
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

  private play(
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
      // 部分語音服務中斷時沒有回報結束事件。
      const timeout = () => {
        try {
          synthesis.cancel();
        } catch {
          // 語音服務停止失敗時仍結束等待。
        } finally {
          finish();
        }
      };
      const timer = window.setTimeout(timeout, Math.max(8000, 2000 + text.length * 350 / utterance.rate));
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
