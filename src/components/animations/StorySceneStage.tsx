/**
 * 星星森林小樂園 — 繪本互動動畫舞台（由 Antigravity 負責美術設計與動畫）
 * 結合原創水彩繪本插畫與多層動態 SVG 景觀，支援點擊彩蛋觸發彈跳、星星愛心粒子與音效
 */

import React, { useState } from 'react';
import type { StoryHotspot, StoryPage } from '../../types/game';
import { getExampleImageUrl } from '../../data/exampleImages';
import { soundEngine } from '../../audio/soundEngine';

interface StorySceneStageProps {
  page: StoryPage;
  accentColor: string;
  onHotspotTap: (hotspot: StoryHotspot) => void;
}

const SCENE_BG: Record<StoryPage['sceneId'], string> = {
  'sunny-park': 'from-[#CBEFFF] via-[#E9FAFF] to-[#D8F5C4]',
  'picnic-cup': 'from-[#FFF3D6] via-[#FFF9EC] to-[#FFE1C6]',
  'icecream-magic': 'from-[#FFE0F0] via-[#FFF5FA] to-[#E6E0FF]',
  'b-hug-ending': 'from-[#FFE5B4] via-[#FFF4DB] to-[#FFD6E7]',
};

/** 依彩蛋類型回傳對應的水彩繪本圖片 URL */
function resolveVisualImage(visualKey: StoryHotspot['visualKey']): string | null {
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  const norm = base.endsWith('/') ? base : `${base}/`;
  switch (visualKey) {
    case 'dad':
      return getExampleImageUrl('爸爸');
    case 'cup':
      return getExampleImageUrl('杯子');
    case 'icecream':
      return getExampleImageUrl('冰淇淋');
    case 'butterfly':
      return getExampleImageUrl('蝴蝶');
    case 'sun':
      return getExampleImageUrl('太陽');
    case 'bear':
      return `${norm}assets/images/mascot-bear.jpg`;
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

  return (
    <div
      key={page.pageNumber}
      className={`animate-page-turn relative aspect-[16/10] w-full overflow-hidden rounded-[2rem] border-4 border-white bg-gradient-to-b shadow-lg sm:aspect-[16/9] ${SCENE_BG[page.sceneId]}`}
    >
      {/* 遠景柔和水彩森林底紋 */}
      <img
        src={`${norm}assets/images/forest-bg.jpg`}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-multiply"
      />

      {/* 場景專屬動態裝飾層 */}
      {page.sceneId === 'sunny-park' && (
        <>
          <div className="animate-float-cloud pointer-events-none absolute left-[8%] top-[10%] text-4xl opacity-80 sm:text-5xl">☁️</div>
          <div className="animate-float-cloud pointer-events-none absolute right-[12%] top-[14%] text-3xl opacity-75 sm:text-4xl" style={{ animationDelay: '-5s' }}>☁️</div>
          <svg viewBox="0 0 400 100" className="pointer-events-none absolute bottom-0 left-0 w-full" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,55 Q100,15 200,48 T400,40 L400,100 L0,100 Z" fill="#A8E6A3" opacity="0.85" />
            <path d="M0,72 Q130,40 260,72 T400,62 L400,100 L0,100 Z" fill="#8CD986" opacity="0.9" />
          </svg>
        </>
      )}

      {page.sceneId === 'picnic-cup' && (
        <>
          {/* 可愛粉紅格紋野餐墊 */}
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
          <div className="animate-twinkle pointer-events-none absolute left-[12%] top-[14%] text-2xl sm:text-3xl">✨</div>
          <div className="animate-twinkle pointer-events-none absolute right-[14%] top-[18%] text-2xl sm:text-3xl" style={{ animationDelay: '0.7s' }}>🫧</div>
        </>
      )}

      {page.sceneId === 'icecream-magic' && (
        <>
          <div className="animate-twinkle pointer-events-none absolute left-[10%] top-[12%] text-3xl">⭐</div>
          <div className="animate-twinkle pointer-events-none absolute right-[12%] top-[12%] text-3xl" style={{ animationDelay: '0.5s' }}>💖</div>
          <div className="animate-float-slow pointer-events-none absolute left-[18%] bottom-[12%] text-2xl opacity-80">🍓</div>
          <div className="animate-float-slow pointer-events-none absolute right-[18%] bottom-[12%] text-2xl opacity-80" style={{ animationDelay: '1s' }}>🌈</div>
        </>
      )}

      {page.sceneId === 'b-hug-ending' && (
        <>
          {/* 柔和彩虹弧線 */}
          <svg viewBox="0 0 400 180" className="pointer-events-none absolute inset-x-0 top-0 w-full opacity-55" aria-hidden="true">
            <path d="M30,170 A170,150 0 0,1 370,170" fill="none" stroke="#FF9EB5" strokeWidth="14" strokeLinecap="round" />
            <path d="M46,170 A154,136 0 0,1 354,170" fill="none" stroke="#FFD166" strokeWidth="14" strokeLinecap="round" />
            <path d="M62,170 A138,122 0 0,1 338,170" fill="none" stroke="#8CE99A" strokeWidth="14" strokeLinecap="round" />
            <path d="M78,170 A122,108 0 0,1 322,170" fill="none" stroke="#8ECAE6" strokeWidth="14" strokeLinecap="round" />
          </svg>
          <div className="animate-twinkle pointer-events-none absolute left-[12%] top-[18%] text-3xl">🌟</div>
          <div className="animate-twinkle pointer-events-none absolute right-[12%] top-[18%] text-3xl" style={{ animationDelay: '0.6s' }}>💛</div>
        </>
      )}

      {/* 可點擊互動彩蛋角色層 */}
      {page.hotspots.map((spot, idx) => {
        const imgUrl = resolveVisualImage(spot.visualKey);
        const isActive = activeId === spot.id;
        const isMagicB = spot.visualKey === 'bopomofo-b';

        return (
          <button
            key={spot.id}
            type="button"
            onClick={() => handleTap(spot)}
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
            aria-label={`${spot.label}，點我互動`}
            className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
          >
            {/* 溫柔脈動提示光圈，引導 3-5 歲小手點擊 */}
            <span
              className="pointer-events-none absolute -inset-2 rounded-full border-3 border-white/80 opacity-60 transition-transform group-hover:scale-110"
              style={{
                backgroundColor: `${accentColor}22`,
                animation: 'floatSlow 2.8s ease-in-out infinite',
                animationDelay: `${idx * 0.45}s`,
              }}
            />

            {/* 主體視覺：魔法「ㄅ」圖騰 或 水彩繪本角色圓卡 */}
            {isMagicB ? (
              <div
                key={isActive ? `b-${tapCount}` : 'b-idle'}
                className={`relative flex h-20 w-20 items-center justify-center rounded-full border-4 border-white text-5xl font-black text-white shadow-xl transition-transform active:scale-90 sm:h-28 sm:w-28 sm:text-6xl ${
                  isActive ? 'animate-mascot-bounce' : 'animate-float-slow'
                }`}
                style={{
                  background: `radial-gradient(circle at 30% 25%, #FFD6E5, ${accentColor})`,
                }}
              >
                ㄅ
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
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-white text-4xl shadow-lg">
                ✨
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
                {['✨', '💛', '⭐'].map((sym, pIdx) => (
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
                    {sym}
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
