/**
 * 星星森林小樂園 — 記憶翻翻牌（支援注音／英文／數字三座島）
 * 每局透過 generateMemoryDeck 隨機抽出 4 組不重複的「符號 ↔ 水彩例詞圖」配對，
 * 翻開符號卡唸符號、翻開圖卡唸例詞，訓練幼兒視覺記憶與音形對應。
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { IslandId, LearningItem } from '../../types/game';
import { soundEngine } from '../../audio/soundEngine';
import { speechEngine } from '../../engine/speechEngine';
import { generateMemoryDeck, type MemoryCardData } from '../../engine/gameGenerator';
import { useGameProgress } from '../../store/gameStore';
import { CelebrationOverlay } from '../animations/CelebrationOverlay';
import { MascotCompanion, type MascotMood } from '../animations/MascotCompanion';
import { ExampleVisual } from '../ExampleVisual';
import { UiIcon } from '../UiIcon';

interface MemoryMatchGameProps {
  island: IslandId;
  items: LearningItem[];
  onBack: () => void;
}

const ISLAND_META: Record<IslandId, { title: string; mascot: 'bear' | 'owl' }> = {
  bopomofo: { title: '注音記憶翻翻牌', mascot: 'bear' },
  alphabet: { title: '字母記憶翻翻牌', mascot: 'owl' },
  numbers: { title: '數字記憶翻翻牌', mascot: 'bear' },
};

export const MemoryMatchGame: React.FC<MemoryMatchGameProps> = ({ island, items, onBack }) => {
  const { progress, markApplied, addStars, markDailyTask } = useGameProgress();
  const rate = progress.settings.speechRate;
  const meta = ISLAND_META[island];

  const recentIdsRef = useRef<Set<string>>(new Set());
  const [deck, setDeck] = useState<MemoryCardData[]>(() => {
    const d = generateMemoryDeck(items, 4, recentIdsRef.current);
    recentIdsRef.current = new Set(d.map((c) => c.pairId));
    return d;
  });

  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [mood, setMood] = useState<MascotMood>('idle');
  const [message, setMessage] = useState('翻開兩張卡片，幫符號找到好朋友！');
  const [finished, setFinished] = useState(false);
  const [sticker, setSticker] = useState<{ emoji: string; name: string } | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      speechEngine.speak('翻開兩張卡片，幫符號找到好朋友！', 'zh-TW', rate);
    }, 350);
    return () => {
      window.clearTimeout(t);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      speechEngine.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const speakCard = useCallback(
    (card: MemoryCardData) => {
      if (card.kind === 'symbol') {
        speechEngine.speak(card.item.speechText, card.item.lang, rate);
      } else {
        const ex = card.item.examples[card.exampleIndex] ?? card.item.examples[0];
        if (ex) speechEngine.speak(ex.speechText, ex.lang, rate);
      }
    },
    [rate]
  );

  const handleFlip = (card: MemoryCardData) => {
    if (locked || finished) return;
    if (matchedPairs.includes(card.pairId) || flippedUids.includes(card.uid)) return;

    soundEngine.playPop();
    speakCard(card);

    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      setLocked(true);
      const [firstUid, secondUid] = nextFlipped;
      const firstCard = deck.find((c) => c.uid === firstUid);
      const secondCard = deck.find((c) => c.uid === secondUid);

      if (firstCard && secondCard && firstCard.pairId === secondCard.pairId) {
        // 配對成功
        timerRef.current = window.setTimeout(() => {
          soundEngine.playStarCollect();
          const nextMatched = [...matchedPairs, firstCard.pairId];
          setMatchedPairs(nextMatched);
          setFlippedUids([]);
          setLocked(false);
          setMood('happy');
          setMessage('配對成功！你好棒！');
          speechEngine.speak('配對成功！你好棒！', 'zh-TW', rate);

          const appliedRes = markApplied(firstCard.pairId);
          if (appliedRes.unlockedSticker) {
            setSticker(appliedRes.unlockedSticker);
          }

          if (nextMatched.length >= deck.length / 2) {
            timerRef.current = window.setTimeout(() => {
              const starRes = addStars(3);
              markDailyTask('game');
              if (starRes.unlockedSticker) setSticker(starRes.unlockedSticker);
              setFinished(true);
            }, 900);
          }
        }, 420);
      } else {
        // 配對未中，溫柔翻回
        timerRef.current = window.setTimeout(() => {
          soundEngine.playGentleOops();
          setFlippedUids([]);
          setLocked(false);
          setMood('encourage');
          setMessage('再翻翻看別張卡片喔！');
          speechEngine.speak('再翻翻看別張卡片喔！', 'zh-TW', rate);
        }, 950);
      }
    }
  };

  const handleRestart = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    soundEngine.playClick();
    const nextDeck = generateMemoryDeck(items, 4, recentIdsRef.current);
    recentIdsRef.current = new Set(nextDeck.map((c) => c.pairId));
    setDeck(nextDeck);
    setFlippedUids([]);
    setMatchedPairs([]);
    setLocked(false);
    setMood('idle');
    setMessage('翻開兩張卡片，幫符號找到好朋友！');
    setFinished(false);
    setSticker(null);
    speechEngine.speak('翻開兩張卡片，幫符號找到好朋友！', 'zh-TW', rate);
  };

  const totalPairs = Math.floor(deck.length / 2);

  return (
    <div className="safe-pt safe-pb mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col gap-2.5 px-3 sm:gap-4 sm:px-5 lg:px-8 xl:max-w-6xl">
      {/* 頂部導覽列 */}
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            speechEngine.stop();
            onBack();
          }}
          className="btn-candy flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-4 border-white bg-white px-3.5 text-base font-black text-[#6E5644] sm:min-h-14 sm:px-5 sm:text-xl"
          aria-label="回上一頁"
        >
          <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={3} />
          回去
        </button>

        <h1 className="flex min-w-0 items-center gap-1.5 truncate text-lg font-black text-[#4A3728] sm:text-3xl">
          <UiIcon name="gamepad" className="h-6 w-6 sm:h-9 sm:w-9" />
          <span className="truncate">{meta.title}</span>
        </h1>

        <div
          className="flex shrink-0 items-center gap-1 rounded-full bg-white/95 px-2.5 py-1.5 shadow sm:px-3.5 sm:py-2"
          aria-label={`已完成 ${matchedPairs.length} 組，共 ${totalPairs} 組`}
        >
          {Array.from({ length: totalPairs }).map((_, i) => (
            <UiIcon
              key={i}
              name="star"
              className={`size-5 sm:size-6 ${i < matchedPairs.length ? '' : 'opacity-25 grayscale'}`}
            />
          ))}
        </div>
      </header>

      {/* 小熊提示列 */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <MascotCompanion
            character={meta.mascot}
            mood={mood}
            size="sm"
            message={message}
            onTap={() => speechEngine.speak(message, 'zh-TW', rate)}
          />
        </div>
        <button
          type="button"
          onClick={handleRestart}
          className="btn-candy flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-3 border-white bg-[#FFD166] px-3.5 text-sm font-black text-[#5D4037] sm:min-h-14 sm:px-5 sm:text-lg"
          aria-label="換一組新卡片"
        >
          <UiIcon name="replay" className="h-5 w-5 sm:h-6 sm:w-6" />
          換新牌
        </button>
      </div>

      {/* 翻翻牌舞台（手機 2x4，平板與桌機 4x2） */}
      <main className="storybook-card flex flex-1 flex-col justify-center rounded-[2rem] p-3 sm:rounded-[2.5rem] sm:p-6">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
          {deck.map((card) => {
            const isMatched = matchedPairs.includes(card.pairId);
            const isFaceUp = isMatched || flippedUids.includes(card.uid);
            const ex = card.item.examples[card.exampleIndex] ?? card.item.examples[0];

            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(card)}
                disabled={isFaceUp || locked}
                aria-label={isFaceUp ? (card.kind === 'symbol' ? card.item.name : ex?.word ?? card.item.name) : '翻開卡片'}
                className={`btn-candy relative flex aspect-[4/3] w-full flex-col items-center justify-center rounded-[1.5rem] border-4 p-2 transition-all sm:aspect-square sm:rounded-[2rem] sm:p-3 ${
                  isMatched
                    ? 'border-[#6BCB77] bg-[#F1FFF3] ring-4 ring-[#6BCB77]/40'
                    : isFaceUp
                      ? 'border-[#FFD166] bg-white'
                      : 'border-white bg-gradient-to-br from-[#8EA6FF] via-[#7B8CFF] to-[#A68CFF] text-white'
                }`}
              >
                {!isFaceUp ? (
                  <div className="flex flex-col items-center gap-1">
                    <UiIcon name="star" className="animate-float-slow h-10 w-10 sm:h-14 sm:w-14" />
                    <span className="text-xs font-extrabold text-white/90 sm:text-sm">點我翻開</span>
                  </div>
                ) : card.kind === 'symbol' ? (
                  <div className="animate-pop-in flex flex-col items-center justify-center gap-1">
                    <span
                      className="text-5xl font-black leading-none drop-shadow sm:text-6xl"
                      style={{ color: card.item.color }}
                    >
                      {card.item.symbol}
                    </span>
                    {card.item.secondarySymbol && island === 'alphabet' && (
                      <span className="text-lg font-extrabold text-[#8A6A4F] sm:text-xl">
                        {card.item.secondarySymbol}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="animate-pop-in flex flex-col items-center justify-center gap-1">
                    <ExampleVisual
                      word={ex?.word}
                      emoji={ex?.emoji ?? card.item.emoji}
                      alt={ex?.word ?? card.item.name}
                      sizeClass="h-14 w-14 sm:h-20 sm:w-20"
                      emojiClass="text-4xl sm:text-5xl"
                    />
                    <span className="max-w-full truncate text-sm font-black text-[#4A3728] sm:text-base">
                      {ex?.word}
                    </span>
                  </div>
                )}

                {isMatched && (
                  <span className="animate-pop-in absolute -right-1.5 -top-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#6BCB77] shadow">
                    <UiIcon name="sparkle" className="h-4 w-4" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </main>

      <CelebrationOverlay
        visible={finished}
        title="翻翻牌大成功！"
        subtitle="你的記憶力超級棒，全部配對完成！"
        starsEarned={3}
        stickerUnlocked={sticker}
        onReplay={handleRestart}
        onClose={onBack}
      />
    </div>
  );
};

export default MemoryMatchGame;
