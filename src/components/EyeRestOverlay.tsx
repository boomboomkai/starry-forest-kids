/**
 * 星星森林小樂園 — 護眼溫柔休息提醒彈窗
 * 當達到家長設定的遊玩時間（15 / 20 / 30 分鐘）時，由小熊波波提醒小朋友喝口水、看看遠方。
 */

import React, { useEffect } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { MascotCompanion } from './animations/MascotCompanion';
import { UiIcon } from './UiIcon';

interface EyeRestOverlayProps {
  visible: boolean;
  minutes: number;
  speechRate: number;
  onContinue: () => void;
}

export const EYE_REST_SPEECH = '眼睛累累了，我們先去喝口水、看看遠方休息一下吧！';

export const EyeRestOverlay: React.FC<EyeRestOverlayProps> = ({
  visible,
  minutes,
  speechRate,
  onContinue,
}) => {
  useEffect(() => {
    if (!visible) return;
    soundEngine.playMagicChime();
    speechEngine.speak(EYE_REST_SPEECH, 'zh-TW', speechRate);
  }, [visible, speechRate]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101530]/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="護眼休息提醒"
    >
      <div className="storybook-card animate-pop-in flex w-full max-w-md flex-col items-center gap-4 rounded-[2.25rem] p-6 text-center sm:p-8">
        <div className="flex items-center gap-2 rounded-full bg-[#E8F5E9] px-4 py-1 text-sm font-black text-[#2E7D32]">
          <UiIcon name="moon" className="h-5 w-5" />
          已經玩了 {minutes} 分鐘囉
        </div>

        <MascotCompanion
          character="bear"
          mood="happy"
          size="lg"
          message={EYE_REST_SPEECH}
          onTap={() => speechEngine.speak(EYE_REST_SPEECH, 'zh-TW', speechRate)}
        />

        <p className="text-base font-bold text-[#8A6A4F]">
          閉上眼睛數到十，或看看窗外的樹葉和雲朵，讓小眼睛亮晶晶！
        </p>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onContinue();
          }}
          className="btn-candy mt-1 flex min-h-14 w-full items-center justify-center gap-2 rounded-full border-4 border-white bg-gradient-to-r from-[#6BCB77] to-[#4CAF50] px-6 text-lg font-black text-white"
        >
          <UiIcon name="eyes" className="h-6 w-6" />
          休息好了，繼續探險！
        </button>
      </div>
    </div>
  );
};

export default EyeRestOverlay;
