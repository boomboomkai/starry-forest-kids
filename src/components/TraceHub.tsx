/**
 * 星星森林小樂園 — ✏️ 練習寫寫看專區
 * 由 Claude 負責：集中展示三座島的全部學習項目彩色方塊（含「寫過」徽章與水彩插畫），
 * 點一下就直接進入描紅畫布。
 */

import React, { useMemo, useState } from 'react';
import type { IslandId, LearningItem } from '../types/game';
import { useGameProgress } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { getItemsByIsland } from '../data';
import { ExampleVisual } from './ExampleVisual';
import { HubShell, ISLAND_ORDER, IslandTabs } from './HubShell';
import { UiIcon } from './UiIcon';

interface TraceHubProps {
  onBack: () => void;
  onSelectItem: (item: LearningItem) => void;
  /** 一進來要顯示哪座島（從描紅返回時回到原本的頁籤） */
  initialIsland?: IslandId;
}

const TAB_LABEL: Record<IslandId, string> = {
  bopomofo: 'ㄅㄆㄇ',
  alphabet: 'ABC',
  numbers: '123',
};

export const TraceHub: React.FC<TraceHubProps> = ({ onBack, onSelectItem, initialIsland = 'bopomofo' }) => {
  const { progress } = useGameProgress();
  const [island, setIsland] = useState<IslandId>(initialIsland);
  const traced = useMemo(() => new Set(progress.tracedIds), [progress.tracedIds]);
  const items = useMemo(() => getItemsByIsland(island), [island]);

  const labels = useMemo(() => {
    const result = {} as Record<IslandId, { label: string; sub: string }>;
    for (const id of ISLAND_ORDER) {
      const list = getItemsByIsland(id);
      result[id] = { label: TAB_LABEL[id], sub: `✏️ ${list.filter((it) => traced.has(it.id)).length}/${list.length}` };
    }
    return result;
  }, [traced]);

  const handleBack = () => {
    soundEngine.playClick();
    speechEngine.stop();
    onBack();
  };

  const handleTab = (next: IslandId) => {
    soundEngine.playClick();
    setIsland(next);
  };

  const handleItem = (item: LearningItem) => {
    soundEngine.init();
    soundEngine.playPop();
    onSelectItem(item);
  };

  return (
    <HubShell
      title="練習寫寫看"
      subtitle="點一個方塊，拿起畫筆寫寫看！"
      iconEmoji="✏️"
      color="#8E5BE8"
      background="linear-gradient(180deg, #EFE4FF 0%, #FFF9EC 55%)"
      onBack={handleBack}
    >
      <IslandTabs active={island} labels={labels} onChange={handleTab} />

      <section key={island} className="grid grid-cols-3 gap-3 pt-2 sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
        {items.map((item, idx) => {
          const isTraced = traced.has(item.id);
          return (
            <div
              key={item.id}
              className="animate-pop-in relative"
              style={{ animationDelay: `${Math.min(idx, 15) * 0.03}s`, opacity: 0 }}
            >
              <button
                type="button"
                onClick={() => handleItem(item)}
                aria-label={`練習寫 ${item.name}${isTraced ? '（已寫過）' : ''}`}
                className="btn-candy flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-3xl border-4 border-white text-white sm:rounded-[1.75rem]"
                style={{ backgroundColor: item.color }}
              >
                <span className="whitespace-nowrap text-4xl font-extrabold leading-none drop-shadow-[0_3px_0_rgba(0,0,0,0.15)] sm:text-6xl">
                  {item.symbol}
                  {island === 'alphabet' && item.secondarySymbol && (
                    <span className="ml-0.5 text-2xl sm:text-4xl">{item.secondarySymbol}</span>
                  )}
                </span>
                <ExampleVisual
                  word={item.examples[0]?.word}
                  emoji={item.emoji}
                  alt={item.name}
                  shape="circle"
                  sizeClass="h-10 w-10 sm:h-14 sm:w-14"
                  emojiClass="text-2xl sm:text-3xl"
                />
              </button>

              {isTraced && (
                <span className="pointer-events-none absolute -top-2 left-1 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-2 border-white bg-[#B388FF] px-1.5 py-0.5 text-[0.7rem] font-extrabold text-white shadow sm:left-2 sm:px-2 sm:text-sm">
                  <UiIcon name="pencil" className="h-4 w-4" /> 寫過
                </span>
              )}
            </div>
          );
        })}
      </section>
    </HubShell>
  );
};

export default TraceHub;
