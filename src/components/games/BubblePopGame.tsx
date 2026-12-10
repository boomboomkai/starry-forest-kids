/**
 * 星星森林小樂園 — 泡泡聽音找一找
 * 由 Claude 負責：一輪 5 題由動態關卡生成器隨機產生，混合兩種玩法：
 * - symbol：聽符號發音，找出正確泡泡
 * - example：聽生活詞彙，找出這個詞的開頭泡泡
 * 點對：戳破泡泡音效＋加分；點錯：泡泡輕輕晃一晃，再聽一次就好，不責備（並記入錯題複習）。
 */

import { ArrowLeft } from 'lucide-react';
import { UiIcon } from '../UiIcon';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { IslandId, LearningItem } from '../../types/game';
import { soundEngine } from '../../audio/soundEngine';
import { speechEngine } from '../../engine/speechEngine';
import { generateDynamicBubbleRound } from '../../engine/gameGenerator';
import { useGameProgress } from '../../store/gameStore';
import { CelebrationOverlay } from '../animations/CelebrationOverlay';
import { MascotCompanion, type MascotMood } from '../animations/MascotCompanion';

interface BubblePopGameProps {
  island: IslandId;
  items: LearningItem[];
  onBack: () => void;
}

const ROUND_SIZE = 5;

/** 泡泡糖果色 */
const BUBBLE_COLORS = ['#FF8FB1', '#FFC75F', '#7BD389', '#6EC6FF', '#B79CFF', '#FFA36C'];

const ISLAND_TITLE: Record<IslandId, string> = {
  bopomofo: '注音泡泡',
  alphabet: '字母泡泡',
  numbers: '數字泡泡',
};

const RIGHT_CHEERS = ['答對了！好棒！', '哇！你找到了！', '耳朵好靈敏喔！', '太厲害了！'];
const WRONG_CHEERS = ['沒關係，再聽一次喔！', '差一點點，再找找看！', '慢慢來，你可以的！'];

function shuffle<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

interface Bubble {
  item: LearningItem;
  color: string;
  delay: number;
  offset: number;
}

interface Question {
  target: LearningItem;
  mode: 'symbol' | 'example';
  exampleIndex: number;
  bubbles: Bubble[];
}

/** 以動態生成器產生一輪題目，並為每顆泡泡加上隨機顏色與漂浮節奏 */
function buildRound(items: LearningItem[], recentIds: ReadonlySet<string>): Question[] {
  return generateDynamicBubbleRound(items, recentIds, ROUND_SIZE).map((q) => {
    const colors = shuffle(BUBBLE_COLORS);
    const bubbles = q.choices.map((item, i) => ({
      item,
      color: colors[i % colors.length],
      delay: -Math.random() * 3.4,
      offset: Math.round(Math.random() * 28 - 14),
    }));
    return { target: q.target, mode: q.mode, exampleIndex: q.exampleIndex, bubbles };
  });
}

export function BubblePopGame({ island, items, onBack }: BubblePopGameProps) {
  const { progress, markApplied, addStars, recordMistake, resolveMistake } = useGameProgress();
  const speechRate = progress.settings.speechRate;

  /** 上一輪出過的目標 id，傳給生成器避免連續重複 */
  const recentIdsRef = useRef<Set<string>>(new Set());
  const [round, setRound] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const questions = useMemo(() => buildRound(items, recentIdsRef.current), [items, round]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const [shakingId, setShakingId] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [mood, setMood] = useState<MascotMood>('idle');
  const [message, setMessage] = useState('仔細聽，找出對的泡泡！');
  const [finished, setFinished] = useState(false);
  const [sticker, setSticker] = useState<{ emoji: string; name: string } | null>(null);
  const timers = useRef<number[]>([]);

  const question = questions[qIndex];

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      speechEngine.stop();
    },
    []
  );

  /** 本題的生活詞彙（僅 example 模式且確實有例詞時才有值） */
  const example =
    question && question.mode === 'example' ? question.target.examples[question.exampleIndex] ?? null : null;

  /**
   * 朗讀目標：
   * - symbol 模式：「請找出」＋符號發音
   * - example 模式：生活詞彙＋「哪一個泡泡是這個詞的開頭呢？」
   */
  const speakTarget = useCallback(
    (withPrompt = true) => {
      if (!question) return;
      const seq: { text: string; lang: 'zh-TW' | 'en-US' }[] = [];
      if (example) {
        seq.push({ text: example.speechText, lang: example.lang });
        if (withPrompt) seq.push({ text: '哪一個泡泡是這個詞的開頭呢？', lang: 'zh-TW' });
      } else {
        if (withPrompt) seq.push({ text: '請找出', lang: 'zh-TW' });
        seq.push({ text: question.target.speechText, lang: question.target.lang });
      }
      speechEngine.speakSequence(seq, speechRate);
    },
    [question, example, speechRate]
  );

  // 每換一題自動朗讀（example 模式同步更新提示訊息）
  useEffect(() => {
    if (!question || finished) return;
    if (example) setMessage(`哪一個泡泡是「${example.word}」的開頭呢？`);
    const t = window.setTimeout(() => speakTarget(true), 450);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qIndex, round]);

  const finishRound = () => {
    let unlocked: { emoji: string; name: string } | null = null;
    const ids = Array.from(new Set(questions.map((q) => q.target.id)));
    for (const id of ids) {
      const r = markApplied(id);
      if (r.unlockedSticker && !unlocked) unlocked = r.unlockedSticker;
    }
    const r = addStars(3);
    if (r.unlockedSticker && !unlocked) unlocked = r.unlockedSticker;
    setSticker(unlocked);
    setFinished(true);
  };

  const handleTap = (bubble: Bubble) => {
    if (!question || locked || finished) return;
    if (bubble.item.id === question.target.id) {
      setLocked(true);
      setPoppedId(bubble.item.id);
      speechEngine.stop();
      resolveMistake(question.target.id);
      // 答對播放清脆泡泡爆裂＋叮咚＋星星閃亮效果音（不朗讀語音，讓節奏更輕快）
      soundEngine.playPop();
      later(() => soundEngine.playStrokeComplete(), 110);
      later(() => soundEngine.playStarCollect(), 260);
      setScore((s) => s + 1);
      setMood('happy');
      setMessage(pick(RIGHT_CHEERS));
      later(() => {
        setPoppedId(null);
        setLocked(false);
        setMood('idle');
        if (qIndex + 1 >= questions.length) {
          finishRound();
        } else {
          setMessage('再聽下一個喔！');
          setQIndex((i) => i + 1);
        }
      }, 950);
    } else {
      soundEngine.playGentleOops();
      recordMistake(question.target.id);
      setShakingId(bubble.item.id);
      setMood('encourage');
      const cheer = pick(WRONG_CHEERS);
      setMessage(cheer);
      later(() => setShakingId((id) => (id === bubble.item.id ? null : id)), 650);
      later(() => speakTarget(false), 500);
    }
  };

  const restart = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    // 記錄本輪目標，下一輪優先挑選其他項目
    recentIdsRef.current = new Set(questions.map((q) => q.target.id));
    setFinished(false);
    setSticker(null);
    setScore(0);
    setQIndex(0);
    setLocked(false);
    setPoppedId(null);
    setShakingId(null);
    setMood('idle');
    setMessage('仔細聽，找出對的泡泡！');
    setRound((r) => r + 1);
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
        <div className="text-7xl"><UiIcon name="bubble" className="size-18" /></div>
        <p className="text-2xl font-black text-[#6E5644]">泡泡還在準備中，等一下再來玩喔！</p>
        {backButton}
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col gap-2 px-3 pb-4 safe-pt safe-pb sm:gap-3 sm:px-5 sm:pb-6 sm:[padding-bottom:max(1.5rem,env(safe-area-inset-bottom,0px))]! lg:px-8 xl:max-w-6xl">
      <header className="flex items-center justify-between gap-2 sm:gap-3">
        {backButton}
        <h1 className="min-w-0 truncate text-lg font-black text-[#4A3728] sm:text-3xl"><UiIcon name="bubble" className="size-[1em]" /> {ISLAND_TITLE[island]}找一找</h1>
        {/* 進度星星 */}
        <div className="flex shrink-0 gap-0.5 rounded-full bg-white/90 px-2.5 py-1.5 shadow sm:gap-1 sm:px-3 sm:py-2" aria-label={`第 ${qIndex + 1} 題，共 ${ROUND_SIZE} 題`}>
          {Array.from({ length: questions.length }).map((_, i) => (
            <span key={i} className={`text-lg transition-all sm:text-2xl ${i < score ? '' : 'opacity-25 grayscale'}`}>
              <UiIcon name="star" className="size-5 sm:size-6" />
            </span>
          ))}
        </div>
      </header>

      <div className="flex flex-nowrap items-center justify-between gap-2 sm:gap-4">
        <div className="min-w-0 flex-1">
          <MascotCompanion character="bear" mood={mood} message={message} size="sm" onTap={() => speakTarget(true)} />
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            speakTarget(true);
          }}
          className="btn-candy flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FFD166] px-3 text-sm font-black text-[#5D4037] sm:min-h-14 sm:gap-3 sm:px-6 sm:text-xl"
          aria-label="再聽一次"
        >
          <span className="text-2xl sm:text-4xl"><UiIcon name="speaker" className="size-6 sm:size-9" /></span> 再聽一次
        </button>
      </div>

      {/* 泡泡區 */}
      <main className="storybook-card relative flex flex-1 flex-wrap content-center items-center justify-center gap-x-4 gap-y-5 overflow-hidden rounded-[2rem] bg-gradient-to-b from-[#E3F6FF]/80 to-[#FFF6FB]/80 p-3 sm:gap-x-6 sm:gap-y-8 sm:rounded-[2.5rem] sm:p-6">
        {question.bubbles.map((bubble) => {
          const popped = poppedId === bubble.item.id;
          const shaking = shakingId === bubble.item.id;
          return (
            <div
              key={`${qIndex}-${bubble.item.id}`}
              className="animate-bubble-float relative"
              style={{ animationDelay: `${bubble.delay}s`, marginTop: `${Math.round(bubble.offset * 0.5)}px` }}
            >
              <button
                type="button"
                onClick={() => handleTap(bubble)}
                aria-label={`泡泡 ${bubble.item.symbol}`}
                className={`relative flex h-[clamp(4.75rem,24vw,6rem)] w-[clamp(4.75rem,24vw,6rem)] items-center justify-center rounded-full border-4 border-white/80 transition-all duration-300 sm:h-36 sm:w-36 ${
                  popped ? 'scale-150 opacity-0' : 'hover:scale-105 active:scale-95'
                } ${shaking ? 'animate-mascot-wiggle' : ''}`}
                style={{
                  background: `radial-gradient(circle at 26% 20%, rgba(255,255,255,0.65) 0 9%, ${bubble.color}e6 42%, ${bubble.color} 100%)`,
                  boxShadow: `0 10px 24px ${bubble.color}66, inset -8px -10px 18px rgba(0,0,0,0.12)`,
                }}
              >
                <span className="text-4xl font-black text-[#2D1B36] [text-shadow:0_2px_0_rgba(255,255,255,0.9),0_0_8px_rgba(255,255,255,0.75)] sm:text-6xl">
                  {bubble.item.symbol}
                </span>
                {island === 'alphabet' && bubble.item.secondarySymbol && (
                  <span className="absolute bottom-2.5 right-3.5 text-lg font-black text-[#2D1B36]/90 [text-shadow:0_1px_0_rgba(255,255,255,0.85)] sm:bottom-4 sm:right-6 sm:text-2xl">
                    {bubble.item.secondarySymbol}
                  </span>
                )}
              </button>
              {popped && (
                <span
                  className="pointer-events-none absolute inset-0 flex animate-pop-in items-center justify-center text-6xl"
                  aria-hidden="true"
                >
                  <UiIcon name="sparkle" className="size-15" />
                </span>
              )}
            </div>
          );
        })}
      </main>

      <CelebrationOverlay
        visible={finished}
        title="泡泡全部找到了！"
        subtitle={`你答對了 ${score} 題，耳朵好棒！`}
        starsEarned={3}
        stickerUnlocked={sticker}
        onReplay={restart}
        onClose={onBack}
      />
    </div>
  );
}

export default BubblePopGame;
