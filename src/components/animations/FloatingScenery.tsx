/**
 * 背景漂浮繪本場景裝飾（預設深色夢幻星空＋可切換淺色晴天，搭配玩具積木、小火車、泡泡、雲朵與星星）
 * 由 Antigravity 負責製作
 */

import React from 'react';
import { UiIcon, type UiIconName } from '../UiIcon';

interface FloatingSceneryProps {
  variant?: 'home' | 'bopomofo' | 'alphabet' | 'numbers';
  themeMode?: 'dark' | 'light';
}

const DARK_GRADIENTS = {
  home: 'from-[#141833] via-[#202750] to-[#1A2042]',
  bopomofo: 'from-[#231838] via-[#32214D] to-[#1D1736]',
  alphabet: 'from-[#13203B] via-[#1B3159] to-[#14223D]',
  numbers: 'from-[#13282D] via-[#1D3B40] to-[#142529]',
};

const LIGHT_GRADIENTS = {
  home: 'from-[#FFF9EC] via-[#E8F7FF] to-[#FFF2D8]',
  bopomofo: 'from-[#FFF0F5] via-[#FFF8EA] to-[#FFE7D4]',
  alphabet: 'from-[#E9F8FF] via-[#F2FFF8] to-[#E6F2FF]',
  numbers: 'from-[#FFFCE6] via-[#F3FFE8] to-[#FFEFC7]',
};

/** 飄浮在背景四周的童趣玩具與天空元素（低透明度點綴，不干擾前景閱讀） */
const TOY_FLOATERS: {
  name: UiIconName;
  pos: string;
  size: string;
  anim: string;
  delay: string;
  duration?: string;
  opacityDark: string;
  opacityLight: string;
}[] = [
  { name: 'blocks', pos: 'left-[3%] top-[28%]', size: 'size-10 sm:size-14', anim: 'animate-float-slow', delay: '0s', opacityDark: 'opacity-45', opacityLight: 'opacity-50' },
  { name: 'train', pos: 'right-[3%] bottom-[22%]', size: 'size-12 sm:size-16', anim: 'animate-float-slow', delay: '-1.5s', opacityDark: 'opacity-45', opacityLight: 'opacity-50' },
  { name: 'gamepad', pos: 'left-[5%] bottom-[8%]', size: 'size-10 sm:size-14', anim: 'animate-float-slow', delay: '-2.6s', opacityDark: 'opacity-40', opacityLight: 'opacity-45' },
  { name: 'crayon', pos: 'right-[5%] top-[44%]', size: 'size-9 sm:size-12', anim: 'animate-float-slow', delay: '-0.8s', opacityDark: 'opacity-40', opacityLight: 'opacity-45' },
  { name: 'bubble', pos: 'left-[12%] top-[62%]', size: 'size-10 sm:size-14', anim: 'animate-bubble-float', delay: '-1.2s', opacityDark: 'opacity-45', opacityLight: 'opacity-55' },
  { name: 'rainbow', pos: 'right-[12%] top-[6%]', size: 'size-12 sm:size-16', anim: 'animate-float-slow', delay: '-2.1s', opacityDark: 'opacity-35', opacityLight: 'opacity-50' },
];

export const FloatingScenery: React.FC<FloatingSceneryProps> = ({
  variant = 'home',
  themeMode = 'dark',
}) => {
  const isDark = themeMode === 'dark';
  const gradients = isDark ? DARK_GRADIENTS : LIGHT_GRADIENTS;
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  const norm = base.endsWith('/') ? base : `${base}/`;

  return (
    <div
      className={`pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-b transition-colors duration-500 ${gradients[variant]}`}
      aria-hidden="true"
    >
      {/* 深色星空玩具底圖 / 淺色森林底圖 */}
      <img
        src={`${norm}assets/images/${isDark ? 'forest-bg-dark.jpg' : 'forest-bg.jpg'}`}
        alt=""
        className={`h-full w-full object-cover transition-opacity duration-500 ${
          isDark
            ? variant === 'home'
              ? 'opacity-55 mix-blend-screen'
              : 'opacity-35 mix-blend-screen'
            : variant === 'home'
              ? 'opacity-35 mix-blend-multiply'
              : 'opacity-20 mix-blend-multiply'
        }`}
      />

      {/* 深色模式下柔和星塵光暈 */}
      {isDark && (
        <>
          <div className="absolute -left-20 top-12 h-72 w-72 rounded-full bg-[#6C7CFF]/15 blur-3xl" />
          <div className="absolute -right-24 bottom-16 h-80 w-80 rounded-full bg-[#FF8EC4]/12 blur-3xl" />
        </>
      )}

      {/* 漂浮雲朵與月亮／太陽 */}
      <div
        className={`animate-float-cloud absolute left-[6%] top-[7%] ${isDark ? 'opacity-35' : 'opacity-65'}`}
      >
        <UiIcon name="cloud" className="size-12 sm:size-16" />
      </div>
      <div
        className={`animate-float-cloud absolute right-[10%] top-[16%] ${isDark ? 'opacity-30' : 'opacity-55'}`}
        style={{ animationDelay: '-6s', animationDuration: '22s' }}
      >
        <UiIcon name="cloud" className="size-10 sm:size-14" />
      </div>
      <div
        className={`animate-float-slow absolute right-[4%] top-[8%] ${isDark ? 'opacity-80' : 'opacity-70'}`}
      >
        <UiIcon name={isDark ? 'moon' : 'sun'} className="size-11 sm:size-16" />
      </div>

      {/* 童趣玩具漂浮裝飾（積木、小火車、手把、蠟筆、泡泡、彩虹） */}
      {TOY_FLOATERS.map((toy) => (
        <div
          key={toy.name}
          className={`${toy.anim} absolute ${toy.pos} ${isDark ? toy.opacityDark : toy.opacityLight}`}
          style={{ animationDelay: toy.delay, animationDuration: toy.duration }}
        >
          <UiIcon name={toy.name} className={toy.size} />
        </div>
      ))}

      {/* 閃爍星星與小花 */}
      <div className="animate-twinkle absolute left-[16%] top-[20%]">
        <UiIcon name="sparkle" className="size-6 sm:size-8" />
      </div>
      <div
        className="animate-twinkle absolute right-[20%] top-[11%]"
        style={{ animationDelay: '0.8s' }}
      >
        <UiIcon name="star" className="size-5 sm:size-7" />
      </div>
      <div
        className="animate-twinkle absolute left-[82%] top-[33%]"
        style={{ animationDelay: '1.4s' }}
      >
        <UiIcon name="star" className="size-6 sm:size-8" />
      </div>
      <div
        className="animate-twinkle absolute left-[10%] bottom-[22%]"
        style={{ animationDelay: '0.5s' }}
      >
        <UiIcon name={isDark ? 'sparkle' : 'daisy'} className="size-5 sm:size-7" />
      </div>
      <div
        className="animate-twinkle absolute right-[10%] bottom-[10%]"
        style={{ animationDelay: '1.1s' }}
      >
        <UiIcon name={isDark ? 'star' : 'clover'} className="size-6 sm:size-8" />
      </div>
    </div>
  );
};
