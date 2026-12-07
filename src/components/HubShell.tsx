/**
 * 星星森林小樂園 — 專區頁面共用外框
 * 由 Claude 負責：提供「繪本故事書屋／練習寫寫看／歡樂遊樂場」三個專區共用的
 * 頂部返回鍵＋標題列，以及三島頁籤列（手機三欄並排不折行）。
 */

import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { IslandId } from '../types/game';
import { ExampleVisual } from './ExampleVisual';
import { EMOJI_TO_UI_ICON, UiIcon } from './UiIcon';
import { useGameProgress } from '../store/gameStore';

/** 三座島的主題色（頁籤與卡片共用） */
export const ISLAND_THEME: Record<IslandId, { color: string; soft: string; emoji: string; name: string }> = {
  bopomofo: { color: '#FF7EB6', soft: '#FFE3EF', emoji: '🐱', name: '注音' },
  alphabet: { color: '#4D96FF', soft: '#E1EEFF', emoji: '🐶', name: '字母' },
  numbers: { color: '#6BCB77', soft: '#E3F7E6', emoji: '🐰', name: '數字' },
};

export const ISLAND_ORDER: IslandId[] = ['bopomofo', 'alphabet', 'numbers'];

interface HubShellProps {
  /** 專區標題（不含 Emoji） */
  title: string;
  /** 標題下方的一句話說明 */
  subtitle: string;
  /** 標題圖示：優先顯示水彩介面圖示，其餘圖示交由 ExampleVisual 顯示 */
  iconWord?: string;
  iconEmoji: string;
  color: string;
  background: string;
  onBack: () => void;
  children: React.ReactNode;
}

export const HubShell: React.FC<HubShellProps> = ({
  title,
  subtitle,
  iconWord,
  iconEmoji,
  color,
  background,
  onBack,
  children,
}) => {
  const { progress } = useGameProgress();
  const isDark = progress.settings.themeMode === 'dark';
  return (
    <div className="min-h-[100dvh] w-full" style={isDark ? undefined : { background }}>
      <div className="safe-pt safe-pb mx-auto flex w-full max-w-6xl flex-col gap-3.5 px-3 sm:gap-5 sm:px-5 lg:px-8 xl:max-w-7xl">
        <header className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onBack}
            aria-label="回到地圖"
            className="btn-candy flex h-12 w-12 shrink-0 items-center justify-center whitespace-nowrap rounded-full border-4 border-white bg-[#FFD166] text-[#6B4A1E] sm:h-16 sm:w-16"
          >
            <ArrowLeft className="h-7 w-7 sm:h-9 sm:w-9" strokeWidth={3} />
          </button>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-4 border-white bg-white shadow-md sm:h-16 sm:w-16">
            {EMOJI_TO_UI_ICON[iconEmoji] ? (
              <UiIcon name={EMOJI_TO_UI_ICON[iconEmoji]} className="h-7 w-7 sm:h-10 sm:w-10" />
            ) : (
              <ExampleVisual
                word={iconWord}
                emoji={iconEmoji}
                alt={title}
                shape="circle"
                sizeClass="h-full w-full"
                emojiClass="text-2xl sm:text-4xl"
              />
            )}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-extrabold leading-tight sm:text-5xl" style={{ color }}>
              {title}
            </h1>
            <p className="theme-surface-subtext truncate text-sm font-bold text-[#8A6A4F] sm:text-lg">{subtitle}</p>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
};

interface IslandTabsProps {
  active: IslandId;
  /** 每個頁籤的主標與副標（例如「注音故事」／「37 本」） */
  labels: Record<IslandId, { label: string; sub?: string }>;
  onChange: (island: IslandId) => void;
}

/** 三島頁籤：手機固定三欄並排，文字不折行 */
export const IslandTabs: React.FC<IslandTabsProps> = ({ active, labels, onChange }) => (
  <nav className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="選擇小島">
    {ISLAND_ORDER.map((island) => {
      const theme = ISLAND_THEME[island];
      const isActive = island === active;
      const { label, sub } = labels[island];
      const hasPencil = sub?.startsWith('✏️ ');
      return (
        <button
          key={island}
          type="button"
          onClick={() => onChange(island)}
          aria-pressed={isActive}
          className={`btn-candy flex min-h-14 min-w-0 shrink-0 flex-col items-center justify-center whitespace-nowrap rounded-3xl border-4 border-white px-1 py-1.5 text-base font-extrabold sm:min-h-16 sm:px-4 sm:text-xl ${
            isActive ? 'text-white' : 'bg-white/85 text-[#8A6A4F]'
          }`}
          style={isActive ? { backgroundColor: theme.color } : undefined}
        >
          <span>{label}</span>
          {sub && (
            <span className={`inline-flex items-center gap-1.5 text-xs font-bold sm:text-sm ${isActive ? 'text-white/90' : 'text-[#B9A089]'}`}>
              {hasPencil && <UiIcon name="pencil" className="h-4 w-4" />}
              {hasPencil ? sub.slice('✏️ '.length) : sub}
            </span>
          )}
        </button>
      );
    })}
  </nav>
);
