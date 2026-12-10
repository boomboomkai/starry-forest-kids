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
import { ExampleVisual } from './ExampleVisual';
import { getExampleImageUrl } from '../data/exampleImages';
import { EMOJI_TO_UI_ICON, UiIcon } from './UiIcon';

interface LearnCardProps {
  item: LearningItem;
  onBack: () => void;
  onGoTrace: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  /** 有專屬繪本時才傳入：開啟互動繪本故事 */
  onOpenStory?: () => void;
}

/** 數數用中文數字（索引即數值） */
const CN_NUMBERS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

/** 量詞前的數字讀法（2 要唸「兩」） */
const quantityWord = (n: number) => (n === 2 ? '兩' : CN_NUMBERS[n] ?? String(n));

export const LearnCard: React.FC<LearnCardProps> = ({ item, onBack, onGoTrace, onPrev, onNext, onOpenStory }) => {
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

  const handleOpenStory = () => {
    soundEngine.playClick();
    speechEngine.stop();
    onOpenStory?.();
  };

  const handleBack = () => {
    soundEngine.playClick();
    onBack();
  };

  const countedSoFar = countMarks.filter((v) => v > 0).length;
  const countDone = countTotal > 0 && countedSoFar >= countTotal;

  return (
    <div
      className="w-full"
      style={
        progress.settings.themeMode === 'dark'
          ? undefined
          : { background: `linear-gradient(180deg, ${item.color}33 0%, #FFF9EC 55%)` }
      }
    >
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col gap-2 px-3 pb-4 safe-pt safe-pb sm:gap-3 sm:px-5 sm:pb-6 sm:[padding-bottom:max(1.5rem,env(safe-area-inset-bottom,0px))]! lg:px-8 xl:max-w-6xl">
        {/* ───── 頂部：返回與小熊 ───── */}
        <header className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={handleBack}
            aria-label="回到島上"
            className="btn-candy flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-4 border-white bg-[#FFD166] text-[#6B4A1E] sm:h-16 sm:w-16"
          >
            <ArrowLeft className="h-7 w-7 sm:h-9 sm:w-9" strokeWidth={3} />
          </button>
          <div className="min-w-0 flex-1 max-sm:[&_button]:size-12">
            <MascotCompanion
              character={isAlphabet ? 'owl' : 'bear'}
              mood={mood}
              size="sm"
              message={item.storyHint}
              onTap={handleStoryHint}
            />
          </div>
        </header>

        {/* ───── 新貼紙提示 ───── */}
        {newSticker && (
          <div className="animate-pop-in flex items-center justify-center gap-3 rounded-3xl border-4 border-[#FFD88A] bg-white px-4 py-3 text-lg font-extrabold text-[#E68A2E] shadow-lg sm:px-5 sm:text-xl">
            {!EMOJI_TO_UI_ICON[newSticker.emoji] && getExampleImageUrl(undefined, newSticker.emoji) ? (
              <ExampleVisual emoji={newSticker.emoji} alt="" shape="circle" sizeClass="h-9 w-9 sm:h-11 sm:w-11" className="animate-twinkle" />
            ) : (
              <UiIcon name={EMOJI_TO_UI_ICON[newSticker.emoji] ?? 'star'} className="animate-twinkle h-9 w-9 sm:h-11 sm:w-11" />
            )}
            <span>得到新貼紙「{newSticker.name}」！</span>
          </div>
        )}

        <div className="grid gap-2 sm:gap-3 lg:grid-cols-12 lg:items-start lg:gap-6">
          <div className="grid min-w-0 gap-2 sm:gap-3 lg:col-span-5">
            {/* ───── 大字發音卡 ───── */}
            <section className="storybook-card flex flex-col items-center gap-2 rounded-[2rem] p-2.5 sm:gap-3 sm:p-4">
              <div className="flex w-full items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onPrev?.();
                  }}
                  disabled={!onPrev}
                  aria-label="上一個"
                  className="btn-candy flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-4 border-white bg-white text-[#8A6A4F] disabled:pointer-events-none disabled:opacity-30 sm:h-16 sm:w-16"
                >
                  <ChevronLeft className="h-7 w-7 sm:h-10 sm:w-10" strokeWidth={3} />
                </button>

                <button
                  type="button"
                  onClick={handleSymbolTap}
                  aria-label={`點我唸 ${item.name}`}
                  className="btn-candy relative flex aspect-square w-full max-w-[min(33vw,20dvh)] flex-col items-center justify-center rounded-[2rem] border-[5px] border-white text-white sm:max-w-[min(31vw,24dvh,16rem)] sm:rounded-[2.5rem] sm:border-[6px]"
                  style={{ backgroundColor: item.color }}
                >
                  <span
                    key={`${displaySymbol}-${symbolTap}`}
                    className="animate-pop-in text-[clamp(3rem,13vw,4.5rem)] font-extrabold leading-none drop-shadow-[0_6px_0_rgba(0,0,0,0.15)] sm:text-[clamp(5rem,13dvh,8rem)]"
                  >
                    {displaySymbol}
                  </span>
                  <span className="absolute bottom-1 right-1 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-sm font-bold sm:bottom-3 sm:right-4 sm:px-3 sm:py-1 sm:text-base" style={{ color: item.color }}>
                    <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.8} />
                    點我
                  </span>
                  <ExampleVisual
                    word={item.examples[0]?.word}
                    emoji={item.emoji}
                    alt={item.name}
                    shape="circle"
                    sizeClass="h-12 w-12 sm:h-16 sm:w-16"
                    emojiClass="text-4xl sm:text-5xl"
                    className="animate-float-slow absolute -left-3 -top-3 shadow-md"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onNext?.();
                  }}
                  disabled={!onNext}
                  aria-label="下一個"
                  className="btn-candy flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-4 border-white bg-white text-[#8A6A4F] disabled:pointer-events-none disabled:opacity-30 sm:h-16 sm:w-16"
                >
                  <ChevronRight className="h-7 w-7 sm:h-10 sm:w-10" strokeWidth={3} />
                </button>
              </div>

              <p className="text-center text-lg font-extrabold sm:text-xl text-[#4A3728]">
                {item.name}
                {isNumbers && item.secondarySymbol && (
                  <span className="ml-3 text-[#8A6A4F]">（{item.secondarySymbol}）</span>
                )}
              </p>

              {/* 英文：大小寫切換與自然發音（全 26 字母統一單列不折行） */}
              {isAlphabet && (
                <div className="flex w-full flex-nowrap items-center justify-center gap-1.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => handleCase(false)}
                    aria-pressed={!showLower}
                    className={`btn-candy h-10 shrink-0 whitespace-nowrap rounded-full border-3 border-white px-2.5 text-sm font-extrabold sm:h-12 sm:border-4 sm:px-4 sm:text-xl ${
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
                    className={`btn-candy h-10 shrink-0 whitespace-nowrap rounded-full border-3 border-white px-2.5 text-sm font-extrabold sm:h-12 sm:border-4 sm:px-4 sm:text-xl ${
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
                      className="btn-candy flex h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-3 border-white bg-[#B388FF] px-2.5 text-sm font-extrabold text-white sm:h-12 sm:gap-2 sm:border-4 sm:px-4 sm:text-lg"
                    >
                      <UiIcon name="mouth" className="h-4 w-4 sm:h-6 sm:w-6" />
                      自然發音
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* ───── 數字：互動點一點數數板 ───── */}
            {isNumbers && countTotal > 0 && (
              <section className="storybook-card flex flex-col gap-1.5 rounded-[2rem] p-2 sm:gap-2 sm:p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-[#4A3728] sm:text-2xl">
                    <UiIcon name="wand" className="h-5 w-5 sm:h-7 sm:w-7" /> 點一點，數數看！
                    <span className="ml-1.5 text-base sm:ml-2 sm:text-xl" style={{ color: item.color }}>
                      {countedSoFar}/{countTotal}
                    </span>
                  </h2>
                  <button
                    type="button"
                    onClick={handleCountReset}
                    aria-label="重新數"
                    className="btn-candy flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-4 border-white bg-[#FFD166] px-3.5 text-sm font-bold text-[#6B4A1E] sm:h-14 sm:px-4 sm:text-lg"
                  >
                    <RotateCcw className="h-4 w-4 sm:h-6 sm:w-6" strokeWidth={2.8} />
                    再數一次
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                  {Array.from({ length: countTotal }, (_, i) => {
                    const mark = countMarks[i] ?? 0;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleCountTap(i)}
                        aria-label={mark > 0 ? `第 ${mark} 個` : '點我數數'}
                        className={`btn-candy relative flex h-10 items-center sm:h-12 justify-center rounded-2xl border-3 sm:rounded-3xl sm:border-4 ${
                          mark > 0 ? 'border-white' : 'border-dashed border-[#E9D5B8] bg-white'
                        }`}
                        style={mark > 0 ? { backgroundColor: `${item.color}55` } : undefined}
                      >
                        <ExampleVisual
                          emoji={item.emoji}
                          alt={item.name}
                          shape="rounded"
                          sizeClass="h-7 w-7 sm:h-9 sm:w-9"
                          emojiClass="text-2xl sm:text-3xl"
                          animKey={bounceStamps[i] ?? 0}
                          animatePop
                        />
                        {mark > 0 && (
                          <span
                            className="animate-pop-in absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-xs font-extrabold text-white shadow sm:-right-2 sm:-top-2 sm:h-10 sm:w-10 sm:border-4 sm:text-xl"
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
                  <p className="animate-pop-in text-center text-lg font-extrabold sm:text-xl" style={{ color: item.color }}>
                    <UiIcon name="party" className="h-5 w-5 sm:h-6 sm:w-6" /> 一共有 {countTotal} {item.countUnit ?? '個'}！
                  </p>
                )}
              </section>
            )}
          </div>
          <div className="grid min-w-0 gap-2 sm:gap-3 lg:col-span-7">
            {/* ───── 生活詞彙卡 ───── */}
            {item.examples.length > 0 && (
              <section className="flex flex-col gap-1.5 sm:gap-2">
                <h2 className="theme-surface-text text-base font-extrabold text-[#4A3728] sm:text-xl"><UiIcon name="rainbow" className="h-6 w-6 sm:h-7 sm:w-7" /> 生活裡的 {item.symbol}</h2>
                <div className="grid grid-cols-3 gap-1.5 sm:gap-3 lg:grid-cols-1">
                  {item.examples.slice(0, 3).map((ex, i) => (
                    <button
                      key={`${ex.word}-${i}`}
                      type="button"
                      onClick={() => handleExample(i)}
                      aria-label={`唸 ${ex.word}`}
                      className="storybook-card btn-candy flex min-w-0 flex-col items-center gap-1 rounded-2xl p-1.5 text-center sm:p-3 lg:flex-row lg:gap-4 lg:text-left"
                      style={tappedExample === i ? { borderColor: item.color } : undefined}
                    >
                      <ExampleVisual
                        word={ex.word}
                        emoji={ex.emoji}
                        sizeClass="h-10 w-10 sm:h-16 sm:w-16"
                        emojiClass="text-2xl sm:text-5xl"
                        animKey={tappedExample === i ? `tap-${exampleTap}` : 'idle'}
                        animatePop={tappedExample === i}
                      />
                      <span className="flex w-full min-w-0 flex-col leading-tight">
                        <span className="truncate text-sm font-extrabold text-[#4A3728] sm:text-xl">{ex.word}</span>
                        <span className="truncate text-xs font-bold text-[#8A6A4F] sm:text-base">{ex.subtext}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* ───── 聽繪本故事糖果大按鈕（有專屬繪本才顯示） ───── */}
            {onOpenStory && (
              <button
                type="button"
                onClick={handleOpenStory}
                className="btn-candy flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[2rem] border-4 border-white bg-gradient-to-r from-[#FFD166] via-[#FFB347] to-[#FF8C42] px-3 text-lg font-extrabold text-white sm:min-h-14 sm:gap-3 sm:px-6 sm:text-2xl"
              >
                <UiIcon name="book" className="animate-float-slow h-7 w-7 sm:h-10 sm:w-10" />
                <span className="shrink-0 whitespace-nowrap [text-shadow:0_2px_0_rgba(160,82,20,0.35)]">
                  聽『{item.symbol}』的繪本故事
                </span>
                <UiIcon name="star" className="animate-twinkle h-7 w-7 sm:h-10 sm:w-10" />
              </button>
            )}

            {/* ───── 去描紅大按鈕 ───── */}
            <button
              type="button"
              onClick={handleGoTrace}
              className="btn-candy flex min-h-11 sm:min-h-14 items-center justify-center gap-3 rounded-[2rem] border-4 border-white bg-gradient-to-r from-[#FF9FC8] to-[#FF7EB6] px-6 text-lg font-extrabold text-white sm:text-2xl"
            >
              <PencilLine className="h-6 w-6 sm:h-8 sm:w-8" strokeWidth={2.8} />
              去描紅寫寫看
              <UiIcon name="sparkle" className="animate-float-slow h-6 w-6 sm:h-8 sm:w-8" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LearnCard;
