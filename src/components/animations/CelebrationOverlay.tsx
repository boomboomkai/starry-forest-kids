/**
 * 過關歡呼彩帶煙火動畫覆蓋層
 * 由 Antigravity 負責製作
 */

import { ArrowRight } from 'lucide-react';
import { getExampleImageUrl } from '../../data/exampleImages';
import { UiIcon, EMOJI_TO_UI_ICON } from '../UiIcon';
import React, { useEffect, useMemo } from 'react';
import { soundEngine } from '../../audio/soundEngine';

interface CelebrationOverlayProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
  starsEarned?: number;
  stickerUnlocked?: { emoji: string; name: string } | null;
  onReplay?: () => void;
  onNext?: () => void;
  onClose?: () => void;
  /** 自訂「再玩一次」按鈕文字（選填） */
  replayLabel?: string;
  /** 自訂「下一個」按鈕文字（選填） */
  nextLabel?: string;
}

const CONFETTI_COLORS = ['#FF7BA9', '#FFD166', '#6BCB77', '#4D96FF', '#B388FF', '#FF9F45'];
const CONFETTI_SHAPES = ['star', '●', '▲', 'heart', 'sparkle'] as const;
const ACTION_SYMBOLS = new RegExp(
  '(' + [...Object.keys(EMOJI_TO_UI_ICON), '➡️', '➡'].sort((a, b) => b.length - a.length).join('|') + ')',
  'u',
);

function renderActionLabel(label: string) {
  return label.split(ACTION_SYMBOLS).map((part, index) => {
    const icon = EMOJI_TO_UI_ICON[part];
    if (icon) return <UiIcon key={index} name={icon} className="size-[1em]" />;
    if (part === '➡️' || part === '➡') {
      return <ArrowRight key={index} aria-hidden="true" className="inline-block size-[1em] align-middle" />;
    }
    return part;
  });
}

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  visible,
  title = '太棒了！你做到了！',
  subtitle = '小熊波波給你大大的拍拍手！',
  starsEarned = 3,
  stickerUnlocked = null,
  onReplay,
  onNext,
  onClose,
  replayLabel = '🔄 再玩一次',
  nextLabel = '下一個 ➡️',
}) => {
  useEffect(() => {
    if (visible) {
      soundEngine.playSuccessFanfare();
      if (stickerUnlocked) {
        setTimeout(() => soundEngine.playStickerUnlock(), 450);
      }
    }
  }, [visible, stickerUnlocked]);

  const pieces = useMemo(
    () =>
      Array.from({ length: 34 }, (_, idx) => ({
        id: idx,
        left: `${(idx * 29) % 100}%`,
        color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
        shape: CONFETTI_SHAPES[idx % CONFETTI_SHAPES.length],
        delay: `${(idx % 10) * 0.14}s`,
        duration: `${2.2 + (idx % 5) * 0.45}s`,
        size: `${18 + (idx % 4) * 7}px`,
      })),
    []
  );

  if (!visible) return null;

  const stickerIcon = stickerUnlocked && EMOJI_TO_UI_ICON[stickerUnlocked.emoji];
  const mascot = stickerUnlocked?.emoji === '🐻' ? 'bear' : stickerUnlocked?.emoji === '🦉' ? 'owl' : null;
  const stickerImage = stickerUnlocked && (mascot
    ? `${import.meta.env.BASE_URL}assets/images/mascot-${mascot}.jpg`
    : getExampleImageUrl(stickerUnlocked.name, stickerUnlocked.emoji));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1F18]/45 p-4 backdrop-blur-xs">
      {/* 飄落彩帶 */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {pieces.map((p) => (
          <span
            key={p.id}
            style={{
              left: p.left,
              color: p.color,
              fontSize: p.size,
              animation: `confettiFall ${p.duration} linear ${p.delay} infinite`,
            }}
            className="absolute -top-8 font-bold"
          >
            {p.shape === '●' || p.shape === '▲' ? p.shape : <UiIcon name={p.shape} className="size-[1em]" />}
          </span>
        ))}
      </div>

      {/* 歡呼卡片 */}
      <div className="animate-pop-in storybook-card relative w-full max-w-md rounded-[2.25rem] p-7 text-center">
        <div className="mx-auto mb-3 h-28 w-28 overflow-hidden rounded-full border-4 border-[#FFD166] bg-[#FFF9EC] shadow-lg animate-mascot-bounce">
          <img
            src={`${import.meta.env.BASE_URL}assets/images/mascot-bear.jpg`}
            alt="小熊波波歡呼"
            className="h-full w-full object-cover"
          />
        </div>

        <h2 className="text-3xl font-black text-[#FF6B6B]">{title}</h2>
        <p className="mt-1 text-lg font-bold text-[#6E5644]">{subtitle}</p>

        {/* 閃亮星星 */}
        <div className="my-4 flex items-center justify-center gap-3">
          {Array.from({ length: starsEarned }).map((_, i) => (
            <span
              key={i}
              className="animate-twinkle text-5xl drop-shadow"
              style={{ animationDelay: `${i * 0.2}s` }}
            >
              <UiIcon name="star" className="size-12" />
            </span>
          ))}
        </div>

        {/* 解鎖新貼紙提示 */}
        {stickerUnlocked && (
          <div className="mb-5 rounded-2xl border-2 border-[#FFD166] bg-[#FFF8DC] px-4 py-3">
            <div className="text-sm font-bold text-[#C97A00]"><UiIcon name="party" className="size-[1em]" /> 獲得新貼紙！</div>
            <div className="mt-1 flex items-center justify-center gap-2 text-2xl font-black text-[#4A3728]">
              {stickerIcon || !stickerImage ? (
                <UiIcon name={stickerIcon || 'star'} className="size-9" />
              ) : (
                <img src={stickerImage} alt="" className="size-9 rounded-full object-cover" />
              )}
              <span>{stickerUnlocked.name}</span>
            </div>
          </div>
        )}

        {/* 大按鈕 */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {onReplay && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onReplay();
              }}
              className="btn-candy shrink-0 whitespace-nowrap rounded-full bg-[#FFE082] px-6 py-3 text-lg font-black text-[#5D4037]"
            >
              {renderActionLabel(replayLabel)}
            </button>
          )}
          {onNext && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onNext();
              }}
              className="btn-candy shrink-0 whitespace-nowrap rounded-full bg-[#6BCB77] px-7 py-3 text-lg font-black text-white"
            >
              {renderActionLabel(nextLabel)}
            </button>
          )}
          {!onNext && onClose && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="btn-candy rounded-full bg-[#4D96FF] px-8 py-3 text-lg font-black text-white"
            >
              太開心了！
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
