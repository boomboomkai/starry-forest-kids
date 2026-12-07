/**
 * 背景漂浮繪本場景裝飾（雲朵、星星、柔和光點）
 * 由 Antigravity 負責製作
 */

import { UiIcon } from '../UiIcon';
import React from 'react';

interface FloatingSceneryProps {
  variant?: 'home' | 'bopomofo' | 'alphabet' | 'numbers';
}

const THEME_GRADIENTS = {
  home: 'from-[#FFF9EC] via-[#E8F7FF] to-[#FFF2D8]',
  bopomofo: 'from-[#FFF0F5] via-[#FFF8EA] to-[#FFE7D4]',
  alphabet: 'from-[#E9F8FF] via-[#F2FFF8] to-[#E6F2FF]',
  numbers: 'from-[#FFFCE6] via-[#F3FFE8] to-[#FFEFC7]',
};

export const FloatingScenery: React.FC<FloatingSceneryProps> = ({ variant = 'home' }) => {
  return (
    <div
      className={`pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-b ${THEME_GRADIENTS[variant]}`}
      aria-hidden="true"
    >
      {/* 主頁柔和水彩森林底圖 */}
      {variant === 'home' && (
        <img
          src={`${import.meta.env.BASE_URL}assets/images/forest-bg.jpg`}
          alt=""
          className="h-full w-full object-cover opacity-35 mix-blend-multiply"
        />
      )}

      {/* 漂浮雲朵 */}
      <div className="animate-float-cloud absolute left-[6%] top-[8%] text-6xl opacity-65"><UiIcon name="cloud" className="size-15" /></div>
      <div
        className="animate-float-cloud absolute right-[10%] top-[14%] text-5xl opacity-55"
        style={{ animationDelay: '-6s', animationDuration: '22s' }}
      >
        <UiIcon name="cloud" className="size-12" />
      </div>

      {/* 閃爍星星 */}
      <div className="animate-twinkle absolute left-[14%] top-[22%] text-3xl"><UiIcon name="sparkle" className="size-8" /></div>
      <div
        className="animate-twinkle absolute right-[18%] top-[10%] text-2xl"
        style={{ animationDelay: '0.8s' }}
      >
        <UiIcon name="star" className="size-6" />
      </div>
      <div
        className="animate-twinkle absolute left-[82%] top-[32%] text-3xl"
        style={{ animationDelay: '1.4s' }}
      >
        <UiIcon name="star" className="size-8" />
      </div>
      <div
        className="animate-twinkle absolute left-[8%] bottom-[16%] text-2xl"
        style={{ animationDelay: '0.5s' }}
      >
        <UiIcon name="daisy" className="size-6" />
      </div>
      <div
        className="animate-twinkle absolute right-[9%] bottom-[14%] text-3xl"
        style={{ animationDelay: '1.1s' }}
      >
        <UiIcon name="clover" className="size-8" />
      </div>
    </div>
  );
};
