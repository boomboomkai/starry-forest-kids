/**
 * 星星森林小樂園 — 詞彙配對小火車
 * 由 Claude 負責：看圖聽詞彙，選出開頭的注音或字母放進車廂，集滿 5 節小火車就出發！
 * 答錯時溫柔晃一晃並再唸一次，不扣分、不責備。
 */

import { ArrowLeft } from 'lucide-react';
import { UiIcon } from '../UiIcon';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ExampleWord, LearningItem } from '../../types/game';
import { soundEngine } from '../../audio/soundEngine';
import { speechEngine } from '../../engine/speechEngine';
import { useGameProgress } from '../../store/gameStore';
import { CelebrationOverlay } from '../animations/CelebrationOverlay';
import { MascotCompanion, type MascotMood } from '../animations/MascotCompanion';
import { ExampleVisual } from '../ExampleVisual';

interface MatchTrainGameProps {
  island: 'bopomofo' | 'alphabet';
  items: LearningItem[];
  onBack: () => void;
}

const ROUND_SIZE = 5;
const OPTION_COUNT = 3;
const CAR_COLORS = ['#FF8A80', '#FFB74D', '#FFD54F', '#81C784', '#64B5F6'];
const RIGHT_CHEERS = ['答對了！車廂接上囉！', '好棒！叮叮噹，上車！', '哇，你好會配對！'];
const WRONG_CHEERS = ['再聽一次，你一定找得到！', '差一點點，再試試看！', '沒關係，慢慢想喔！'];

function shuffle<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

interface Question {
  target: LearningItem;
  example: ExampleWord;
  options: LearningItem[];
}

/** 產生一輪 5 題：每題挑一個有範例詞彙的項目，加上 2 個不同的干擾選項 */
function buildRound(items: LearningItem[]): Question[] {
  const usable = items.filter((it) => it.examples.length > 0);
  if (usable.length === 0) return [];
  const targets: LearningItem[] = [];
  while (targets.length < ROUND_SIZE) {
    const batch = shuffle(usable).filter((it) => it.id !== targets[targets.length - 1]?.id);
    if (batch.length === 0) break;
    targets.push(...batch.slice(0, ROUND_SIZE - targets.length));
  }
  return targets.map((target) => {
    const distractors = shuffle(items.filter((it) => it.id !== target.id && it.symbol !== target.symbol)).slice(
      0,
      OPTION_COUNT - 1
    );
    return { target, example: pick(target.examples), options: shuffle([target, ...distractors]) };
  });
}

export function MatchTrainGame({ island, items, onBack }: MatchTrainGameProps) {
  const { progress, markApplied, addStars } = useGameProgress();
  const speechRate = progress.settings.speechRate;

  const [roundId, setRoundId] = useState(0);
  const questions = useMemo(() => buildRound(items), [items, roundId]);
  const [qIndex, setQIndex] = useState(0);
  const [cars, setCars] = useState<LearningItem[]>([]);
  const [locked, setLocked] = useState(false);
  const [wiggleId, setWiggleId] = useState<string | null>(null);
  const [mood, setMood] = useState<MascotMood>('idle');
  const [message, setMessage] = useState('看看圖片，它是哪一個開頭呢？');
  const [finished, setFinished] = useState(false);
  const [sticker, setSticker] = useState<{ emoji: string; name: string } | null>(null);
  const timers = useRef<number[]>([]);

  const question = questions[qIndex];
  const unitName = island === 'bopomofo' ? '注音' : '字母';

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      speechEngine.stop();
    },
    []
  );

  /** 朗讀範例詞彙與提問 */
  const speakQuestion = useCallback(() => {
    if (!question) return;
    speechEngine.speakSequence(
      [
        { text: question.example.speechText, lang: question.example.lang },
        { text: `是哪一個${unitName}開頭呢？`, lang: 'zh-TW' },
      ],
      speechRate
    );
  }, [question, unitName, speechRate]);

  useEffect(() => {
    if (!question || finished) return;
    const t = window.setTimeout(speakQuestion, 450);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qIndex, roundId]);

  const finishRound = (allCars: LearningItem[]) => {
    let unlocked: { emoji: string; name: string } | null = null;
    for (const id of Array.from(new Set(allCars.map((c) => c.id)))) {
      const r = markApplied(id);
      if (r.unlockedSticker && !unlocked) unlocked = r.unlockedSticker;
    }
    const r = addStars(3);
    if (r.unlockedSticker && !unlocked) unlocked = r.unlockedSticker;
    setSticker(unlocked);
    setFinished(true);
  };

  const choose = (option: LearningItem) => {
    if (!question || locked || finished) return;
    if (option.id === question.target.id) {
      setLocked(true);
      soundEngine.playStarCollect();
      const nextCars = [...cars, option];
      setCars(nextCars);
      setMood('happy');
      const cheer = pick(RIGHT_CHEERS);
      setMessage(cheer);
      speechEngine.speakSequence(
        [
          { text: option.speechText, lang: option.lang },
          { text: cheer, lang: 'zh-TW' },
        ],
        speechRate
      );
      timers.current.push(
        window.setTimeout(() => {
          setLocked(false);
          setMood('idle');
          if (nextCars.length >= questions.length) {
            finishRound(nextCars);
          } else {
            setMessage('下一節車廂要載什麼呢？');
            setQIndex((i) => i + 1);
          }
        }, 1700)
      );
    } else {
      soundEngine.playGentleOops();
      setWiggleId(option.id);
      timers.current.push(window.setTimeout(() => setWiggleId((w) => (w === option.id ? null : w)), 650));
      setMood('encourage');
      setMessage(pick(WRONG_CHEERS));
      // 先唸出點到的符號，再唸一次詞彙，幫助小朋友比較聲音
      speechEngine.speakSequence(
        [
          { text: option.speechText, lang: option.lang },
          { text: '再聽一次', lang: 'zh-TW' },
          { text: question.example.speechText, lang: question.example.lang },
        ],
        speechRate
      );
    }
  };

  const restart = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setCars([]);
    setQIndex(0);
    setLocked(false);
    setFinished(false);
    setSticker(null);
    setMood('idle');
    setMessage('看看圖片，它是哪一個開頭呢？');
    setRoundId((n) => n + 1);
  };

  const backButton = (
    <button
      type="button"
      onClick={() => {
        soundEngine.playClick();
        onBack();
      }}
      className="btn-candy min-h-12 shrink-0 whitespace-nowrap rounded-full bg-white px-3.5 text-base font-black text-[#6E5644] sm:min-h-16 sm:px-6 sm:text-xl"
      aria-label="回上一頁"
    >
      <ArrowLeft aria-hidden="true" className="inline-block size-[1em] align-middle" /> 回去
    </button>
  );

  if (!question) {
    return (
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col gap-2 px-3 pb-4 safe-pt safe-pb sm:gap-3 sm:px-5 sm:pb-6 sm:[padding-bottom:max(1.5rem,env(safe-area-inset-bottom,0px))]! lg:px-8 xl:max-w-6xl items-center justify-center text-center">
        <div className="text-7xl"><UiIcon name="train" className="size-18" /></div>
        <p className="text-2xl font-black text-[#6E5644]">小火車還在準備中，等一下再來玩喔！</p>
        {backButton}
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col gap-2 px-3 pb-4 safe-pt safe-pb sm:gap-3 sm:px-5 sm:pb-6 sm:[padding-bottom:max(1.5rem,env(safe-area-inset-bottom,0px))]! lg:px-8 xl:max-w-6xl">
      <header className="flex items-center justify-between gap-2 sm:gap-3">
        {backButton}
        <h1 className="truncate text-lg font-black text-[#4A3728] sm:text-3xl"><UiIcon name="train" className="size-[1em]" /> {unitName}配對小火車</h1>
        <div className="shrink-0 whitespace-nowrap rounded-full bg-white/90 px-3 py-1.5 text-base font-black text-[#6E5644] shadow sm:px-4 sm:py-2 sm:text-xl">
          {cars.length} / {questions.length}
        </div>
      </header>

      {/* 小火車：火車頭 + 5 節車廂 */}
      <div className="storybook-card overflow-x-auto rounded-[1.75rem] px-3 py-2.5 sm:rounded-[2rem] sm:px-4 sm:py-3">
        <div className={`flex items-end justify-center gap-1 sm:gap-2 md:gap-4 ${finished ? 'animate-float-slow' : ''}`} aria-label={`已接上 ${cars.length} 節車廂`}>
          <div className="text-4xl leading-none sm:text-[4.5rem]" aria-hidden="true"><UiIcon name="train" className="size-9 sm:size-18" /></div>
          {Array.from({ length: questions.length }).map((_, i) => {
            const car = cars[i];
            return (
              <div key={i} className="flex flex-col items-center">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border-3 text-2xl font-black sm:h-20 sm:w-20 sm:rounded-2xl sm:border-4 sm:text-4xl ${
                    car ? 'animate-pop-in border-white text-white shadow-md' : 'border-dashed border-[#E0CDB8] bg-white/70 text-[#D9C7B5]'
                  }`}
                  style={car ? { backgroundColor: CAR_COLORS[i % CAR_COLORS.length] } : undefined}
                >
                  {car ? car.symbol : '?'}
                </div>
                <div className="-mt-1 flex gap-3 text-xs sm:-mt-1.5 sm:gap-5 sm:text-lg" aria-hidden="true">
                  <span aria-hidden="true" className="inline-block h-3.5 w-3.5 rounded-full bg-[#4A3728] sm:h-5 sm:w-5" />
                  <span aria-hidden="true" className="inline-block h-3.5 w-3.5 rounded-full bg-[#4A3728] sm:h-5 sm:w-5" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-nowrap items-center justify-between gap-2 sm:gap-4">
        <div className="min-w-0 flex-1">
          <MascotCompanion character="bear" mood={mood} message={message} size="sm" onTap={speakQuestion} />
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            speakQuestion();
          }}
          className="btn-candy flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FFD166] px-3 text-sm font-black text-[#5D4037] sm:min-h-14 sm:gap-3 sm:px-6 sm:text-xl"
          aria-label="再聽一次"
        >
          <span className="text-2xl sm:text-4xl"><UiIcon name="speaker" className="size-6 sm:size-9" /></span> 再聽一次
        </button>
      </div>

      {/* 題目：範例詞彙卡 */}
      <main className="storybook-card flex flex-1 flex-col items-center justify-center gap-3 rounded-[2rem] p-3 sm:gap-5 sm:p-5 md:flex-row lg:gap-8">
        <button
          type="button"
          onClick={() => {
            soundEngine.playPop();
            speakQuestion();
          }}
          className="flex shrink-0 flex-col items-center gap-1 rounded-[1.75rem] bg-[#FFF8E1] px-4 py-2 transition-transform active:scale-95 sm:gap-2 sm:rounded-[2rem] sm:px-10 sm:py-5"
          aria-label={`聽聽看：${question.example.word}`}
        >
          <ExampleVisual
            word={question.example.word}
            emoji={question.example.emoji}
            sizeClass="h-20 w-20 sm:h-32 sm:w-32"
            emojiClass="text-[3.5rem] sm:text-[6rem]"
            animKey={`${roundId}-${qIndex}`}
            animatePop
          />
          <span className="text-3xl font-black text-[#4A3728] sm:text-4xl">{question.example.word}</span>
          <span className="text-lg font-bold text-[#A07856] sm:text-xl">{question.example.subtext}</span>
        </button>

        <div className="flex min-w-0 flex-col items-center gap-3 sm:gap-5">
          <p className="text-lg font-black text-[#6E5644] sm:text-2xl"><UiIcon name="wand" className="size-[1em]" /> 選一個{unitName}放進車廂</p>

          <div className="flex flex-wrap justify-center gap-3 sm:gap-5">
            {question.options.map((option, i) => (
              <button
                key={`${qIndex}-${option.id}`}
                type="button"
                onClick={() => choose(option)}
                disabled={locked}
                aria-label={`${unitName} ${option.symbol}`}
                className={`btn-candy flex h-20 w-20 flex-col items-center justify-center rounded-[1.75rem] text-white sm:h-28 sm:w-28 xl:h-36 xl:w-36 sm:rounded-[2rem] ${
                  wiggleId === option.id ? 'animate-mascot-wiggle' : ''
                }`}
                style={{ backgroundColor: option.color || CAR_COLORS[i % CAR_COLORS.length] }}
              >
                <span className="text-5xl font-black drop-shadow-[0_3px_0_rgba(0,0,0,0.15)] sm:text-7xl">{option.symbol}</span>
                {island === 'alphabet' && option.secondarySymbol && (
                  <span className="text-lg font-black text-white/90 sm:text-2xl">{option.secondarySymbol}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </main>

      <CelebrationOverlay
        visible={finished}
        title="小火車集滿 5 節，出發囉！"
        subtitle="嘟嘟～你配對得好棒！"
        starsEarned={3}
        stickerUnlocked={sticker}
        onReplay={restart}
        onClose={onBack}
      />
    </div>
  );
}

export default MatchTrainGame;
