/**
 * 星星森林小樂園 — 描紅練習頁
 * 由 Claude 負責：整合 TracingCanvas、蠟筆選色、筆順口訣、發音按鈕與貓頭鷹老師即時鼓勵。
 * 專為 3-5 歲設計：超大觸控按鈕、溫柔語氣、每一筆都有回饋。
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LearningItem } from '../types/game';
import { TracingCanvas } from './TracingCanvas';
import { MascotCompanion, type MascotMood } from './animations/MascotCompanion';
import { ExampleVisual } from './ExampleVisual';
import { CelebrationOverlay } from './animations/CelebrationOverlay';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { useGameProgress } from '../store/gameStore';

interface TracePracticeViewProps {
  item: LearningItem;
  onBack: () => void;
  onNext?: () => void;
  onGoLearn: () => void;
}

/** 7 色蠟筆 + 彩虹魔法筆 */
const CRAYONS: { color: string; name: string }[] = [
  { color: '#FF5A5F', name: '紅色' },
  { color: '#FF9F45', name: '橘色' },
  { color: '#FFC93C', name: '黃色' },
  { color: '#4CB963', name: '綠色' },
  { color: '#3D8BFD', name: '藍色' },
  { color: '#9B6BFF', name: '紫色' },
  { color: '#FF7EB6', name: '粉紅色' },
  { color: 'rainbow', name: '彩虹魔法筆' },
];

/** 每一筆完成時隨機挑一句鼓勵話 */
const STROKE_CHEERS = ['畫得好漂亮！', '好棒喔，繼續加油！', '哇，手好穩！', '就是這樣，好厲害！', '一筆一筆慢慢來，好棒！'];

type CaseMode = 'upper' | 'lower';

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

export function TracePracticeView({ item, onBack, onNext, onGoLearn }: TracePracticeViewProps) {
  const { progress, markTraced, updateSettings } = useGameProgress();
  const speechRate = progress.settings.speechRate;
  const brushColor = progress.settings.brushColor;

  // 英文島且有小寫筆畫時，才提供大寫／小寫切換
  const canSwitchCase = item.island === 'alphabet' && !!item.secondarySymbol && !!item.secondaryStrokes?.length;
  const [caseMode, setCaseMode] = useState<CaseMode>('upper');
  const [attempt, setAttempt] = useState(0);
  const [strokeIndex, setStrokeIndex] = useState(0);
  const [mood, setMood] = useState<MascotMood>('idle');
  const [message, setMessage] = useState('跟著星星，一起慢慢畫喔！');
  const [celebration, setCelebration] = useState<{ stars: number; sticker: { emoji: string; name: string } | null } | null>(null);

  const isLower = canSwitchCase && caseMode === 'lower';
  const strokes = useMemo(
    () => (isLower ? item.secondaryStrokes ?? [] : item.strokes),
    [isLower, item.secondaryStrokes, item.strokes]
  );
  const symbol = isLower ? item.secondarySymbol ?? item.symbol : item.symbol;

  /** 朗讀符號（英文附上自然發音提示） */
  const speakSymbol = useCallback(() => {
    const seq: { text: string; lang: 'zh-TW' | 'en-US' }[] = [{ text: item.speechText, lang: item.lang }];
    if (item.phonicsText) seq.push({ text: item.phonicsText, lang: item.lang });
    speechEngine.speakSequence(seq, speechRate);
  }, [item.speechText, item.phonicsText, item.lang, speechRate]);

  // 換題或切換大小寫時重置狀態
  useEffect(() => {
    setStrokeIndex(0);
    setMood('idle');
    setMessage(`我們來寫「${symbol}」，從亮亮的星星開始畫喔！`);
    setCelebration(null);
  }, [item.id, symbol, attempt]);

  // 進入頁面時先唸一次
  useEffect(() => {
    speakSymbol();
    return () => speechEngine.stop();
    // 只在項目切換時自動朗讀
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  // 切換項目時回到大寫
  useEffect(() => setCaseMode('upper'), [item.id]);

  const handleStrokeStart = () => {
    setMood('writing');
    setMessage('慢慢畫，小手好棒！');
  };

  const handleStrokeComplete = (index: number, total: number) => {
    soundEngine.playStrokeStep(index);
    setStrokeIndex(index + 1);
    if (index + 1 < total) {
      setMood('happy');
      setMessage(`${pick(STROKE_CHEERS)} 還有 ${total - index - 1} 筆喔！`);
    }
  };

  const handleAllComplete = (accuracy: number) => {
    setMood('happy');
    setMessage(`你寫好「${symbol}」了！真了不起！`);
    const { unlockedSticker } = markTraced(item.id);
    const stars = accuracy >= 85 ? 3 : accuracy >= 65 ? 2 : 1;
    speechEngine.speak('太棒了！你寫好了！', 'zh-TW', speechRate);
    window.setTimeout(() => {
      setCelebration({
        stars,
        sticker: unlockedSticker ? { emoji: unlockedSticker.emoji, name: unlockedSticker.name } : null,
      });
    }, 650);
  };

  const replay = () => {
    setCelebration(null);
    setAttempt((n) => n + 1);
  };

  const switchCase = (mode: CaseMode) => {
    if (mode === caseMode) return;
    soundEngine.playClick();
    setCaseMode(mode);
    setAttempt((n) => n + 1);
  };

  const chooseCrayon = (color: string, name: string) => {
    soundEngine.playPop();
    updateSettings({ brushColor: color });
    setMood('encourage');
    setMessage(color === 'rainbow' ? '哇！彩虹魔法筆，閃閃發亮！' : `換成${name}蠟筆囉！`);
  };

  const alreadyTraced = progress.tracedIds.includes(item.id);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-4 px-3 pb-24 pt-3 sm:px-4 sm:pb-10 sm:pt-4">
      {/* 頂部列：返回、標題、發音 */}
      <header className="flex items-center justify-between gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onBack();
          }}
          className="btn-candy min-h-12 shrink-0 whitespace-nowrap rounded-full bg-white px-3.5 text-base font-black text-[#6E5644] sm:min-h-16 sm:px-6 sm:text-xl"
          aria-label="回上一頁"
        >
          ⬅️ 回去
        </button>
        <h1 className="flex min-w-0 items-center gap-2 truncate text-xl font-black text-[#4A3728] sm:text-3xl">
          <ExampleVisual
            word={item.examples[0]?.word}
            emoji={item.emoji}
            alt={item.name}
            shape="circle"
            sizeClass="h-9 w-9 sm:h-12 sm:w-12"
            emojiClass="text-2xl sm:text-4xl"
          />
          <span className="truncate">描一描「{symbol}」</span>
          {alreadyTraced && <span className="shrink-0 text-xl sm:text-2xl" title="已經寫過囉">✅</span>}
        </h1>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            speakSymbol();
          }}
          className="btn-candy flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-full px-3 text-xl font-black text-white sm:min-h-16 sm:min-w-16 sm:px-5 sm:text-2xl"
          style={{ backgroundColor: item.color }}
          aria-label={`聽聽看 ${item.name} 的發音`}
        >
          🔊
        </button>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_minmax(0,28rem)]">
        {/* 左側：貓頭鷹老師、大小寫、蠟筆、口訣 */}
        <aside className="order-2 flex flex-col gap-4 lg:order-1">
          <MascotCompanion
            character="owl"
            mood={mood}
            message={message}
            size="md"
            onTap={() => {
              setMood('encourage');
              setMessage(item.storyHint);
              speechEngine.speak(item.storyHint, 'zh-TW', speechRate);
            }}
          />

          {canSwitchCase && (
            <div className="storybook-card flex gap-3 rounded-3xl p-3" role="group" aria-label="大寫小寫切換">
              {(['upper', 'lower'] as CaseMode[]).map((mode) => {
                const active = caseMode === mode;
                const label = mode === 'upper' ? item.symbol : item.secondarySymbol;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => switchCase(mode)}
                    aria-pressed={active}
                    className={`btn-candy flex min-h-20 flex-1 items-center justify-center gap-2 rounded-2xl text-xl font-black ${
                      active ? 'text-white' : 'bg-white text-[#6E5644]'
                    }`}
                    style={active ? { backgroundColor: item.color } : undefined}
                  >
                    <span className="text-4xl">{label}</span>
                    <span>{mode === 'upper' ? '大寫' : '小寫'}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* 蠟筆盒 */}
          <div className="storybook-card rounded-3xl p-4">
            <div className="mb-2 text-lg font-black text-[#6E5644]">🖍️ 選一支喜歡的蠟筆</div>
            <div className="grid grid-cols-4 gap-3">
              {CRAYONS.map(({ color, name }) => {
                const active = brushColor === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => chooseCrayon(color, name)}
                    aria-label={name}
                    aria-pressed={active}
                    className={`btn-candy relative flex h-16 items-center justify-center rounded-2xl text-2xl ${
                      active ? 'ring-4 ring-[#4A3728] ring-offset-2' : ''
                    }`}
                    style={{
                      background:
                        color === 'rainbow'
                          ? 'linear-gradient(135deg,#FF5A5F,#FFC93C,#4CB963,#3D8BFD,#9B6BFF)'
                          : color,
                    }}
                  >
                    {color === 'rainbow' ? '🌈' : active ? '✏️' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 筆順口訣 */}
          <div className="storybook-card rounded-3xl p-4">
            <div className="mb-2 text-lg font-black text-[#6E5644]">📜 筆順口訣</div>
            <ol className="space-y-2">
              {strokes.map((stroke, i) => {
                const done = i < strokeIndex;
                const current = i === strokeIndex;
                return (
                  <li
                    key={i}
                    className={`flex items-start gap-3 rounded-2xl px-3 py-2 text-lg font-bold transition-colors ${
                      current ? 'bg-[#FFF3C4] text-[#4A3728]' : done ? 'text-[#4CB963]' : 'text-[#A08B7A]'
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base font-black text-white"
                      style={{ backgroundColor: done ? '#4CB963' : current ? item.color : '#D9C7B5' }}
                    >
                      {done ? '✓' : i + 1}
                    </span>
                    <span>{stroke.hint ?? `第 ${i + 1} 筆`}</span>
                  </li>
                );
              })}
            </ol>
            {strokes[strokeIndex]?.hint && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  speechEngine.speak(strokes[strokeIndex].hint ?? '', 'zh-TW', speechRate);
                }}
                className="btn-candy mt-3 min-h-14 w-full rounded-2xl bg-[#FFE082] text-lg font-black text-[#5D4037]"
              >
                🔈 唸口訣給我聽
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onGoLearn();
            }}
            className="btn-candy min-h-16 rounded-full bg-[#B3E5FC] text-xl font-black text-[#01579B]"
          >
            👀 回去認識「{item.symbol}」
          </button>
        </aside>

        {/* 右側：描紅畫布 */}
        <main className="order-1 lg:order-2">
          <div className="storybook-card rounded-[2rem] p-4">
            <TracingCanvas
              key={`${item.id}-${caseMode}-${attempt}`}
              strokes={strokes}
              symbol={symbol}
              accentColor={item.color}
              brushColor={brushColor}
              onStrokeStart={handleStrokeStart}
              onStrokeComplete={handleStrokeComplete}
              onAllStrokesComplete={handleAllComplete}
            />
          </div>
        </main>
      </div>

      <CelebrationOverlay
        visible={!!celebration}
        title={`寫好「${symbol}」了！`}
        subtitle="貓頭鷹老師說：你的小手真厲害！"
        starsEarned={celebration?.stars ?? 3}
        stickerUnlocked={celebration?.sticker ?? null}
        onReplay={replay}
        onNext={onNext}
        onClose={() => setCelebration(null)}
      />
    </div>
  );
}

export default TracePracticeView;
