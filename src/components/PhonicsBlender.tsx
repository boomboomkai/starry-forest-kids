/**
 * 星星森林小樂園 — 拼一拼小工坊（注音拼音 ＋ 英文自然發音拼讀）
 * 點擊個別音素卡片會朗讀單音，點齊音素或按下「拼起來！」就會合併成完整詞彙並跳出水彩插畫與歡呼！
 */

import React, { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Shuffle } from 'lucide-react';
import { BOPOMOFO_BLENDS, ENGLISH_BLENDS, type BlendLesson } from '../data/blending';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { useGameProgress } from '../store/gameStore';
import { ExampleVisual } from './ExampleVisual';
import { UiIcon } from './UiIcon';

interface PhonicsBlenderProps {
  onBack: () => void;
  initialMode?: 'bopomofo' | 'english';
}

export const PhonicsBlender: React.FC<PhonicsBlenderProps> = ({
  onBack,
  initialMode = 'bopomofo',
}) => {
  const { progress, addStars, markDailyTask } = useGameProgress();
  const rate = progress.settings.speechRate;

  const [mode, setMode] = useState<'bopomofo' | 'english'>(initialMode);
  const list: BlendLesson[] = useMemo(
    () => (mode === 'bopomofo' ? BOPOMOFO_BLENDS : ENGLISH_BLENDS),
    [mode]
  );
  const [index, setIndex] = useState(0);
  const [tappedParts, setTappedParts] = useState<number[]>([]);
  const [blended, setBlended] = useState(false);

  const lesson = list[index % list.length];

  const handleModeChange = (next: 'bopomofo' | 'english') => {
    soundEngine.playClick();
    speechEngine.stop();
    setMode(next);
    setIndex(0);
    setTappedParts([]);
    setBlended(false);
  };

  const triggerBlend = (target: BlendLesson) => {
    setBlended(true);
    soundEngine.playStarCollect();
    speechEngine.speak(target.resultSpeech, target.resultLang, rate);
    addStars(1);
    markDailyTask('game');
  };

  const handleTapPart = (partIdx: number) => {
    soundEngine.init();
    soundEngine.playPop();
    const part = lesson.parts[partIdx];
    speechEngine.speak(part.speechText, part.lang, rate);

    const nextTapped = tappedParts.includes(partIdx) ? tappedParts : [...tappedParts, partIdx];
    setTappedParts(nextTapped);

    if (nextTapped.length === lesson.parts.length && !blended) {
      window.setTimeout(() => triggerBlend(lesson), 550);
    }
  };

  const handleNextRandom = () => {
    soundEngine.playClick();
    speechEngine.stop();
    let nextIdx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && nextIdx === index) nextIdx = (index + 1) % list.length;
    setIndex(nextIdx);
    setTappedParts([]);
    setBlended(false);
  };

  const handleStep = (delta: number) => {
    soundEngine.playClick();
    speechEngine.stop();
    setIndex((i) => (i + delta + list.length) % list.length);
    setTappedParts([]);
    setBlended(false);
  };

  return (
    <div className="safe-pt safe-pb mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col gap-3 px-3 sm:gap-4 sm:px-5 lg:px-8 xl:max-w-6xl">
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
          aria-label="回到首頁"
        >
          <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={3} />
          回去
        </button>

        <h1 className="flex min-w-0 items-center gap-1.5 truncate text-lg font-black text-[#4A3728] sm:text-3xl">
          <UiIcon name="blocks" className="h-6 w-6 sm:h-9 sm:w-9" />
          <span className="truncate">拼一拼小工坊</span>
        </h1>

        <span className="shrink-0 whitespace-nowrap rounded-full bg-white/90 px-3 py-1.5 text-sm font-black text-[#6E5644] shadow sm:text-base">
          {index + 1} / {list.length}
        </span>
      </header>

      {/* 注音／英文切換頁籤 */}
      <nav className="grid grid-cols-2 gap-2.5 sm:gap-4" aria-label="拼讀分類">
        <button
          type="button"
          onClick={() => handleModeChange('bopomofo')}
          aria-pressed={mode === 'bopomofo'}
          className={`btn-candy flex min-h-12 items-center justify-center gap-2 rounded-3xl border-4 border-white text-base font-black sm:min-h-14 sm:text-xl ${
            mode === 'bopomofo' ? 'bg-[#FF7EB6] text-white' : 'bg-white/90 text-[#8A6A4F]'
          }`}
        >
          <UiIcon name="mouth" className="h-5 w-5 sm:h-7 sm:w-7" />
          注音拼一拼
        </button>
        <button
          type="button"
          onClick={() => handleModeChange('english')}
          aria-pressed={mode === 'english'}
          className={`btn-candy flex min-h-12 items-center justify-center gap-2 rounded-3xl border-4 border-white text-base font-black sm:min-h-14 sm:text-xl ${
            mode === 'english' ? 'bg-[#4D96FF] text-white' : 'bg-white/90 text-[#8A6A4F]'
          }`}
        >
          <UiIcon name="book" className="h-5 w-5 sm:h-7 sm:w-7" />
          英文拼一拼
        </button>
      </nav>

      {/* 互動拼讀主舞台 */}
      <main className="storybook-card flex flex-1 flex-col items-center justify-between gap-4 rounded-[2rem] p-4 sm:rounded-[2.5rem] sm:p-7">
        <p className="flex items-center gap-1.5 text-center text-base font-extrabold text-[#8A6A4F] sm:text-xl">
          <UiIcon name="wand" className="h-5 w-5 sm:h-6 sm:w-6" />
          一個一個點卡片聽聲音，再把聲音拼在一起！
        </p>

        {/* 音素積木列 */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          {lesson.parts.map((part, i) => {
            const active = tappedParts.includes(i) || blended;
            return (
              <React.Fragment key={`${lesson.id}-${i}`}>
                {i > 0 && <Plus className="h-6 w-6 text-[#FFB74D] sm:h-9 sm:w-9" strokeWidth={3.5} />}
                <button
                  type="button"
                  onClick={() => handleTapPart(i)}
                  className={`btn-candy flex h-20 w-20 flex-col items-center justify-center rounded-[1.75rem] border-4 border-white text-4xl font-black text-white shadow-lg transition-transform sm:h-28 sm:w-28 sm:text-6xl ${
                    active ? 'scale-105 ring-4 ring-[#FFD166]' : ''
                  }`}
                  style={{ backgroundColor: lesson.color }}
                  aria-label={`唸 ${part.label}`}
                >
                  {part.label}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        {/* 拼合結果區 */}
        <div className="flex min-h-36 w-full flex-col items-center justify-center">
          {blended ? (
            <button
              type="button"
              onClick={() => speechEngine.speak(lesson.resultSpeech, lesson.resultLang, rate)}
              className="animate-pop-in btn-candy flex items-center gap-4 rounded-[2rem] border-4 border-[#FFD166] bg-[#FFFDF5] px-6 py-3.5 shadow-lg sm:gap-6 sm:px-8 sm:py-4"
            >
              <ExampleVisual
                word={lesson.word}
                emoji={lesson.emoji}
                alt={lesson.word}
                sizeClass="h-20 w-20 sm:h-24 sm:w-24"
                emojiClass="text-5xl sm:text-6xl"
              />
              <div className="text-left">
                <div className="text-3xl font-black sm:text-5xl" style={{ color: lesson.color }}>
                  {lesson.resultLabel}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-lg font-extrabold text-[#4A3728] sm:text-2xl">
                  <span>{lesson.meaning}</span>
                  <UiIcon name="speaker" className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => triggerBlend(lesson)}
              className="btn-candy flex min-h-14 items-center gap-2 rounded-full border-4 border-white bg-gradient-to-r from-[#FF9F45] to-[#FF6B9D] px-8 text-xl font-black text-white sm:min-h-16 sm:text-2xl"
            >
              <UiIcon name="sparkle" className="h-6 w-6 sm:h-7 sm:w-7" />
              拼起來聽聽看！
            </button>
          )}
        </div>

        {/* 底部換題列 */}
        <div className="flex w-full flex-wrap items-center justify-center gap-2.5 sm:gap-4">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            className="btn-candy min-h-11 rounded-full border-3 border-white bg-[#FFF3D6] px-5 text-base font-black text-[#6B4A1E] sm:min-h-14 sm:px-6 sm:text-lg"
          >
            上一題
          </button>
          <button
            type="button"
            onClick={handleNextRandom}
            className="btn-candy flex min-h-11 items-center gap-1.5 rounded-full border-3 border-white bg-[#6BCB77] px-6 text-base font-black text-white sm:min-h-14 sm:px-8 sm:text-lg"
          >
            <Shuffle className="h-5 w-5" strokeWidth={2.8} />
            隨機下一題
          </button>
        </div>
      </main>
    </div>
  );
};

export default PhonicsBlender;
