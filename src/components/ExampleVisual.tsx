/**
 * 生活詞彙繪本插畫顯示元件
 * 優先顯示原創水彩繪本風插畫，若該詞彙尚未生成插畫或載入失敗則自動平滑降級為 Emoji
 */

import React, { useState } from 'react';
import { getExampleImageUrl } from '../data/exampleImages';

interface ExampleVisualProps {
  word: string;
  emoji: string;
  sizeClass?: string;
  emojiClass?: string;
  animKey?: string | number;
  animatePop?: boolean;
}

export const ExampleVisual: React.FC<ExampleVisualProps> = ({
  word,
  emoji,
  sizeClass = 'h-20 w-20 sm:h-24 sm:w-24',
  emojiClass = 'text-6xl',
  animKey,
  animatePop = false,
}) => {
  const url = getExampleImageUrl(word);
  const [failed, setFailed] = useState(false);

  if (url && !failed) {
    return (
      <div
        key={animKey}
        className={`shrink-0 overflow-hidden rounded-2xl border-3 border-white bg-[#FFF9EC] shadow-sm ${sizeClass} ${
          animatePop ? 'animate-pop-in' : ''
        }`}
      >
        <img
          src={url}
          alt={word}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <span key={animKey} className={`${emojiClass} leading-none ${animatePop ? 'animate-pop-in' : ''}`}>
      {emoji}
    </span>
  );
};
