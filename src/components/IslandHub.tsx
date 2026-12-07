/**
 * 星星森林小樂園 — 島嶼大廳
 * 由 Claude 負責：群組頁籤切換、彩色學習項目大卡片（已認識／已書寫徽章）、
 * 以及「泡泡聽音大挑戰」與「生活應用小遊戲」兩個大按鈕。
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, PencilLine } from 'lucide-react';
import type { IslandId, LearningItem } from '../types/game';
import { useGameProgress } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { getItemsByIsland } from '../data';
import { MascotCompanion } from './animations/MascotCompanion';
import { ExampleVisual } from './ExampleVisual';
import { UiIcon } from './UiIcon';

interface IslandHubProps {
  island: IslandId;
  onBack: () => void;
  onSelectItem: (item: LearningItem, initialMode: 'learn' | 'trace') => void;
  onStartBubbleGame: (group: number) => void;
  onStartApplyGame: (group: number) => void;
}

/** 各島標題與主題色 */
const ISLAND_META: Record<IslandId, { title: string; emoji: string; color: string; bg: string; greeting: string }> = {
  bopomofo: {
    title: '注音島',
    emoji: '🐱',
    color: '#FF7EB6',
    bg: 'linear-gradient(180deg, #FFE3EF 0%, #FFF9EC 60%)',
    greeting: '歡迎來到注音島！點一個注音符號，我們一起唸唸看！',
  },
  alphabet: {
    title: '字母島',
    emoji: '🐶',
    color: '#4D96FF',
    bg: 'linear-gradient(180deg, #E1EEFF 0%, #FFF9EC 60%)',
    greeting: '歡迎來到字母島！點一個字母，一起說 Hello！',
  },
  numbers: {
    title: '數字島',
    emoji: '🐰',
    color: '#6BCB77',
    bg: 'linear-gradient(180deg, #E3F7E6 0%, #FFF9EC 60%)',
    greeting: '歡迎來到數字島！點一個數字，我們一起數數看！',
  },
};

export const IslandHub: React.FC<IslandHubProps> = ({
  island,
  onBack,
  onSelectItem,
  onStartBubbleGame,
  onStartApplyGame,
}) => {
  const { progress } = useGameProgress();
  const meta = ISLAND_META[island];
  const items = useMemo(() => getItemsByIsland(island), [island]);

  /** 依群組整理項目（保持資料原本順序） */
  const groups = useMemo(() => {
    const map = new Map<number, { group: number; name: string; items: LearningItem[] }>();
    for (const item of items) {
      const g = map.get(item.group);
      if (g) g.items.push(item);
      else map.set(item.group, { group: item.group, name: item.groupName, items: [item] });
    }
    return Array.from(map.values()).sort((a, b) => a.group - b.group);
  }, [items]);

  const [activeGroup, setActiveGroup] = useState<number>(groups[0]?.group ?? 1);

  // 切換島嶼時重設頁籤，並播放該島背景音樂
  useEffect(() => {
    setActiveGroup(groups[0]?.group ?? 1);
  }, [groups]);

  useEffect(() => {
    soundEngine.startBgm(island);
  }, [island]);

  const learned = useMemo(() => new Set(progress.learnedIds), [progress.learnedIds]);
  const traced = useMemo(() => new Set(progress.tracedIds), [progress.tracedIds]);
  const current = groups.find((g) => g.group === activeGroup) ?? groups[0];
  const rate = progress.settings.speechRate;

  const handleTab = (group: number, name: string) => {
    soundEngine.playClick();
    setActiveGroup(group);
    speechEngine.speak(name, 'zh-TW', rate);
  };

  const handleBack = () => {
    soundEngine.playClick();
    speechEngine.stop();
    onBack();
  };

  const handleItem = (item: LearningItem, mode: 'learn' | 'trace') => {
    soundEngine.init();
    soundEngine.playPop();
    onSelectItem(item, mode);
  };

  const handleBubble = () => {
    if (!current) return;
    soundEngine.playClick();
    speechEngine.stop();
    onStartBubbleGame(current.group);
  };

  const handleApply = () => {
    if (!current) return;
    soundEngine.playClick();
    speechEngine.stop();
    onStartApplyGame(current.group);
  };

  return (
    <div className="min-h-[100dvh] w-full" style={progress.settings.themeMode === 'dark' ? undefined : { background: meta.bg }}>
      <div className="safe-pt safe-pb mx-auto flex w-full max-w-6xl flex-col gap-3.5 px-3 sm:gap-5 sm:px-5 lg:px-8 xl:max-w-7xl">
        {/* ───── 頂部：返回鍵與島嶼標題 ───── */}
        <header className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={handleBack}
            aria-label="回到地圖"
            className="btn-candy flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-4 border-white bg-[#FFD166] text-[#6B4A1E] sm:h-16 sm:w-16"
          >
            <ArrowLeft className="h-7 w-7 sm:h-9 sm:w-9" strokeWidth={3} />
          </button>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold sm:text-5xl" style={{ color: meta.color }}>
            <ExampleVisual
              emoji={meta.emoji}
              alt={meta.title}
              shape="circle"
              sizeClass="h-11 w-11 sm:h-14 sm:w-14"
              emojiClass="text-3xl sm:text-5xl"
              className="animate-float-slow"
            />
            {meta.title}
          </h1>
        </header>

        <MascotCompanion
          character="bear"
          mood="idle"
          size="md"
          message={meta.greeting}
          onTap={() => speechEngine.speak(meta.greeting, 'zh-TW', rate)}
        />

        {/* ───── 群組頁籤 ───── */}
        <nav className="flex gap-2.5 overflow-x-auto pb-3 pt-1 sm:gap-3" aria-label="學習群組">
          {groups.map((g) => {
            const active = g.group === current?.group;
            const doneCount = g.items.filter((i) => learned.has(i.id)).length;
            return (
              <button
                key={g.group}
                type="button"
                onClick={() => handleTab(g.group, g.name)}
                aria-pressed={active}
                className={`btn-candy flex min-h-14 shrink-0 flex-col items-center justify-center whitespace-nowrap rounded-3xl border-4 px-4 py-1.5 text-base font-extrabold sm:min-h-16 sm:px-5 sm:py-2 sm:text-lg ${
                  active ? 'border-white text-white' : 'border-white bg-white/85 text-[#8A6A4F]'
                }`}
                style={active ? { backgroundColor: meta.color } : undefined}
              >
                <span>{g.name}</span>
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold sm:text-sm ${active ? 'text-white/90' : 'text-[#B9A089]'}`}>
                  <UiIcon name="star" className="h-4 w-4" /> {doneCount}/{g.items.length}
                </span>
              </button>
            );
          })}
        </nav>

        {/* ───── 學習項目大卡片 ───── */}
        {current ? (
          <section key={current.group} className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {current.items.map((item, idx) => {
              const isLearned = learned.has(item.id);
              const isTraced = traced.has(item.id);
              return (
                <div
                  key={item.id}
                  className="animate-pop-in relative"
                  style={{ animationDelay: `${idx * 0.05}s`, opacity: 0 }}
                >
                  <button
                    type="button"
                    onClick={() => handleItem(item, 'learn')}
                    aria-label={`學習 ${item.name}`}
                    className="btn-candy flex aspect-square w-full flex-col items-center justify-center rounded-[1.75rem] border-4 border-white text-white sm:rounded-[2rem]"
                    style={{ backgroundColor: item.color }}
                  >
                    <span className="text-5xl font-extrabold leading-none drop-shadow-[0_4px_0_rgba(0,0,0,0.15)] sm:text-8xl">
                      {item.symbol}
                      {island === 'alphabet' && item.secondarySymbol && (
                        <span className="ml-0.5 text-3xl sm:ml-1 sm:text-6xl">{item.secondarySymbol}</span>
                      )}
                    </span>
                    <ExampleVisual
                      word={item.examples[0]?.word}
                      emoji={item.emoji}
                      alt={item.name}
                      shape="circle"
                      sizeClass="mt-2 h-14 w-14 sm:h-20 sm:w-20"
                      emojiClass="mt-2 text-3xl sm:text-4xl"
                    />
                  </button>

                  {/* 徽章：已認識／已書寫 */}
                  <div className="pointer-events-none absolute -top-2 left-2 flex flex-wrap gap-1">
                    {isLearned && (
                      <span className="inline-flex items-center gap-1 rounded-full border-2 border-white bg-[#FFD166] px-2 py-0.5 text-xs font-extrabold text-[#6B4A1E] shadow sm:text-sm">
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> 認識
                      </span>
                    )}
                    {isTraced && (
                      <span className="inline-flex items-center gap-1 rounded-full border-2 border-white bg-[#B388FF] px-2 py-0.5 text-xs font-extrabold text-white shadow sm:text-sm">
                        <UiIcon name="pencil" className="h-4 w-4" /> 寫過
                      </span>
                    )}
                  </div>

                  {/* 直接描紅的小捷徑 */}
                  <button
                    type="button"
                    onClick={() => handleItem(item, 'trace')}
                    aria-label={`描紅寫 ${item.name}`}
                    className="btn-candy absolute -bottom-2.5 -right-1.5 flex h-11 w-11 items-center justify-center rounded-full border-4 border-white bg-white sm:-bottom-3 sm:-right-2 sm:h-14 sm:w-14"
                    style={{ color: item.color }}
                  >
                    <PencilLine className="h-7 w-7" strokeWidth={2.8} />
                  </button>
                </div>
              );
            })}
          </section>
        ) : (
          <div className="storybook-card rounded-[2rem] p-10 text-center text-2xl font-bold text-[#8A6A4F]">
            這座島還在準備中，等等再來玩喔！ <UiIcon name="sprout" className="h-6 w-6" />
          </div>
        )}

        {/* ───── 兩個遊戲大按鈕 ───── */}
        {current && (
          <section className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleBubble}
              className="btn-candy flex min-h-28 items-center gap-4 rounded-[2rem] border-4 border-white bg-gradient-to-br from-[#7FD8FF] to-[#4D96FF] px-6 py-4 text-left text-white"
            >
              <UiIcon name="bubble" className="animate-bubble-float h-14 w-14 sm:h-16 sm:w-16" />
              <span className="flex flex-col">
                <span className="text-2xl font-extrabold sm:text-3xl">泡泡聽音大挑戰</span>
                <span className="text-base font-bold text-white/90">聽一聽，戳破對的泡泡！</span>
              </span>
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="btn-candy flex min-h-28 items-center gap-4 rounded-[2rem] border-4 border-white bg-gradient-to-br from-[#FFC36B] to-[#FF8A5B] px-6 py-4 text-left text-white"
            >
              <UiIcon name="basket" className="animate-float-slow h-14 w-14 sm:h-16 sm:w-16" />
              <span className="flex flex-col">
                <span className="text-2xl font-extrabold sm:text-3xl">生活應用小遊戲</span>
                <span className="text-base font-bold text-white/90">把學到的用在生活裡！</span>
              </span>
            </button>
          </section>
        )}
      </div>
    </div>
  );
};

export default IslandHub;
