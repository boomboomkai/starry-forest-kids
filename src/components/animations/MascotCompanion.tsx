/**
 * 可愛動物學習夥伴動畫元件（小熊波波 / 貓頭鷹老師）
 * 會依據互動狀態做出呼吸、歡呼跳躍、搖擺鼓勵與對話氣泡動畫
 * 由 Antigravity 負責製作
 */

import { UiIcon } from '../UiIcon';
import React from 'react';
import { soundEngine } from '../../audio/soundEngine';

export type MascotMood = 'idle' | 'happy' | 'encourage' | 'writing';

interface MascotCompanionProps {
  character?: 'bear' | 'owl';
  mood?: MascotMood;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  onTap?: () => void;
}

const SIZE_MAP = {
  sm: 'w-16 h-16',
  md: 'w-24 h-24',
  lg: 'w-32 h-32',
};

export const MascotCompanion: React.FC<MascotCompanionProps> = ({
  character = 'bear',
  mood = 'idle',
  message,
  size = 'md',
  onTap,
}) => {
  const imgSrc =
    character === 'bear'
      ? `${import.meta.env.BASE_URL}assets/images/mascot-bear.jpg`
      : `${import.meta.env.BASE_URL}assets/images/mascot-owl.jpg`;

  const name = character === 'bear' ? '小熊波波' : '貓頭鷹老師';

  const moodAnim =
    mood === 'happy'
      ? 'animate-mascot-bounce'
      : mood === 'encourage'
        ? 'animate-mascot-wiggle'
        : 'animate-float-slow';

  const handleClick = () => {
    soundEngine.playPop();
    onTap?.();
  };

  return (
    <div className="flex max-w-full items-center gap-2.5 sm:gap-3">
      <button
        type="button"
        onClick={handleClick}
        className={`relative shrink-0 rounded-full border-4 border-white bg-[#FFF9EC] shadow-lg transition-transform hover:scale-105 active:scale-95 ${SIZE_MAP[size]} ${moodAnim}`}
        aria-label={name}
      >
        <img
          src={imgSrc}
          alt={name}
          className="h-full w-full rounded-full object-cover"
        />
        {mood === 'happy' && (
          <span className="animate-twinkle absolute -right-2 -top-2 text-2xl"><UiIcon name="star" className="size-6" /></span>
        )}
        {mood === 'writing' && (
          <span className="animate-bounce absolute -right-2 -bottom-1 text-xl"><UiIcon name="pencil" className="size-5" /></span>
        )}
      </button>

      {message && (
        <div className="animate-pop-in relative min-w-0 max-w-xs flex-1 rounded-3xl border-3 border-[#FFD88A] bg-white/95 px-3.5 py-2 text-sm font-bold leading-snug text-[#4A3728] shadow-md sm:px-4 sm:py-2.5 sm:text-lg">
          <span className="block text-xs font-semibold text-[#E68A2E]">{name}說：</span>
          <span className="break-words">{message}</span>
        </div>
      )}
    </div>
  );
};
