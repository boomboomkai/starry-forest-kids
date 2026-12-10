/**
 * 星星森林小樂園 — 🎮 歡樂遊樂場
 * 由 Claude 負責：以繪本糖果大卡片集中展示 6 款小遊戲
 * （三座島的泡泡找一找、注音／字母配對小火車、數字概念大冒險），點一下就開始玩。
 */

import React from 'react';
import { Play } from 'lucide-react';
import type { IslandId } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { ExampleVisual } from './ExampleVisual';
import { HubShell } from './HubShell';
import { EMOJI_TO_UI_ICON, UiIcon } from './UiIcon';

interface GameArcadeHubProps {
  onBack: () => void;
  onStartBubble: (island: IslandId) => void;
  onStartApply: (island: IslandId) => void;
  onStartMemory?: (island: IslandId) => void;
  onStartBlender?: () => void;
}

interface ArcadeGame {
  id: string;
  kind: 'bubble' | 'apply' | 'memory' | 'blender';
  island: IslandId;
  title: string;
  description: string;
  /** 卡片上的符號預覽，如「ㄅㄆㄇ」 */
  symbols: string;
  /** 遊戲類型小圖示 */
  badge: string;
  /** 水彩插畫查表用的詞彙與備用 Emoji */
  word?: string;
  emoji: string;
  gradient: string;
}

const GAMES: ArcadeGame[] = [
  {
    id: 'bubble-bopomofo',
    kind: 'bubble',
    island: 'bopomofo',
    title: '注音泡泡找一找',
    description: '聽一聽，戳破對的注音泡泡！',
    symbols: 'ㄅㄆㄇ',
    badge: '🫧',
    emoji: '🐱',
    gradient: 'linear-gradient(135deg, #FFA9CD 0%, #FF7EB6 100%)',
  },
  {
    id: 'bubble-alphabet',
    kind: 'bubble',
    island: 'alphabet',
    title: '字母泡泡找一找',
    description: '聽一聽，戳破對的字母泡泡！',
    symbols: 'ABC',
    badge: '🫧',
    emoji: '🐶',
    gradient: 'linear-gradient(135deg, #8CC4FF 0%, #4D96FF 100%)',
  },
  {
    id: 'bubble-numbers',
    kind: 'bubble',
    island: 'numbers',
    title: '數字泡泡找一找',
    description: '聽一聽，戳破對的數字泡泡！',
    symbols: '123',
    badge: '🫧',
    emoji: '🐰',
    gradient: 'linear-gradient(135deg, #9BE3A4 0%, #56B964 100%)',
  },
  {
    id: 'train-bopomofo',
    kind: 'apply',
    island: 'bopomofo',
    title: '注音配對小火車',
    description: '幫注音找到好朋友，接上車廂！',
    symbols: 'ㄅㄆㄇ',
    badge: '🚂',
    word: '爸爸',
    emoji: '🚂',
    gradient: 'linear-gradient(135deg, #FFC36B 0%, #FF8A5B 100%)',
  },
  {
    id: 'train-alphabet',
    kind: 'apply',
    island: 'alphabet',
    title: '字母配對小火車',
    description: '幫字母找到好朋友，接上車廂！',
    symbols: 'ABC',
    badge: '🚂',
    word: 'Apple',
    emoji: '🚂',
    gradient: 'linear-gradient(135deg, #C9A8FF 0%, #9B6BFF 100%)',
  },
  {
    id: 'apply-numbers',
    kind: 'apply',
    island: 'numbers',
    title: '數字概念大冒險',
    description: '數一數、比一比，餵飽小動物！',
    symbols: '123',
    badge: '🧺',
    word: '三顆蘋果',
    emoji: '🧺',
    gradient: 'linear-gradient(135deg, #FFE27A 0%, #FFB02E 100%)',
  },
  {
    id: 'memory-bopomofo',
    kind: 'memory',
    island: 'bopomofo',
    title: '注音記憶翻翻牌',
    description: '隨機翻牌，幫注音找到圖卡好朋友！',
    symbols: 'ㄅㄆㄇ',
    badge: '✨',
    word: '貓咪',
    emoji: '🐱',
    gradient: 'linear-gradient(135deg, #FF9EC4 0%, #E85D9C 100%)',
  },
  {
    id: 'memory-alphabet',
    kind: 'memory',
    island: 'alphabet',
    title: '字母記憶翻翻牌',
    description: '隨機翻牌，配對字母與水彩單字圖！',
    symbols: 'ABC',
    badge: '✨',
    word: 'Dog',
    emoji: '🐶',
    gradient: 'linear-gradient(135deg, #74B9FF 0%, #3B7DDD 100%)',
  },
  {
    id: 'memory-numbers',
    kind: 'memory',
    island: 'numbers',
    title: '數字記憶翻翻牌',
    description: '隨機翻牌，配對數字與可愛圖案！',
    symbols: '123',
    badge: '✨',
    word: '小兔子',
    emoji: '🐰',
    gradient: 'linear-gradient(135deg, #7CE09B 0%, #3CA85C 100%)',
  },
  {
    id: 'phonics-blender',
    kind: 'blender',
    island: 'bopomofo',
    title: '拼一拼小工坊',
    description: '把注音和字母拼起來，變出生活詞彙！',
    symbols: 'ㄅ+ㄚ',
    badge: '🔢',
    word: '飛機',
    emoji: '✈️',
    gradient: 'linear-gradient(135deg, #A29BFE 0%, #6C5CE7 100%)',
  },
];

export const GameArcadeHub: React.FC<GameArcadeHubProps> = ({
  onBack,
  onStartBubble,
  onStartApply,
  onStartMemory,
  onStartBlender,
}) => {
  const handleBack = () => {
    soundEngine.playClick();
    speechEngine.stop();
    onBack();
  };

  const handleGame = (game: ArcadeGame) => {
    soundEngine.init();
    soundEngine.playPop();
    speechEngine.stop();
    if (game.kind === 'bubble') onStartBubble(game.island);
    else if (game.kind === 'apply') onStartApply(game.island);
    else if (game.kind === 'memory') onStartMemory?.(game.island);
    else onStartBlender?.();
  };

  return (
    <HubShell
      title="歡樂遊樂場"
      subtitle="選一個小遊戲，開始玩囉！"
      iconWord="氣球"
      iconEmoji="🎮"
      color="#2F8FD8"
      background="linear-gradient(180deg, #DDF3FF 0%, #FFF9EC 55%)"
      onBack={handleBack}
    >
      <section className="grid grid-cols-1 gap-3.5 pt-1 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {GAMES.map((game, idx) => (
          <div key={game.id} className="animate-pop-in" style={{ animationDelay: `${idx * 0.07}s`, opacity: 0 }}>
            <button
              type="button"
              onClick={() => handleGame(game)}
              aria-label={`開始玩${game.title}`}
              className="btn-candy relative flex min-h-28 w-full items-center gap-3 overflow-hidden rounded-[2rem] border-4 border-white px-4 py-4 text-left text-white sm:min-h-36 sm:gap-4 sm:px-5"
              style={{ background: game.gradient }}
            >
              {/* 裝飾泡泡 */}
              <span className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/20" aria-hidden="true" />
              <span className="pointer-events-none absolute -bottom-8 right-12 h-16 w-16 rounded-full bg-white/15" aria-hidden="true" />

              {/* 水彩插畫＋遊戲類型小圖示 */}
              <span className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-white/90 shadow-md sm:h-24 sm:w-24">
                <ExampleVisual
                  word={game.word}
                  emoji={game.emoji}
                  alt={game.title}
                  shape="circle"
                  sizeClass="h-full w-full"
                  emojiClass="text-5xl sm:text-6xl"
                />
                <span
                  className={`absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-white text-xl shadow ${
                    game.kind === 'bubble' ? 'animate-bubble-float' : 'animate-float-slow'
                  }`}
                  aria-hidden="true"
                >
                  <UiIcon name={EMOJI_TO_UI_ICON[game.badge]} className="h-6 w-6" />
                </span>
              </span>

              <span className="relative flex min-w-0 flex-1 flex-col gap-1">
                <span className="whitespace-nowrap text-xl font-extrabold leading-tight drop-shadow-[0_2px_0_rgba(0,0,0,0.12)] sm:text-2xl">
                  {game.title}
                </span>
                <span className="text-sm font-bold leading-snug text-white/95 sm:text-base">{game.description}</span>
                <span className="mt-0.5 flex items-center gap-2">
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-white/90 px-2.5 py-0.5 text-sm font-extrabold text-[#6B4A1E]">
                    {game.symbols}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-0.5 text-sm font-extrabold text-[#E0731B] shadow">
                    <Play className="h-4 w-4 shrink-0" aria-hidden="true" /> 開始玩
                  </span>
                </span>
              </span>
            </button>
          </div>
        ))}
      </section>
    </HubShell>
  );
};

export default GameArcadeHub;
