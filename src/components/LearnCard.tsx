/**
 * 星星森林小樂園 — 發音學習大卡
 * 由 Claude 負責：點大字朗讀、英文大小寫切換與自然發音、數字互動點一點數數板、
 * 生活詞彙卡朗讀，以及「去描紅寫寫看」大按鈕。進入卡片即標記為已認識。
 */

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, PencilLine, RotateCcw, Volume2 } from 'lucide-react';
import type { LearningItem, StickerItem } from '../types/game';
import { useGameProgress } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { MascotCompanion, type MascotMood } from './animations/MascotCompanion';

interface LearnCardProps {
  item: LearningItem;
  onBack: () => void;
  onGoTrace: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}

/** 數數用中文數字（索引即數值） */
const CN_NUMBERS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

/** 量詞前的數字讀法（2 要唸「兩」） */
const quantityWord = (n: number) => (n === 2 ? '兩' : CN_NUMBERS[n] ?? String(n));

export const LearnCard: React.FC<LearnCardProps> = ({ item, onBack, onGoTrace, onPrev, onNext }) => {
  const { progress, markLearned } = useGameProgress();
  const rate = progress.settings.speechRate;
  const isAlphabet = item.island === 'alphabet';
  const isNumbers = item.island === 'numbers';
  const countTotal = isNumbers ? Math.max(0, Math.min(10, item.numericValue ?? 0)) : 0;

  const [showLower, setShowLower] = useState(false);
  const [symbolTap, setSymbolTap] = useState(0);
  const [mood, setMood] = useState<MascotMood>('happy');
  const [newSticker, setNewSticker] = useState<StickerItem | null>(null);
  // 數數板：每個 Emoji 被數到的號碼（0 表示還沒數）與彈跳觸發序號
  const [countMarks, setCountMarks] = useState<number[]>([]);
  const [bounceStamps, setBounceStamps] = useState<number[]>([]);
  const [tappedExample, setTappedExample] = useState<number | null>(null);
  const [exampleTap, setExampleTap] = useState(0);
  const rateRef = useRef(rate);
  rateRef.current = rate;

  // 進入（或切換）卡片：重設狀態、標記已認識、朗讀名稱與小口訣
  useEffect(() => {
    setShowLower(false);
    setCountMarks(Array(countTotal).fill(0));
    setBounceStamps(Array(countTotal).fill(0));
    setTappedExample(null);
    setMood('happy');

    const { unlockedSticker } = markLearned(item.id);
    if (unlockedSticker) setNewSticker(unlockedSticker);

    speechEngine.speakSequence(
      [
        { text: item.speechText, lang: item.lang },
        { text: item.storyHint, lang: 'zh-TW' },
      ],
      rateRef.current
    );
    return () => speechEngine.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  // 心情動畫一段時間後回到待機
  useEffect(() => {
    if (mood === 'idle') return;
    const timer = window.setTimeout(() => setMood('idle'), 2200);
    return () => window.clearTimeout(timer);
  }, [mood, symbolTap]);

  // 新貼紙提示幾秒後自動收起
  useEffect(() => {
    if (!newSticker) return;
    const timer = window.setTimeout(() => setNewSticker(null), 4200);
    return () => window.clearTimeout(timer);
  }, [newSticker]);

  /** 目前大字要顯示的符號 */
  const displaySymbol = isAlphabet && showLower && item.secondarySymbol ? item.secondarySymbol : item.symbol;

  const handleSymbolTap = () => {
    soundEngine.init();
    soundEngine.playPop();
    setSymbolTap((n) => n + 1);
    setMood('happy');
    speechEngine.speak(item.speechText, item.lang, rate);
  };

  const handleCase = (lower: boolean) => {
    soundEngine.playClick();
    setShowLower(lower);
    setSymbolTap((n) => n + 1);
    const text = lower ? `small ${item.secondarySymbol ?? item.symbol.toLowerCase()}` : `big ${item.symbol}`;
    speechEngine.speak(text, 'en-US', rate);
  };

  const handlePhonics = () => {
    if (!item.phonicsText) return;
    soundEngine.playClick();
    setMood('encourage');
    speechEngine.speak(item.phonicsText, 'en-US', rate);
  };

  const handleStoryHint = () => {
    soundEngine.playClick();
    speechEngine.speak(item.storyHint, 'zh-TW', rate);
  };

  /** 數數板：點一個物品就數下一個數字，已數過的再點會重唸自己的號碼 */
  const handleCountTap = (index: number) => {
    soundEngine.init();
    soundEngine.playPop();
    setBounceStamps((prev) => prev.map((v, i) => (i === index ? v + 1 : v)));

    const existing = countMarks[index];
    if (existing > 0) {
      speechEngine.speak(CN_NUMBERS[existing], 'zh-TW', rate);
      return;
    }
    const counted = countMarks.filter((v) => v > 0).length + 1;
    const next = countMarks.map((v, i) => (i === index ? counted : v));
    setCountMarks(next);

    if (counted >= countTotal) {
      // 全部數完：唸出總數並歡呼
      setMood('happy');
      soundEngine.playSuccessFanfare();
      speechEngine.speakSequence(
        [
          { text: CN_NUMBERS[counted], lang: 'zh-TW' },
          { text: `一共有${quantityWord(countTotal)}${item.countUnit ?? '個'}，你數得好棒！`, lang: 'zh-TW' },
        ],
        rate
      );
    } else {
      speechEngine.speak(CN_NUMBERS[counted], 'zh-TW', rate);
    }
  };

  const handleCountReset = () => {
    soundEngine.playClick();
    setCountMarks(Array(countTotal).fill(0));
    speechEngine.speak('我們再數一次！', 'zh-TW', rate);
  };

  const handleExample = (index: number) => {
    const ex = item.examples[index];
    if (!ex) return;
    soundEngine.playPop();
    setTappedExample(index);
    setExampleTap((n) => n + 1);
    speechEngine.speak(ex.speechText, ex.lang, rate);
  };

  const handleGoTrace = () => {
    soundEngine.playClick();
    const { unlockedSticker } = markLearned(item.id);
    if (unlockedSticker) setNewSticker(unlockedSticker);
    speechEngine.stop();
    onGoTrace();
  };

  const handleBack = () => {
    soundEngine.playClick();
    onBack();
  };

  const countedSoFar = countMarks.filter((v) => v > 0).length;
  const countDone = countTotal > 0 && countedSoFar >= countTotal;

  return (
    <div
      className="min-h-screen w-full"
      style={{ background: `linear-gradient(180deg, ${item.color}33 0%, #FFF9EC 55%)` }}
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 pb-12 pt-4 sm:px-8">
        {/* ───── 頂部：返回與小熊 ───── */}
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            aria-label="回到島上"
            className="btn-candy flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-white bg-[#FFD166] text-[#6B4A1E]"
          >
            <ArrowLeft className="h-9 w-9" strokeWidth={3} />
          </button>
          <MascotCompanion
            character={isAlphabet ? 'owl' : 'bear'}
            mood={mood}
            size="sm"
            message={item.storyHint}
            onTap={handleStoryHint}
          />
        </header>

        {/* ───── 新貼紙提示 ───── */}
        {newSticker && (
          <div className="animate-pop-in flex items-center justify-center gap-3 rounded-3xl border-4 border-[#FFD88A] bg-white px-5 py-3 text-xl font-extrabold text-[#E68A2E] shadow-lg">
            <span className="animate-twinkle text-4xl">{newSticker.emoji}</span>
            <span>得到新貼紙「{newSticker.name}」！</span>
          </div>
        )}

        {/* ───── 大字發音卡 ───── */}
        <section className="storybook-card flex flex-col items-center gap-4 rounded-[2.5rem] p-6 sm:p-8">
          <div className="flex w-full items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onPrev?.();
              }}
              disabled={!onPrev}
              aria-label="上一個"
              className="btn-candy flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-white bg-white text-[#8A6A4F] disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronLeft className="h-10 w-10" strokeWidth={3} />
            </button>

            <button
              type="button"
              onClick={handleSymbolTap}
              aria-label={`點我唸 ${item.name}`}
              className="btn-candy relative flex aspect-square w-full max-w-[18rem] flex-col items-center justify-center rounded-[2.5rem] border-[6px] border-white text-white"
              style={{ backgroundColor: item.color }}
            >
              <span
                key={`${displaySymbol}-${symbolTap}`}
                className="animate-pop-in text-[9rem] font-extrabold leading-none drop-shadow-[0_6px_0_rgba(0,0,0,0.15)] sm:text-[11rem]"
              >
                {displaySymbol}
              </span>
              <span className="absolute bottom-3 right-4 flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-base font-bold" style={{ color: item.color }}>
                <Volume2 className="h-5 w-5" strokeWidth={2.8} />
                點我
              </span>
              <span className="animate-float-slow absolute -left-3 -top-3 text-5xl">{item.emoji}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onNext?.();
              }}
              disabled={!onNext}
              aria-label="下一個"
              className="btn-candy flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-white bg-white text-[#8A6A4F] disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronRight className="h-10 w-10" strokeWidth={3} />
            </button>
          </div>

          <p className="text-center text-2xl font-extrabold text-[#4A3728]">
            {item.name}
            {isNumbers && item.secondarySymbol && (
              <span className="ml-3 text-[#8A6A4F]">（{item.secondarySymbol}）</span>
            )}
          </p>

          {/* 英文：大小寫切換與自然發音 */}
          {isAlphabet && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleCase(false)}
                aria-pressed={!showLower}
                className={`btn-candy h-16 min-w-24 rounded-full border-4 border-white px-5 text-2xl font-extrabold ${
                  !showLower ? 'text-white' : 'bg-white text-[#8A6A4F]'
                }`}
                style={!showLower ? { backgroundColor: item.color } : undefined}
              >
                大寫 {item.symbol}
              </button>
              <button
                type="button"
                onClick={() => handleCase(true)}
                aria-pressed={showLower}
                className={`btn-candy h-16 min-w-24 rounded-full border-4 border-white px-5 text-2xl font-extrabold ${
                  showLower ? 'text-white' : 'bg-white text-[#8A6A4F]'
                }`}
                style={showLower ? { backgroundColor: item.color } : undefined}
              >
                小寫 {item.secondarySymbol ?? item.symbol.toLowerCase()}
              </button>
              {item.phonicsText && (
                <button
                  type="button"
                  onClick={handlePhonics}
                  className="btn-candy flex h-16 items-center gap-2 rounded-full border-4 border-white bg-[#B388FF] px-5 text-xl font-extrabold text-white"
                >
                  <span className="text-2xl">👄</span>
                  自然發音
                </button>
              )}
            </div>
          )}
        </section>

        {/* ───── 數字：互動點一點數數板 ───── */}
        {isNumbers && countTotal > 0 && (
          <section className="storybook-card flex flex-col gap-4 rounded-[2.5rem] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-2xl font-extrabold text-[#4A3728]">
                👆 點一點，數數看！
                <span className="ml-2 text-xl" style={{ color: item.color }}>
                  {countedSoFar}/{countTotal}
                </span>
              </h2>
              <button
                type="button"
                onClick={handleCountReset}
                aria-label="重新數"
                className="btn-candy flex h-14 items-center gap-1 rounded-full border-4 border-white bg-[#FFD166] px-4 text-lg font-bold text-[#6B4A1E]"
              >
                <RotateCcw className="h-6 w-6" strokeWidth={2.8} />
                再數一次
              </button>
            </div>

            <div className="grid grid-cols-5 gap-3">
              {Array.from({ length: countTotal }, (_, i) => {
                const mark = countMarks[i] ?? 0;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleCountTap(i)}
                    aria-label={mark > 0 ? `第 ${mark} 個` : '點我數數'}
                    className={`btn-candy relative flex aspect-square items-center justify-center rounded-3xl border-4 ${
                      mark > 0 ? 'border-white' : 'border-dashed border-[#E9D5B8] bg-white'
                    }`}
                    style={mark > 0 ? { backgroundColor: `${item.color}55` } : undefined}
                  >
                    <span key={bounceStamps[i] ?? 0} className="animate-pop-in text-5xl sm:text-6xl">
                      {item.emoji}
                    </span>
                    {mark > 0 && (
                      <span
                        className="animate-pop-in absolute -right-2 -top-2 flex h-10 w-10 items-center justify-center rounded-full border-4 border-white text-xl font-extrabold text-white shadow"
                        style={{ backgroundColor: item.color }}
                      >
                        {mark}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {countDone && (
              <p className="animate-pop-in text-center text-2xl font-extrabold" style={{ color: item.color }}>
                🎉 一共有 {countTotal} {item.countUnit ?? '個'}！
              </p>
            )}
          </section>
        )}

        {/* ───── 生活詞彙卡 ───── */}
        {item.examples.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-2xl font-extrabold text-[#4A3728]">🌈 生活裡的 {item.symbol}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {item.examples.slice(0, 3).map((ex, i) => (
                <button
                  key={`${ex.word}-${i}`}
                  type="button"
                  onClick={() => handleExample(i)}
                  aria-label={`唸 ${ex.word}`}
                  className="storybook-card btn-candy flex items-center gap-4 rounded-[2rem] p-4 text-left sm:flex-col sm:text-center"
                  style={tappedExample === i ? { borderColor: item.color } : undefined}
                >
                  <span
                    key={tappedExample === i ? `tap-${exampleTap}` : 'idle'}
                    className={`text-6xl ${tappedExample === i ? 'animate-pop-in' : ''}`}
                  >
                    {ex.emoji}
                  </span>
                  <span className="flex flex-col">
                    <span className="text-2xl font-extrabold text-[#4A3728]">{ex.word}</span>
                    <span className="text-lg font-bold text-[#8A6A4F]">{ex.subtext}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ───── 去描紅大按鈕 ───── */}
        <button
          type="button"
          onClick={handleGoTrace}
          className="btn-candy mt-2 flex min-h-24 items-center justify-center gap-3 rounded-[2rem] border-4 border-white bg-gradient-to-r from-[#FF9FC8] to-[#FF7EB6] px-6 text-3xl font-extrabold text-white"
        >
          <PencilLine className="h-10 w-10" strokeWidth={2.8} />
          去描紅寫寫看
          <span className="animate-float-slow text-4xl">✨</span>
        </button>
      </div>
    </div>
  );
};

export default LearnCard;
