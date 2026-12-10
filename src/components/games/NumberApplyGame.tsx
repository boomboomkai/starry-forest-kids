/**
 * 星星森林小樂園 — 數字概念大冒險
 * 由 Claude 負責：每輪 5 題由動態關卡生成器隨機產生，完整支援五種題型：
 * - count-feed：一顆一顆餵小動物，邊點邊數
 * - compare-more：左右籃子比多少
 * - simple-add：水果圖像加法（可點水果輔助計數）
 * - find-missing：小火車找缺少的車廂號碼
 * - count-select：點一點數一數，再選出正確數字
 * 答對大聲歡呼，答錯溫柔提示，絕不責備。
 */

import { ArrowLeft, Plus } from 'lucide-react';
import { UiIcon } from '../UiIcon';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { NumberChallenge } from '../../types/game';
import { soundEngine } from '../../audio/soundEngine';
import { speechEngine } from '../../engine/speechEngine';
import { generateDynamicNumberRound } from '../../engine/gameGenerator';
import { useGameProgress } from '../../store/gameStore';
import { CelebrationOverlay } from '../animations/CelebrationOverlay';
import { MascotCompanion, type MascotMood } from '../animations/MascotCompanion';
import { ExampleVisual } from '../ExampleVisual';

interface NumberApplyGameProps {
  challenges: NumberChallenge[];
  onBack: () => void;
}

const ROUND_SIZE = 5;

/** 中文數字（朗讀計數用） */
const ZH_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const zh = (n: number) => ZH_NUM[n] ?? String(n);

const ANIMALS: Record<NumberChallenge['animal'], { emoji: string; name: string }> = {
  bear: { emoji: '🐻', name: '小熊' },
  bunny: { emoji: '🐰', name: '小兔子' },
  fox: { emoji: '🦊', name: '小狐狸' },
  owl: { emoji: '🦉', name: '貓頭鷹' },
};

const RIGHT_CHEERS = ['答對了！你好聰明！', '哇！完全正確！', '太棒了，數得好清楚！', '好厲害，拍拍手！'];

const TYPE_LABEL = {
  'count-feed': <><UiIcon name="plate" className="size-[1em]" /> 數一數餵食</>,
  'compare-more': <><UiIcon name="basket" className="size-[1em]" /> 比一比多少</>,
  'simple-add': <><Plus aria-hidden="true" className="inline-block size-[1em] align-middle" /> 合起來有幾個</>,
  'find-missing': <><UiIcon name="train" className="size-[1em]" /> 小火車找號碼</>,
  'count-select': <><UiIcon name="blocks" className="size-[1em]" /> 數一數有幾個</>,
};

/** 近期題目簽章最多保留筆數（避免下一輪重複出題） */
const RECENT_LIMIT = 10;

function shuffle<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

/** 是否為 1~4 的入門題 */
const isEasy = (c: NumberChallenge) =>
  c.targetNumber <= 4 && (c.leftCount ?? 0) <= 4 && (c.rightCount ?? 0) <= 4;

/** 挑出一輪題目：先從 1~4 題中盡量涵蓋不同題型，不足再用進階題補滿 */
function pickRound(all: NumberChallenge[]): NumberChallenge[] {
  const easy = shuffle(all.filter(isEasy));
  const hard = shuffle(all.filter((c) => !isEasy(c)));
  const chosen: NumberChallenge[] = [];
  const types = new Set<string>();
  for (const c of easy) {
    if (chosen.length >= ROUND_SIZE) break;
    if (!types.has(c.type)) {
      types.add(c.type);
      chosen.push(c);
    }
  }
  for (const c of [...easy, ...hard]) {
    if (chosen.length >= ROUND_SIZE) break;
    if (!chosen.includes(c)) chosen.push(c);
  }
  return shuffle(chosen);
}

/** 產生一輪題目：優先使用動態生成器，萬一產生失敗再退回既有題庫挑題 */
function buildRound(all: NumberChallenge[], recent: ReadonlySet<string>): { round: NumberChallenge[]; signatures: string[] } {
  const { challenges, signatures } = generateDynamicNumberRound(recent, ROUND_SIZE);
  if (challenges.length > 0) return { round: challenges, signatures };
  return { round: pickRound(all), signatures: [] };
}

// ───────── 共用小元件 ─────────

interface ChallengeProps {
  challenge: NumberChallenge;
  solved: boolean;
  onCorrect: () => void;
  onWrong: (hint: string) => void;
  speak: (text: string) => void;
}

/** 超大數字選項按鈕列 */
function NumberOptions({
  options,
  disabled,
  onPick,
}: {
  options: number[];
  disabled: boolean;
  onPick: (n: number) => void;
}) {
  const [wiggle, setWiggle] = useState<number | null>(null);
  return (
    <div className="flex flex-wrap justify-center gap-2.5 sm:gap-4">
      {options.map((n, i) => (
        <button
          key={`${n}-${i}`}
          type="button"
          disabled={disabled}
          onClick={() => {
            setWiggle(n);
            window.setTimeout(() => setWiggle((w) => (w === n ? null : w)), 600);
            onPick(n);
          }}
          className={`btn-candy flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-3xl font-black text-white disabled:opacity-60 sm:h-24 sm:w-24 sm:rounded-3xl sm:text-5xl ${
            wiggle === n && !disabled ? 'animate-mascot-wiggle' : ''
          }`}
          style={{ backgroundColor: ['#FF8A80', '#FFB74D', '#4FC3F7', '#81C784', '#BA68C8'][i % 5] }}
          aria-label={`答案 ${n}`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

// ───────── 題型一：數數餵食 ─────────

function CountFeed({ challenge, solved, onCorrect, onWrong, speak }: ChallengeProps) {
  const animal = ANIMALS[challenge.animal];
  const target = challenge.targetNumber;
  const trayTotal = Math.min(10, Math.max(target + 2, ...challenge.options));
  const [fed, setFed] = useState(0);

  const feedOne = () => {
    if (solved || fed >= trayTotal) return;
    const next = fed + 1;
    setFed(next);
    soundEngine.playStrokeStep(next - 1);
    speak(zh(next));
  };

  const takeBack = () => {
    if (solved || fed === 0) return;
    soundEngine.playClick();
    const nextFed = fed - 1;
    setFed(nextFed);
    speechEngine.speakSequence(
      [
        { text: '拿回來一個', lang: 'zh-TW' },
        ...(nextFed > 0 ? [{ text: zh(nextFed), lang: 'zh-TW' as const }] : []),
      ],
      0.8
    );
  };

  const check = () => {
    if (solved) return;
    if (fed === target) onCorrect();
    else if (fed < target) onWrong('還不夠喔，再多餵幾個吧！');
    else onWrong('太多囉，點一下盤子拿回來一些吧！');
  };

  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center gap-3 sm:gap-6">
      {/* 小動物與盤子：手機也強制並排，避免換行多佔高度 */}
      <div className="flex w-full items-center justify-center gap-3 sm:gap-6">
        <div className={`shrink-0 leading-none ${solved ? 'animate-mascot-bounce' : 'animate-float-slow'}`} aria-hidden="true">
          <ExampleVisual emoji={animal.emoji} shape="circle" sizeClass="h-16 w-16 sm:h-24 sm:w-24" emojiClass="text-5xl sm:text-7xl" />
        </div>
        <div className="flex min-h-[5.25rem] min-w-0 max-w-md flex-1 flex-wrap items-center justify-center gap-1.5 rounded-3xl border-4 border-dashed border-[#FFCC80] bg-white/90 px-3 py-2 sm:min-h-32 sm:gap-2 sm:rounded-full sm:px-6 sm:py-4">
          {fed === 0 && <span className="text-base font-bold text-[#BCA58E] sm:text-xl">空盤子 <UiIcon name="plate" className="size-[1em]" /></span>}
          {Array.from({ length: fed }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={takeBack}
              disabled={solved}
              className="animate-pop-in relative flex h-11 w-11 items-center justify-center text-4xl sm:h-16 sm:w-16 sm:text-5xl"
              aria-label="拿回來一個"
            >
              <ExampleVisual emoji={challenge.emoji} shape="rounded" sizeClass="h-10 w-10 sm:h-14 sm:w-14" emojiClass="text-4xl sm:text-5xl" />
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF7043] text-xs font-black text-white sm:h-7 sm:w-7 sm:text-sm">
                {i + 1}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 水果籃：手機使用精巧間距與按鈕尺寸 */}
      <div className="flex max-w-2xl flex-wrap justify-center gap-2 rounded-2xl bg-[#FFF3E0] p-2.5 sm:gap-3 sm:rounded-[2rem] sm:p-4">
        {Array.from({ length: trayTotal - fed }).map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={feedOne}
            disabled={solved}
            className="btn-candy flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-4xl sm:h-16 sm:w-16 sm:rounded-3xl sm:text-5xl"
            aria-label={`餵一個${challenge.emoji}`}
          >
            <ExampleVisual emoji={challenge.emoji} shape="rounded" sizeClass="h-10 w-10 sm:h-16 sm:w-16" emojiClass="text-4xl sm:text-5xl" />
          </button>
        ))}
      </div>

      {/* 底部橫列：計數與送出按鈕合併在同一列 */}
      <div className="flex w-full items-center justify-between gap-3 sm:justify-center sm:gap-6">
        <div className="whitespace-nowrap text-xl font-black text-[#4A3728] sm:text-3xl" aria-live="polite">
          餵了 <span className="text-3xl text-[#FF7043] sm:text-5xl">{fed}</span> 個
        </div>
        <button
          type="button"
          onClick={check}
          disabled={solved || fed === 0}
          className="btn-candy min-h-12 shrink-0 whitespace-nowrap rounded-full bg-[#6BCB77] px-6 text-lg font-black text-white disabled:opacity-50 sm:min-h-16 sm:px-10 sm:text-2xl"
        >
          <UiIcon name="plate" className="size-[1em]" /> 餵好了！
        </button>
      </div>
    </div>
  );
}

// ───────── 題型二：比多少 ─────────

function CompareMore({ challenge, solved, onCorrect, onWrong, speak }: ChallengeProps) {
  const left = challenge.leftCount ?? 0;
  const right = challenge.rightCount ?? 0;
  const [showCount, setShowCount] = useState(false);
  const [chosen, setChosen] = useState<'left' | 'right' | null>(null);

  const choose = (side: 'left' | 'right') => {
    if (solved) return;
    setChosen(side);
    const count = side === 'left' ? left : right;
    if (count === challenge.targetNumber) {
      setShowCount(true);
      onCorrect();
    } else {
      setShowCount(true);
      onWrong('我們再一起數數看，哪一邊比較多呢？');
    }
  };

  const basket = (side: 'left' | 'right', count: number) => {
    const isAnswer = solved && count === challenge.targetNumber;
    return (
      <button
        type="button"
        onClick={() => choose(side)}
        disabled={solved}
        aria-label={side === 'left' ? '左邊的籃子' : '右邊的籃子'}
        className={`btn-candy flex min-h-36 w-full max-w-xs flex-col items-center justify-end gap-2 rounded-[1.75rem] border-4 bg-white/90 p-3 sm:min-h-52 sm:gap-3 sm:rounded-[2.5rem] sm:p-5 ${
          isAnswer ? 'border-[#6BCB77] ring-4 ring-[#6BCB77]/50' : chosen === side && !solved ? 'animate-mascot-wiggle border-[#FFB74D]' : 'border-[#FFE0B2]'
        }`}
      >
        <div className="flex flex-wrap items-end justify-center gap-1">
          {Array.from({ length: count }).map((_, i) => (
            <ExampleVisual key={i} emoji={challenge.emoji} shape="circle" sizeClass="h-9 w-9 sm:h-14 sm:w-14" emojiClass="text-3xl sm:text-5xl" />
          ))}
        </div>
        <div className="text-5xl leading-none sm:text-7xl" aria-hidden="true"><UiIcon name="basket" className="size-12 sm:size-18" /></div>
        {showCount && <div className="animate-pop-in text-2xl font-black text-[#FF7043] sm:text-4xl">{count} 個</div>}
      </button>
    );
  };

  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center gap-3 sm:gap-6">
      <div className="grid w-full grid-cols-2 place-items-center gap-3 sm:gap-10">
        {basket('left', left)}
        {basket('right', right)}
      </div>
      {!showCount && (
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setShowCount(true);
            speechEngine.speakSequence(
              [
                { text: '左邊有', lang: 'zh-TW' },
                { text: zh(left), lang: 'zh-TW' },
                { text: '個', lang: 'zh-TW' },
                { text: '右邊有', lang: 'zh-TW' },
                { text: zh(right), lang: 'zh-TW' },
                { text: '個', lang: 'zh-TW' },
              ],
              0.8
            );
          }}
          className="btn-candy min-h-12 rounded-full bg-[#FFE082] px-6 text-lg font-black text-[#5D4037] sm:min-h-16 sm:px-8 sm:text-2xl"
        >
          <UiIcon name="blocks" className="size-[1em]" /> 幫我數一數
        </button>
      )}
    </div>
  );
}

// ───────── 題型三：圖像加法 ─────────

function SimpleAdd({ challenge, solved, onCorrect, onWrong, speak }: ChallengeProps) {
  const left = challenge.leftCount ?? 0;
  const right = challenge.rightCount ?? 0;
  /** 每顆水果被點到時的計數順序（0 表示還沒數） */
  const [marks, setMarks] = useState<number[]>(() => Array(left + right).fill(0));
  const counted = marks.filter((m) => m > 0).length;

  const tapFruit = (idx: number) => {
    if (marks[idx] > 0) return;
    const n = counted + 1;
    setMarks((prev) => prev.map((m, i) => (i === idx ? n : m)));
    soundEngine.playStrokeStep(n - 1);
    speak(zh(n));
  };

  const resetCount = () => {
    soundEngine.playClick();
    setMarks(Array(left + right).fill(0));
  };

  const pickAnswer = (n: number) => {
    if (solved) return;
    if (n === challenge.targetNumber) onCorrect();
    else onWrong('再數一次看看，點一下水果一個一個數喔！');
  };

  const fruit = (idx: number) => (
    <button
      key={idx}
      type="button"
      onClick={() => tapFruit(idx)}
      className={`relative flex h-14 w-14 items-center justify-center rounded-2xl text-3xl transition-transform active:scale-90 sm:h-16 sm:w-16 sm:rounded-3xl sm:text-5xl ${
        marks[idx] > 0 ? 'bg-[#FFF3C4]' : 'bg-white'
      } shadow-md`}
      aria-label={marks[idx] > 0 ? `第 ${marks[idx]} 個` : `數一數這個${challenge.emoji}`}
    >
      <ExampleVisual emoji={challenge.emoji} shape="rounded" sizeClass="h-11 w-11 sm:h-16 sm:w-16" emojiClass="text-3xl sm:text-5xl" />
      {marks[idx] > 0 && (
        <span className="animate-pop-in absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#4D96FF] text-xs font-black text-white sm:-right-2 sm:-top-2 sm:h-8 sm:w-8 sm:text-base">
          {marks[idx]}
        </span>
      )}
    </button>
  );

  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center gap-3 sm:gap-6">
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-5">
        <div className="flex max-w-[11rem] flex-wrap justify-center gap-1.5 rounded-[1.5rem] bg-[#FFEBEE]/80 p-2.5 sm:max-w-[14rem] sm:gap-2 sm:rounded-[2rem] sm:p-3">
          {Array.from({ length: left }).map((_, i) => fruit(i))}
        </div>
        <span className="text-4xl font-black text-[#FF7043] sm:text-6xl">＋</span>
        <div className="flex max-w-[11rem] flex-wrap justify-center gap-1.5 rounded-[1.5rem] bg-[#E3F2FD]/80 p-2.5 sm:max-w-[14rem] sm:gap-2 sm:rounded-[2rem] sm:p-3">
          {Array.from({ length: right }).map((_, i) => fruit(left + i))}
        </div>
        <span className="text-4xl font-black text-[#FF7043] sm:text-6xl">＝</span>
        <span
          className={`flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-dashed text-4xl font-black sm:h-24 sm:w-24 sm:rounded-3xl sm:text-6xl ${
            solved ? 'animate-pop-in border-[#6BCB77] bg-[#E8F5E9] text-[#2E7D32]' : 'border-[#FFB74D] bg-white text-[#FFB74D]'
          }`}
        >
          {solved ? challenge.targetNumber : '?'}
        </span>
      </div>

      <div className="flex min-h-11 items-center gap-3 sm:min-h-14 sm:gap-4">
        <span className="whitespace-nowrap text-lg font-black text-[#6E5644] sm:text-2xl" aria-live="polite">
          <UiIcon name="wand" className="size-[1em]" /> 點水果數一數：<span className="text-3xl text-[#4D96FF] sm:text-4xl">{counted}</span>
        </span>
        {counted > 0 && (
          <button
            type="button"
            onClick={resetCount}
            className="btn-candy min-h-11 shrink-0 whitespace-nowrap rounded-full bg-[#FFE0E0] px-4 text-base font-black text-[#C62828] sm:min-h-14 sm:px-5 sm:text-lg"
          >
            <UiIcon name="replay" className="size-[1em]" /> 重新數
          </button>
        )}
      </div>

      <NumberOptions options={challenge.options} disabled={solved} onPick={pickAnswer} />
    </div>
  );
}

// ───────── 題型四：小火車找號碼 ─────────

function FindMissing({ challenge, solved, onCorrect, onWrong }: ChallengeProps) {
  const left = challenge.leftCount ?? challenge.targetNumber - 1;
  const right = challenge.rightCount ?? challenge.targetNumber + 1;

  const pickAnswer = (n: number) => {
    if (solved) return;
    if (n === challenge.targetNumber) onCorrect();
    else onWrong('沒關係，跟著小火車再數一次看看！');
  };

  const car = (content: number | null, highlight = false) => (
    <div className="flex flex-col items-center">
      <div
        className={`flex h-16 w-16 items-center justify-center rounded-2xl border-4 text-3xl font-black shadow-md sm:h-28 sm:w-28 sm:text-5xl ${
          content === null
            ? 'border-dashed border-[#FFB74D] bg-white text-[#FFB74D]'
            : highlight
              ? 'animate-pop-in border-[#6BCB77] bg-[#E8F5E9] text-[#2E7D32]'
              : 'border-[#90CAF9] bg-[#E3F2FD] text-[#1565C0]'
        }`}
      >
        {content === null ? '?' : content}
      </div>
      <div className="-mt-1.5 flex gap-4 text-base sm:-mt-2 sm:gap-6 sm:text-2xl" aria-hidden="true">
        <span aria-hidden="true" className="inline-block h-3.5 w-3.5 rounded-full bg-[#4A3728] sm:h-5 sm:w-5" />
        <span aria-hidden="true" className="inline-block h-3.5 w-3.5 rounded-full bg-[#4A3728] sm:h-5 sm:w-5" />
      </div>
    </div>
  );

  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center gap-4 sm:gap-8">
      <div
        className={`flex max-w-full items-end gap-1.5 overflow-x-auto px-2 pb-2 sm:gap-3 ${solved ? 'animate-float-slow' : ''}`}
        aria-label={`小火車：${left}、缺少的車廂、${right}`}
      >
        <div className="text-5xl leading-none sm:text-[6rem]" aria-hidden="true"><UiIcon name="train" className="size-12 sm:size-24" /></div>
        {car(left)}
        {car(solved ? challenge.targetNumber : null, solved)}
        {car(right)}
      </div>
      <NumberOptions options={challenge.options} disabled={solved} onPick={pickAnswer} />
    </div>
  );
}

// ───────── 題型五：數一數有幾個 ─────────

function CountSelect({ challenge, solved, onCorrect, onWrong, speak }: ChallengeProps) {
  const total = challenge.targetNumber;
  /** 每個物品被點到時的計數順序（0 表示還沒數） */
  const [marks, setMarks] = useState<number[]>(() => Array(total).fill(0));
  const counted = marks.filter((m) => m > 0).length;

  const tapItem = (idx: number) => {
    if (marks[idx] > 0) return;
    const n = counted + 1;
    setMarks((prev) => prev.map((m, i) => (i === idx ? n : m)));
    soundEngine.playStrokeStep(n - 1);
    speak(zh(n));
  };

  const resetCount = () => {
    soundEngine.playClick();
    setMarks(Array(total).fill(0));
  };

  const pickAnswer = (n: number) => {
    if (solved) return;
    if (n === total) onCorrect();
    else onWrong('再數一次看看，點一下每一個，一個一個數喔！');
  };

  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center gap-3 sm:gap-6">
      {/* 可點擊計數的水彩物品區 */}
      <div className="flex max-w-2xl flex-wrap justify-center gap-2 rounded-2xl bg-[#FFF3E0] p-2.5 sm:gap-3 sm:rounded-[2rem] sm:p-4">
        {marks.map((mark, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => tapItem(idx)}
            className={`relative flex h-14 w-14 items-center justify-center rounded-2xl shadow-md transition-transform active:scale-90 sm:h-20 sm:w-20 sm:rounded-3xl ${
              mark > 0 ? 'bg-[#FFF3C4]' : 'bg-white'
            }`}
            aria-label={mark > 0 ? `第 ${mark} 個` : '數一數這一個'}
          >
            <ExampleVisual emoji={challenge.emoji} shape="rounded" sizeClass="h-11 w-11 sm:h-16 sm:w-16" emojiClass="text-3xl sm:text-5xl" />
            {mark > 0 && (
              <span className="animate-pop-in absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#4D96FF] text-xs font-black text-white sm:-right-2 sm:-top-2 sm:h-8 sm:w-8 sm:text-base">
                {mark}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex min-h-11 items-center gap-3 sm:min-h-14 sm:gap-4">
        <span className="whitespace-nowrap text-lg font-black text-[#6E5644] sm:text-2xl" aria-live="polite">
          <UiIcon name="wand" className="size-[1em]" /> 數到了：<span className="text-3xl text-[#4D96FF] sm:text-4xl">{counted}</span>
        </span>
        {counted > 0 && (
          <button
            type="button"
            onClick={resetCount}
            className="btn-candy min-h-11 shrink-0 whitespace-nowrap rounded-full bg-[#FFE0E0] px-4 text-base font-black text-[#C62828] sm:min-h-14 sm:px-5 sm:text-lg"
          >
            <UiIcon name="replay" className="size-[1em]" /> 重新數
          </button>
        )}
      </div>

      <NumberOptions options={challenge.options} disabled={solved} onPick={pickAnswer} />
    </div>
  );
}

// ───────── 主遊戲 ─────────

export function NumberApplyGame({ challenges, onBack }: NumberApplyGameProps) {
  const { progress, markApplied, addStars } = useGameProgress();
  const speechRate = progress.settings.speechRate;

  /** 近期出過的題目簽章（最多 RECENT_LIMIT 筆），傳給生成器避免重複 */
  const recentRef = useRef<Set<string>>(new Set());
  /** 本輪題目簽章，restart 時併入 recentRef */
  const roundSigsRef = useRef<string[]>([]);
  const [round, setRound] = useState(() => {
    const built = buildRound(challenges, recentRef.current);
    roundSigsRef.current = built.signatures;
    return built.round;
  });
  const [qIndex, setQIndex] = useState(0);
  const [solved, setSolved] = useState(false);
  const [mood, setMood] = useState<MascotMood>('idle');
  const [message, setMessage] = useState('一起來玩數字大冒險吧！');
  const [finished, setFinished] = useState(false);
  const [sticker, setSticker] = useState<{ emoji: string; name: string } | null>(null);
  const [roundId, setRoundId] = useState(0);
  const firstSticker = useRef<{ emoji: string; name: string } | null>(null);
  const timers = useRef<number[]>([]);

  const challenge = round[qIndex];

  const speak = useCallback((text: string) => speechEngine.speak(text, 'zh-TW', speechRate), [speechRate]);

  /** 朗讀題目：有預錄短句組合時依序播放，否則朗讀整句 */
  const speakPrompt = useCallback(
    (c: NumberChallenge) => {
      if (c.speechParts && c.speechParts.length > 0) {
        speechEngine.speakSequence(
          c.speechParts.map((text) => ({ text, lang: 'zh-TW' as const })),
          speechRate
        );
      } else {
        speak(c.speechPrompt);
      }
    },
    [speak, speechRate]
  );

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      speechEngine.stop();
    },
    []
  );

  // 換題時朗讀題目
  useEffect(() => {
    if (!challenge || finished) return;
    setMessage(challenge.prompt);
    const t = window.setTimeout(() => speakPrompt(challenge), 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qIndex, roundId]);

  const handleCorrect = () => {
    if (!challenge || solved) return;
    setSolved(true);
    setMood('happy');
    soundEngine.playStarCollect();
    const cheer = pick(RIGHT_CHEERS);
    setMessage(cheer);
    speak(cheer);
    const r = markApplied(challenge.id);
    if (r.unlockedSticker && !firstSticker.current) firstSticker.current = r.unlockedSticker;

    timers.current.push(
      window.setTimeout(() => {
        setMood('idle');
        if (qIndex + 1 >= round.length) {
          const s = addStars(3);
          if (s.unlockedSticker && !firstSticker.current) firstSticker.current = s.unlockedSticker;
          setSticker(firstSticker.current);
          setFinished(true);
        } else {
          setSolved(false);
          setQIndex((i) => i + 1);
        }
      }, 1800)
    );
  };

  const handleWrong = (hint: string) => {
    soundEngine.playGentleOops();
    setMood('encourage');
    setMessage(hint);
    speak(hint);
  };

  const restart = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    firstSticker.current = null;
    // 將上一輪簽章放在最前面，只保留最近 RECENT_LIMIT 筆
    recentRef.current = new Set([...roundSigsRef.current, ...recentRef.current].slice(0, RECENT_LIMIT));
    const built = buildRound(challenges, recentRef.current);
    roundSigsRef.current = built.signatures;
    setRound(built.round);
    setQIndex(0);
    setSolved(false);
    setFinished(false);
    setSticker(null);
    setMood('idle');
    setRoundId((n) => n + 1);
  };

  const backButton = (
    <button
      type="button"
      onClick={() => {
        soundEngine.playClick();
        onBack();
      }}
      className="btn-candy min-h-10 shrink-0 whitespace-nowrap rounded-full bg-white px-3 text-sm font-black text-[#6E5644] sm:min-h-14 sm:px-6 sm:text-xl"
      aria-label="回上一頁"
    >
      <ArrowLeft aria-hidden="true" className="inline-block size-[1em] align-middle" /> 回去
    </button>
  );

  if (!challenge) {
    return (
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col gap-2 px-3 pb-4 safe-pt safe-pb sm:gap-3 sm:px-5 sm:pb-6 sm:[padding-bottom:max(1.5rem,env(safe-area-inset-bottom,0px))]! lg:px-8 xl:max-w-6xl items-center justify-center text-center">
        <div className="text-7xl"><UiIcon name="blocks" className="size-18" /></div>
        <p className="text-2xl font-black text-[#6E5644]">數字冒險還在準備中，等一下再來玩喔！</p>
        {backButton}
      </div>
    );
  }

  const props: ChallengeProps = { challenge, solved, onCorrect: handleCorrect, onWrong: handleWrong, speak };
  const key = `${roundId}-${qIndex}-${challenge.id}`;

  return (
    // 手機以 100dvh 為基準並採緊湊間距，讓整頁資訊不需捲動即可完整呈現
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col gap-2 px-3 pb-4 safe-pt safe-pb sm:gap-3 sm:px-5 sm:pb-6 sm:[padding-bottom:max(1.5rem,env(safe-area-inset-bottom,0px))]! lg:px-8 xl:max-w-6xl">
      {/* 頂部導覽列：維持單列不換行 */}
      <header className="flex items-center justify-between gap-2 sm:gap-3">
        {backButton}
        <h1 className="min-w-0 truncate text-base font-black text-[#4A3728] sm:text-3xl"><UiIcon name="blocks" className="size-[1em]" /> 數字大冒險</h1>
        <div className="flex min-h-10 shrink-0 items-center gap-0.5 rounded-full bg-white/90 px-3 text-sm shadow sm:min-h-14 sm:gap-1 sm:px-6 sm:text-xl" aria-label={`第 ${qIndex + 1} 題，共 ${round.length} 題`}>
          {round.map((_, i) => (
            <span key={i} className={`${i < qIndex || (i === qIndex && solved) ? '' : 'opacity-25 grayscale'}`}>
              <UiIcon name="star" className="size-[1em]" />
            </span>
          ))}
        </div>
      </header>

      {/* 小幫手提示與「再聽一次」：手機放在同一橫列，不換行 */}
      <div className="flex flex-nowrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <MascotCompanion
            character={challenge.animal === 'owl' ? 'owl' : 'bear'}
            mood={mood}
            message={message}
            size="sm"
            onTap={() => speakPrompt(challenge)}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            speakPrompt(challenge);
          }}
          className="btn-candy flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FFD166] px-3.5 text-sm font-black text-[#5D4037] sm:min-h-16 sm:gap-3 sm:px-7 sm:text-xl"
          aria-label="再聽一次題目"
        >
          <span className="text-xl sm:text-3xl"><UiIcon name="speaker" className="size-5 sm:size-8" /></span> 再聽一次
        </button>
      </div>

      {/* 主卡片：撐滿剩餘高度，題目在上、互動區在下方均勻分布 */}
      <main className="storybook-card flex flex-1 flex-col justify-center gap-2 rounded-[2rem] p-3 sm:gap-4 sm:rounded-[2.5rem] sm:p-5">
        <div className="text-center">
          <span className="rounded-full bg-[#FFF3C4] px-3 py-0.5 text-xs font-black text-[#C97A00] sm:px-4 sm:py-1 sm:text-base">{TYPE_LABEL[challenge.type]}</span>
          <h2 className="mt-1.5 text-lg font-black text-[#4A3728] sm:mt-2 sm:text-3xl">{challenge.prompt}</h2>
        </div>

        {challenge.type === 'count-feed' && <CountFeed key={key} {...props} />}
        {challenge.type === 'compare-more' && <CompareMore key={key} {...props} />}
        {challenge.type === 'simple-add' && <SimpleAdd key={key} {...props} />}
        {challenge.type === 'find-missing' && <FindMissing key={key} {...props} />}
        {challenge.type === 'count-select' && <CountSelect key={key} {...props} />}
      </main>

      <CelebrationOverlay
        visible={finished}
        title="數字大冒險成功！"
        subtitle="你會數數、會比較，還會加法，真厲害！"
        starsEarned={3}
        stickerUnlocked={sticker}
        onReplay={restart}
        onClose={onBack}
      />
    </div>
  );
}

export default NumberApplyGame;
