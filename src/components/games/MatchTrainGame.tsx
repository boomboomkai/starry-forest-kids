/**
 * 星星森林小樂園 — 詞彙配對小火車
 * 由 Claude 負責：每輪 5 題由動態關卡生成器隨機產生，雙向配對：
 * - symbol-to-word：看符號，選出以它開頭的水彩圖片
 * - word-to-symbol：看水彩圖片，選出開頭的注音或字母
 * 集滿 5 節小火車就出發！答錯時溫柔晃一晃並再唸一次，不扣分、不責備（並記入錯題複習）。
 */

import { ArrowLeft } from 'lucide-react';
import { UiIcon } from '../UiIcon';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ExampleWord, LearningItem } from '../../types/game';
import { soundEngine } from '../../audio/soundEngine';
import { speechEngine } from '../../engine/speechEngine';
import { generateDynamicTrainRound } from '../../engine/gameGenerator';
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
const CAR_COLORS = ['#FF8A80', '#FFB74D', '#FFD54F', '#81C784', '#64B5F6'];
const RIGHT_CHEERS = ['答對了！車廂接上囉！', '好棒！叮叮噹，上車！', '哇，你好會配對！'];
const WRONG_CHEERS = ['再聽一次，你一定找得到！', '差一點點，再試試看！', '沒關係，慢慢想喔！'];

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

interface TrainOption {
  item: LearningItem;
  example: ExampleWord;
}

interface Question {
  target: LearningItem;
  direction: 'symbol-to-word' | 'word-to-symbol';
  example: ExampleWord;
  options: TrainOption[];
}

/** 以動態生成器產生一輪雙向題目，並展開每個選項對應的水彩例詞 */
function buildRound(items: LearningItem[], recentIds: ReadonlySet<string>): Question[] {
  return generateDynamicTrainRound(items, recentIds, ROUND_SIZE).map((q) => ({
    target: q.target,
    direction: q.direction,
    example: q.target.examples[q.exampleIndex] ?? q.target.examples[0],
    options: q.choices.map((c) => ({ item: c.item, example: c.item.examples[c.exampleIndex] ?? c.item.examples[0] })),
  }));
}

export function MatchTrainGame({ island, items, onBack }: MatchTrainGameProps) {
  const { progress, markApplied, addStars, recordMistake, resolveMistake } = useGameProgress();
  const speechRate = progress.settings.speechRate;

  /** 上一輪出過的目標 id，傳給生成器避免連續重複 */
  const recentIdsRef = useRef<Set<string>>(new Set());
  const [roundId, setRoundId] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const questions = useMemo(() => buildRound(items, recentIdsRef.current), [items, roundId]);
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
  /** 是否為「看圖找符號」方向 */
  const wordToSymbol = question?.direction === 'word-to-symbol';

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      speechEngine.stop();
    },
    []
  );

  /**
   * 朗讀提問：
   * - word-to-symbol：「看一看這張圖，找出對的符號車廂！」＋例詞
   * - symbol-to-word：「請找出」＋符號發音
   */
  const speakQuestion = useCallback(() => {
    if (!question) return;
    if (question.direction === 'word-to-symbol') {
      speechEngine.speakSequence(
        [
          { text: '看一看這張圖，找出對的符號車廂！', lang: 'zh-TW' },
          { text: question.example.speechText, lang: question.example.lang },
        ],
        speechRate
      );
    } else {
      speechEngine.speakSequence(
        [
          { text: '請找出', lang: 'zh-TW' },
          { text: question.target.speechText, lang: question.target.lang },
        ],
        speechRate
      );
    }
  }, [question, speechRate]);

  // 每換一題：依方向更新提示訊息並自動朗讀
  useEffect(() => {
    if (!question || finished) return;
    setMessage(
      question.direction === 'word-to-symbol'
        ? '看一看這張圖，找出對的符號車廂！'
        : `哪一張圖是「${question.target.symbol}」開頭的呢？`
    );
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

  const choose = ({ item: option, example: optionExample }: TrainOption) => {
    if (!question || locked || finished) return;
    const isWordToSymbol = question.direction === 'word-to-symbol';
    if (option.id === question.target.id) {
      setLocked(true);
      resolveMistake(question.target.id);
      soundEngine.playStarCollect();
      const nextCars = [...cars, option];
      setCars(nextCars);
      setMood('happy');
      const cheer = pick(RIGHT_CHEERS);
      setMessage(cheer);
      // 看圖找符號唸出符號；看符號找圖唸出例詞
      speechEngine.speakSequence(
        [
          isWordToSymbol
            ? { text: option.speechText, lang: option.lang }
            : { text: optionExample.speechText, lang: optionExample.lang },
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
      recordMistake(question.target.id);
      setWiggleId(option.id);
      timers.current.push(window.setTimeout(() => setWiggleId((w) => (w === option.id ? null : w)), 650));
      setMood('encourage');
      setMessage(pick(WRONG_CHEERS));
      // 先唸出點到的選項，再唸一次題目，幫助小朋友比較聲音
      speechEngine.speakSequence(
        isWordToSymbol
          ? [
              { text: option.speechText, lang: option.lang },
              { text: '再聽一次', lang: 'zh-TW' },
              { text: question.example.speechText, lang: question.example.lang },
            ]
          : [
              { text: optionExample.speechText, lang: optionExample.lang },
              { text: '再聽一次', lang: 'zh-TW' },
              { text: question.target.speechText, lang: question.target.lang },
            ],
        speechRate
      );
    }
  };

  const restart = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    // 記錄本輪目標，下一輪優先挑選其他項目
    recentIdsRef.current = new Set(questions.map((q) => q.target.id));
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

      {/* 題目：車頭卡片（看圖找符號顯示水彩例詞；看符號找圖顯示大符號） */}
      <main className="storybook-card flex flex-1 flex-col items-center justify-center gap-3 rounded-[2rem] p-3 sm:gap-5 sm:p-5 md:flex-row lg:gap-8">
        {wordToSymbol ? (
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
        ) : (
          <button
            type="button"
            onClick={() => {
              soundEngine.playPop();
              speakQuestion();
            }}
            className="animate-pop-in flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-[1.75rem] text-white shadow-md transition-transform active:scale-95 sm:h-44 sm:w-44 sm:rounded-[2rem]"
            style={{ backgroundColor: question.target.color || CAR_COLORS[qIndex % CAR_COLORS.length] }}
            aria-label={`聽聽看：${unitName} ${question.target.symbol}`}
          >
            <span className="text-6xl font-black drop-shadow-[0_3px_0_rgba(0,0,0,0.15)] sm:text-8xl">{question.target.symbol}</span>
            {island === 'alphabet' && question.target.secondarySymbol && (
              <span className="text-xl font-black text-white/90 sm:text-3xl">{question.target.secondarySymbol}</span>
            )}
          </button>
        )}

        <div className="flex min-w-0 flex-col items-center gap-3 sm:gap-5">
          <p className="text-lg font-black text-[#6E5644] sm:text-2xl">
            <UiIcon name="wand" className="size-[1em]" /> {wordToSymbol ? `選一個${unitName}放進車廂` : '選一張圖放進車廂'}
          </p>

          <div className="flex flex-wrap justify-center gap-3 sm:gap-5">
            {question.options.map((option, i) =>
              wordToSymbol ? (
                <button
                  key={`${qIndex}-${option.item.id}`}
                  type="button"
                  onClick={() => choose(option)}
                  disabled={locked}
                  aria-label={`${unitName} ${option.item.symbol}`}
                  className={`btn-candy flex h-20 w-20 flex-col items-center justify-center rounded-[1.75rem] text-white sm:h-28 sm:w-28 xl:h-36 xl:w-36 sm:rounded-[2rem] ${
                    wiggleId === option.item.id ? 'animate-mascot-wiggle' : ''
                  }`}
                  style={{ backgroundColor: option.item.color || CAR_COLORS[i % CAR_COLORS.length] }}
                >
                  <span className="text-5xl font-black drop-shadow-[0_3px_0_rgba(0,0,0,0.15)] sm:text-7xl">{option.item.symbol}</span>
                  {island === 'alphabet' && option.item.secondarySymbol && (
                    <span className="text-lg font-black text-white/90 sm:text-2xl">{option.item.secondarySymbol}</span>
                  )}
                </button>
              ) : (
                <button
                  key={`${qIndex}-${option.item.id}`}
                  type="button"
                  onClick={() => choose(option)}
                  disabled={locked}
                  aria-label={`圖片 ${option.example.word}`}
                  className={`btn-candy flex w-24 flex-col items-center justify-center gap-1 rounded-[1.75rem] bg-[#FFF8E1] px-1.5 py-2 sm:w-32 sm:gap-1.5 sm:rounded-[2rem] sm:py-3 xl:w-40 ${
                    wiggleId === option.item.id ? 'animate-mascot-wiggle' : ''
                  }`}
                >
                  <ExampleVisual
                    word={option.example.word}
                    emoji={option.example.emoji}
                    sizeClass="h-14 w-14 sm:h-20 sm:w-20 xl:h-24 xl:w-24"
                    emojiClass="text-[2.5rem] sm:text-[3.75rem] xl:text-[4.5rem]"
                  />
                  <span className="max-w-full truncate text-base font-black text-[#4A3728] sm:text-xl">{option.example.word}</span>
                </button>
              )
            )}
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
