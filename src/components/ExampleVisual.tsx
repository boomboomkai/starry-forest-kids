/**
 * 繪本水彩插畫顯示元件（支援以詞彙 word 或 Emoji 雙重查表）
 * 優先顯示原創水彩繪本風插畫，若該項目尚未生成插畫或載入失敗則自動平滑降級為 Emoji
 */

import React, { useState } from 'react';
import { getExampleImageUrl } from '../data/exampleImages';
import { EMOJI_TO_UI_ICON, getUiIconUrl } from './UiIcon';

interface ExampleVisualProps {
  word?: string;
  emoji: string;
  alt?: string;
  sizeClass?: string;
  emojiClass?: string;
  shape?: 'rounded' | 'circle';
  animKey?: string | number;
  animatePop?: boolean;
  silhouette?: boolean;
  className?: string;
}

export const ExampleVisual: React.FC<ExampleVisualProps> = ({
  word,
  emoji,
  alt,
  sizeClass = 'h-20 w-20 sm:h-24 sm:w-24',
  emojiClass = 'text-6xl',
  shape = 'rounded',
  animKey,
  animatePop = false,
  silhouette = false,
  className = '',
}) => {
  const uiIconName = EMOJI_TO_UI_ICON[emoji];
  const url = getExampleImageUrl(word, emoji) ?? (uiIconName ? getUiIconUrl(uiIconName) : null);
  const isUiPng = !getExampleImageUrl(word, emoji) && Boolean(uiIconName);
  const [failed, setFailed] = useState(false);

  if (url && !failed) {
    const radius = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';
    return (
      <div
        key={animKey}
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden border-3 border-white bg-[#FFF9EC] shadow-sm ${radius} ${sizeClass} ${
          animatePop ? 'animate-pop-in' : ''
        } ${className}`}
      >
        <img
          src={url}
          alt={alt ?? word ?? emoji}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={`h-full w-full ${isUiPng ? 'object-contain p-1' : 'object-cover'} ${silhouette ? 'opacity-20 brightness-0' : ''}`}
        />
      </div>
    );
  }

  return (
    <span
      key={animKey}
      className={`inline-flex items-center justify-center leading-none ${emojiClass} ${
        animatePop ? 'animate-pop-in' : ''
      } ${silhouette ? 'opacity-20 brightness-0' : ''} ${className}`}
    >
      {emoji}
    </span>
  );
};
