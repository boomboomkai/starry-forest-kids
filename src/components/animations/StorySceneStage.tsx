/**
 * 星星森林小樂園 — 繪本互動動畫舞台（由 Antigravity 負責美術設計與動畫）
 * 支援 8 種童話繪本動態場景 + 自動對應全站 117 張水彩繪本角色插畫 + 發光魔法符號，
 * 點擊彩蛋觸發彈跳、對話泡泡、星星愛心粒子與魔法風鈴音。
 */

import { UiIcon, EMOJI_TO_UI_ICON } from '../UiIcon';
import React, { useState } from 'react';
import type { StoryHotspot, StoryPage, StorySceneId } from '../../types/game';
import { getExampleImageUrl } from '../../data/exampleImages';
import { soundEngine } from '../../audio/soundEngine';

interface StorySceneStageProps {
  page: StoryPage;
  accentColor: string;
  onHotspotTap: (hotspot: StoryHotspot) => void;
}

const BURST_ICONS = ['sparkle', 'heart', 'star'] as const;

const SCENE_BG: Record<StorySceneId, string> = {
  'sunny-park': 'from-[#CBEFFF] via-[#E9FAFF] to-[#D8F5C4]',
  'picnic-cup': 'from-[#FFF3D6] via-[#FFF9EC] to-[#FFE1C6]',
  'icecream-magic': 'from-[#FFE0F0] via-[#FFF5FA] to-[#E6E0FF]',
  'b-hug-ending': 'from-[#FFE5B4] via-[#FFF4DB] to-[#FFD6E7]',
  'starry-night': 'from-[#2D3561] via-[#4C5B9E] to-[#8C7AA9]',
  'ocean-breeze': 'from-[#B8E8FF] via-[#DFF6FF] to-[#9BE3E8]',
  'rainbow-garden': 'from-[#FFF0F6] via-[#FFFCE6] to-[#DCFCE7]',
  'train-meadow': 'from-[#D8F3FF] via-[#FFF9E6] to-[#C8F0B4]',
};

/** 依彩蛋設定解析對應的水彩繪本圖片 URL */
function resolveVisualImage(spot: StoryHotspot): string | null {
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  const norm = base.endsWith('/') ? base : `${base}/`;
  switch (spot.visualKey) {
    case 'dad':
      return getExampleImageUrl('爸爸', '👨');
    case 'cup':
      return getExampleImageUrl('杯子', '🥤');
    case 'icecream':
      return getExampleImageUrl('冰淇淋', '🍦');
    case 'butterfly':
      return getExampleImageUrl('蝴蝶', '🦋');
    case 'sun':
      return getExampleImageUrl('太陽', '☀️');
    case 'bear':
      return `${norm}assets/images/mascot-bear.jpg`;
    case 'owl':
      return `${norm}assets/images/mascot-owl.jpg`;
    case 'word-art':
      return getExampleImageUrl(spot.visualWord, spot.visualEmoji);
    default:
      return null;
  }
}

export const StorySceneStage: React.FC<StorySceneStageProps> = ({
  page,
  accentColor,
  onHotspotTap,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [tapCount, setTapCount] = useState(0);
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  const norm = base.endsWith('/') ? base : `${base}/`;

  const handleTap = (spot: StoryHotspot) => {
    soundEngine.playMagicChime();
    setActiveId(spot.id);
    setTapCount((c) => c + 1);
    onHotspotTap(spot);
  };

  const isNight = page.sceneId === 'starry-night';

  return (
    <div
      key={page.pageNumber}
      className={`animate-page-turn story-stage-frame relative overflow-hidden rounded-[1.75rem] border-4 border-white bg-gradient-to-b shadow-lg sm:rounded-[2rem] ${SCENE_BG[page.sceneId]}`}
    >
      {/* 遠景柔和水彩森林底紋 */}
      <img
        src={`${norm}assets/images/forest-bg.jpg`}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
          isNight ? 'opacity-20 mix-blend-soft-light' : 'opacity-35 mix-blend-multiply'
        }`}
      />

      {/* 8 種場景專屬動態裝飾層 */}
      {page.sceneId === 'sunny-park' && (
        <>
          <div className="animate-float-cloud pointer-events-none absolute left-[8%] top-[10%] text-4xl opacity-80 sm:text-5xl"><UiIcon name="cloud" className="size-9 sm:size-12" /></div>
          <div className="animate-float-cloud pointer-events-none absolute right-[12%] top-[14%] text-3xl opacity-75 sm:text-4xl" style={{ animationDelay: '-5s' }}><UiIcon name="cloud" className="size-8 sm:size-9" /></div>
          <svg viewBox="0 0 400 100" className="pointer-events-none absolute bottom-0 left-0 w-full" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,55 Q100,15 200,48 T400,40 L400,100 L0,100 Z" fill="#A8E6A3" opacity="0.85" />
            <path d="M0,72 Q130,40 260,72 T400,62 L400,100 L0,100 Z" fill="#8CD986" opacity="0.9" />
          </svg>
        </>
      )}

      {page.sceneId === 'picnic-cup' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[6%] bottom-[-8%] h-[42%] rounded-t-[3rem] border-4 border-white/80 opacity-90 shadow-inner"
            style={{
              backgroundColor: '#FFE5EC',
              backgroundImage:
                'linear-gradient(90deg, rgba(255,158,187,0.35) 50%, transparent 50%), linear-gradient(rgba(255,158,187,0.35) 50%, transparent 50%)',
              backgroundSize: '28px 28px',
            }}
          />
          <div className="animate-twinkle pointer-events-none absolute left-[12%] top-[14%] text-2xl sm:text-3xl"><UiIcon name="sparkle" className="size-6 sm:size-8" /></div>
          <div className="animate-twinkle pointer-events-none absolute right-[14%] top-[18%] text-2xl sm:text-3xl" style={{ animationDelay: '0.7s' }}><UiIcon name="bubble" className="size-6 sm:size-8" /></div>
        </>
      )}

      {page.sceneId === 'icecream-magic' && (
        <>
          <div className="animate-twinkle pointer-events-none absolute left-[10%] top-[12%] text-3xl"><UiIcon name="star" className="size-8" /></div>
          <div className="animate-twinkle pointer-events-none absolute right-[12%] top-[12%] text-3xl" style={{ animationDelay: '0.5s' }}><UiIcon name="heart" className="size-8" /></div>
          <div className="animate-float-slow pointer-events-none absolute left-[18%] bottom-[12%] text-2xl opacity-80"><UiIcon name="sparkle" className="size-6" /></div>
          <div className="animate-float-slow pointer-events-none absolute right-[18%] bottom-[12%] text-2xl opacity-80" style={{ animationDelay: '1s' }}><UiIcon name="rainbow" className="size-6" /></div>
        </>
      )}

      {page.sceneId === 'b-hug-ending' && (
        <>
          <svg viewBox="0 0 400 180" className="pointer-events-none absolute inset-x-0 top-0 w-full opacity-55" aria-hidden="true">
            <path d="M30,170 A170,150 0 0,1 370,170" fill="none" stroke="#FF9EB5" strokeWidth="14" strokeLinecap="round" />
            <path d="M46,170 A154,136 0 0,1 354,170" fill="none" stroke="#FFD166" strokeWidth="14" strokeLinecap="round" />
            <path d="M62,170 A138,122 0 0,1 338,170" fill="none" stroke="#8CE99A" strokeWidth="14" strokeLinecap="round" />
            <path d="M78,170 A122,108 0 0,1 322,170" fill="none" stroke="#8ECAE6" strokeWidth="14" strokeLinecap="round" />
          </svg>
          <div className="animate-twinkle pointer-events-none absolute left-[12%] top-[18%] text-3xl"><UiIcon name="star" className="size-8" /></div>
          <div className="animate-twinkle pointer-events-none absolute right-[12%] top-[18%] text-3xl" style={{ animationDelay: '0.6s' }}><UiIcon name="heart" className="size-8" /></div>
        </>
      )}

      {page.sceneId === 'starry-night' && (
        <>
          <div className="animate-twinkle pointer-events-none absolute left-[12%] top-[12%] text-3xl"><UiIcon name="star" className="size-8" /></div>
          <div className="animate-twinkle pointer-events-none absolute left-[35%] top-[8%] text-xl" style={{ animationDelay: '0.4s' }}><UiIcon name="sparkle" className="size-5" /></div>
          <div className="animate-twinkle pointer-events-none absolute right-[14%] top-[10%] text-4xl" style={{ animationDelay: '0.8s' }}><UiIcon name="moon" className="size-9" /></div>
          <div className="animate-twinkle pointer-events-none absolute right-[30%] top-[20%] text-2xl" style={{ animationDelay: '1.2s' }}><UiIcon name="star" className="size-6" /></div>
          <svg viewBox="0 0 400 90" className="pointer-events-none absolute bottom-0 left-0 w-full" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,55 Q120,20 240,55 T400,45 L400,90 L0,90 Z" fill="#3B4275" opacity="0.8" />
          </svg>
        </>
      )}

      {page.sceneId === 'ocean-breeze' && (
        <>
          <div className="animate-float-cloud pointer-events-none absolute left-[10%] top-[10%] text-4xl opacity-80"><UiIcon name="cloud" className="size-9" /></div>
          <div className="animate-twinkle pointer-events-none absolute right-[14%] top-[14%] text-3xl"><UiIcon name="bubble" className="size-8" /></div>
          <svg viewBox="0 0 400 100" className="pointer-events-none absolute bottom-0 left-0 w-full" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,52 Q50,34 100,52 T200,52 T300,52 T400,52 L400,100 L0,100 Z" fill="#72D6F5" opacity="0.7" />
            <path d="M0,70 Q50,54 100,70 T200,70 T300,70 T400,70 L400,100 L0,100 Z" fill="#4FC3F7" opacity="0.75" />
          </svg>
        </>
      )}

      {page.sceneId === 'rainbow-garden' && (
        <>
          <div className="animate-float-slow pointer-events-none absolute left-[10%] bottom-[12%] text-3xl"><UiIcon name="blossom" className="size-8" /></div>
          <div className="animate-float-slow pointer-events-none absolute right-[10%] bottom-[14%] text-3xl" style={{ animationDelay: '0.8s' }}><UiIcon name="daisy" className="size-8" /></div>
          <div className="animate-twinkle pointer-events-none absolute left-[20%] top-[12%] text-2xl"><UiIcon name="sparkle" className="size-6" /></div>
          <div className="animate-twinkle pointer-events-none absolute right-[20%] top-[12%] text-2xl" style={{ animationDelay: '0.6s' }}><UiIcon name="sparkle" className="size-6" /></div>
          <svg viewBox="0 0 400 85" className="pointer-events-none absolute bottom-0 left-0 w-full" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,45 Q130,18 260,48 T400,38 L400,85 L0,85 Z" fill="#B7F0B1" opacity="0.85" />
          </svg>
        </>
      )}

      {page.sceneId === 'train-meadow' && (
        <>
          <div className="animate-float-cloud pointer-events-none absolute left-[10%] top-[8%] text-4xl opacity-80"><UiIcon name="cloud" className="size-9" /></div>
          <div className="animate-twinkle pointer-events-none absolute right-[15%] top-[12%] text-3xl"><UiIcon name="sun" className="size-8" /></div>
          <svg viewBox="0 0 400 95" className="pointer-events-none absolute bottom-0 left-0 w-full" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,45 Q140,20 260,50 T400,42 L400,95 L0,95 Z" fill="#A5E89B" opacity="0.88" />
            <line x1="0" y1="78" x2="400" y2="78" stroke="#A67C52" strokeWidth="4" strokeDasharray="14 8" opacity="0.6" />
          </svg>
        </>
      )}

      {/* 可點擊互動彩蛋角色層 */}
      {page.hotspots.map((spot, idx) => {
        const imgUrl = resolveVisualImage(spot);
        const isActive = activeId === spot.id;
        const isMagicSymbol = spot.visualKey === 'bopomofo-b' || spot.visualKey === 'symbol-magic';
        const badgeText = spot.symbolBadge ?? (spot.visualKey === 'bopomofo-b' ? 'ㄅ' : '');

        return (
          <button
            key={spot.id}
            type="button"
            onClick={() => handleTap(spot)}
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
            aria-label={`${spot.label}，點我互動`}
            className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
          >
            {/* 溫柔脈動提示光圈 */}
            <span
              className="pointer-events-none absolute -inset-2 rounded-full border-3 border-white/80 opacity-60 transition-transform group-hover:scale-110"
              style={{
                backgroundColor: `${accentColor}28`,
                animation: 'floatSlow 2.8s ease-in-out infinite',
                animationDelay: `${idx * 0.45}s`,
              }}
            />

            {/* 主體視覺：發光魔法符號、原創水彩插畫圓卡 或 備用圖示 */}
            {isMagicSymbol ? (
              <div
                key={isActive ? `sym-${tapCount}` : 'sym-idle'}
                className={`relative flex h-20 w-20 items-center justify-center rounded-full border-4 border-white text-4xl font-black text-white shadow-xl transition-transform active:scale-90 sm:h-28 sm:w-28 sm:text-6xl ${
                  isActive ? 'animate-mascot-bounce' : 'animate-float-slow'
                }`}
                style={{
                  background: `radial-gradient(circle at 30% 25%, #FFFFFF55, ${accentColor})`,
                }}
              >
                {badgeText}
              </div>
            ) : imgUrl ? (
              <div
                key={isActive ? `img-${tapCount}` : 'img-idle'}
                className={`relative h-20 w-20 overflow-hidden rounded-full border-4 border-white bg-[#FFF9EC] shadow-xl transition-transform active:scale-90 sm:h-28 sm:w-28 ${
                  isActive ? 'animate-mascot-bounce' : 'animate-float-slow'
                }`}
                style={{ animationDelay: `${idx * 0.35}s` }}
              >
                <img src={imgUrl} alt={spot.label} className="h-full w-full object-cover" />
              </div>
            ) : (
              <div
                key={isActive ? `em-${tapCount}` : 'em-idle'}
                className={`relative flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-[#FFF9EC] text-4xl shadow-lg sm:h-28 sm:w-28 sm:text-5xl ${
                  isActive ? 'animate-mascot-bounce' : 'animate-float-slow'
                }`}
              >
                <UiIcon name={EMOJI_TO_UI_ICON[spot.visualEmoji ?? ''] ?? 'sparkle'} className="size-9 sm:size-12" />
              </div>
            )}

            {/* 點擊後冒出的可愛標籤泡泡與飄散星星 */}
            {isActive && (
              <>
                <span
                  key={`lbl-${tapCount}`}
                  className="animate-pop-in pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#FFD166] bg-white px-3 py-0.5 text-xs font-black text-[#5D4037] shadow sm:text-sm"
                >
                  {spot.label}
                </span>
                {BURST_ICONS.map((icon, pIdx) => (
                  <span
                    key={`p-${tapCount}-${pIdx}`}
                    className="animate-float-burst pointer-events-none absolute left-1/2 top-1/2 text-lg sm:text-2xl"
                    style={
                      {
                        '--tx': `${(pIdx - 1) * 32}px`,
                        '--ty': `${-42 - pIdx * 8}px`,
                      } as React.CSSProperties
                    }
                  >
                    <UiIcon name={icon} className="size-5 sm:size-6" />
                  </span>
                ))}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
};
