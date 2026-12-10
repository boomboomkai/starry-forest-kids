/**
 * 星星森林小樂園 — 手繪水彩 UI 圖示元件（由 Antigravity 繪製與去背）
 * 以統一繪本水彩透明 PNG 全面取代介面按鈕、遊戲道具與場景裝飾中的系統 Emoji。
 */

import React from 'react';

export type UiIconName =
  | 'speaker'
  | 'pencil'
  | 'book'
  | 'notebook'
  | 'gamepad'
  | 'replay'
  | 'broom'
  | 'crayon'
  | 'music'
  | 'bubble'
  | 'train'
  | 'basket'
  | 'plate'
  | 'blocks'
  | 'star'
  | 'sparkle'
  | 'party'
  | 'lock'
  | 'cloud'
  | 'rainbow'
  | 'moon'
  | 'daisy'
  | 'blossom'
  | 'clover'
  | 'sprout'
  | 'heart'
  | 'sun'
  | 'wand'
  | 'eyes'
  | 'bulb'
  | 'mouth'
  | 'scroll'
  | 'chart'
  | 'turtle'
  | 'rabbit'
  | 'family';

/** Emoji 對應水彩 UI 圖示名稱表 */
export const EMOJI_TO_UI_ICON: Record<string, UiIconName> = {
  '🔊': 'speaker',
  '🔈': 'speaker',
  '🗣️': 'speaker',
  '🗣': 'speaker',
  '✏️': 'pencil',
  '✏': 'pencil',
  '📖': 'book',
  '📒': 'notebook',
  '🎮': 'gamepad',
  '🔄': 'replay',
  '🧹': 'broom',
  '🖍️': 'crayon',
  '🖍': 'crayon',
  '🎵': 'music',
  '🫧': 'bubble',
  '🚂': 'train',
  '🚃': 'train',
  '🚄': 'train',
  '🧺': 'basket',
  '🍽️': 'plate',
  '🍽': 'plate',
  '🔢': 'blocks',
  '⭐': 'star',
  '🌟': 'star',
  '★': 'star',
  '✨': 'sparkle',
  '✦': 'sparkle',
  '🎉': 'party',
  '🔒': 'lock',
  '☁️': 'cloud',
  '☁': 'cloud',
  '🌈': 'rainbow',
  '🌙': 'moon',
  '🌼': 'daisy',
  '🌸': 'blossom',
  '🍀': 'clover',
  '🌱': 'sprout',
  '💖': 'heart',
  '💛': 'heart',
  '❤️': 'heart',
  '♥': 'heart',
  '☀️': 'sun',
  '☀': 'sun',
  '👆': 'wand',
  '👇': 'wand',
  '👀': 'eyes',
  '💡': 'bulb',
  '👄': 'mouth',
  '📜': 'scroll',
  '📈': 'chart',
  '🐢': 'turtle',
  '🐇': 'rabbit',
  '👨‍👩‍👧': 'family',
};

export function getUiIconUrl(name: UiIconName): string {
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  const norm = base.endsWith('/') ? base : `${base}/`;
  return `${norm}assets/ui/${name}.png`;
}

interface UiIconProps {
  name: UiIconName;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const UiIcon: React.FC<UiIconProps> = ({
  name,
  alt = '',
  className = 'h-6 w-6',
  style,
}) => (
  <img
    src={getUiIconUrl(name)}
    alt={alt}
    aria-hidden={alt === '' ? true : undefined}
    decoding="async"
    draggable={false}
    style={style}
    className={`inline-block shrink-0 select-none object-contain align-middle ${className}`}
  />
);

export default UiIcon;
