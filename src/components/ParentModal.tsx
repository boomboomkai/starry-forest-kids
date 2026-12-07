/**
 * 星星森林小樂園 — 家長進度與設定彈窗
 * 由 Claude 負責：顯示三座島的認識／描紅進度、星星與貼紙總覽，
 * 提供背景音樂與音效開關、音量滑桿、語速調整（0.65 ~ 1.0），以及需二次確認的重置進度。
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Music, RotateCcw, Volume2, X } from 'lucide-react';
import type { IslandId } from '../types/game';
import { useGameProgress } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { getItemsByIsland, STICKERS_DATA } from '../data';
import { UiIcon } from './UiIcon';
import { ExampleVisual } from './ExampleVisual';

interface ParentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ISLANDS: { id: IslandId; title: string; emoji: string; color: string }[] = [
  { id: 'bopomofo', title: '注音島', emoji: '🐱', color: '#FF7EB6' },
  { id: 'alphabet', title: '字母島', emoji: '🐶', color: '#4D96FF' },
  { id: 'numbers', title: '數字島', emoji: '🐰', color: '#6BCB77' },
];

/** 小型進度條 */
const ProgressBar: React.FC<{ label: string; value: number; total: number; color: string }> = ({ label, value, total, color }) => {
  const percent = total === 0 ? 0 : Math.round((value / total) * 100);
  return (
    <div className="flex items-center gap-3">
      <span className="w-12 shrink-0 text-sm font-bold text-[#8A6A4F]">{label}</span>
      <div className="h-4 flex-1 overflow-hidden rounded-full bg-[#F3E7D6]">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${percent}%`, backgroundColor: color }} />
      </div>
      <span className="w-16 shrink-0 text-right text-sm font-bold text-[#4A3728]">
        {value}/{total}
      </span>
    </div>
  );
};

/** 開關按鈕 */
const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: string }> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative h-10 w-18 shrink-0 rounded-full border-4 border-white shadow-inner transition-colors ${
      checked ? 'bg-[#6BCB77]' : 'bg-[#D8CCBE]'
    }`}
  >
    <span
      className={`absolute top-0.5 h-7 w-7 rounded-full bg-white shadow transition-all ${checked ? 'left-[calc(100%-1.9rem)]' : 'left-0.5'}`}
    />
  </button>
);

export const ParentModal: React.FC<ParentModalProps> = ({ isOpen, onClose }) => {
  const { progress, updateSettings, resetProgress } = useGameProgress();
  const { settings } = progress;
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  // 關閉時重設確認狀態
  useEffect(() => {
    if (!isOpen) {
      setConfirmReset(false);
      setResetDone(false);
    }
  }, [isOpen]);

  // Esc 鍵關閉
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const stats = useMemo(() => {
    const learned = new Set(progress.learnedIds);
    const traced = new Set(progress.tracedIds);
    return ISLANDS.map((island) => {
      const items = getItemsByIsland(island.id);
      return {
        ...island,
        total: items.length,
        learned: items.filter((i) => learned.has(i.id)).length,
        traced: items.filter((i) => traced.has(i.id)).length,
      };
    });
  }, [progress.learnedIds, progress.tracedIds]);

  if (!isOpen) return null;

  const handleClose = () => {
    soundEngine.playClick();
    onClose();
  };

  const handleBgmToggle = (enabled: boolean) => {
    soundEngine.init();
    soundEngine.playClick();
    updateSettings({ bgmEnabled: enabled });
  };

  const handleSfxToggle = (enabled: boolean) => {
    soundEngine.init();
    updateSettings({ sfxEnabled: enabled });
    // 打開時立即播放一聲讓家長確認（此時引擎尚未同步，故直接設定後播放）
    if (enabled) {
      soundEngine.setSfxEnabled(true);
      soundEngine.playPop();
    }
  };

  const handleSfxVolume = (vol: number) => {
    updateSettings({ sfxVolume: vol });
  };

  const handleSfxVolumeCommit = () => {
    soundEngine.playPop();
  };

  const handleRatePreview = () => {
    soundEngine.playClick();
    speechEngine.speak('小朋友好，我們一起來學習吧！', 'zh-TW', settings.speechRate);
  };

  const handleReset = () => {
    if (!confirmReset) {
      soundEngine.playGentleOops();
      setConfirmReset(true);
      return;
    }
    resetProgress();
    setConfirmReset(false);
    setResetDone(true);
    soundEngine.playClick();
  };

  const rateLabel = settings.speechRate <= 0.72 ? '很慢' : settings.speechRate <= 0.85 ? '慢慢的' : '一般';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#4A3728]/45 p-3 backdrop-blur-sm sm:p-4"
      onClick={handleClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="parent-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="storybook-card animate-pop-in flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-[1.75rem] md:max-w-2xl sm:rounded-[2.5rem]"
      >
        {/* ───── 標題列 ───── */}
        <header className="flex items-center justify-between gap-3 bg-[#FFF3D6] px-4 py-3 sm:px-6 sm:py-4">
          <h2 id="parent-modal-title" className="text-2xl font-extrabold text-[#6B4A1E] sm:text-3xl">
            <UiIcon name="family" className="h-7 w-7 sm:h-10 sm:w-10" /> 家長小天地
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="關閉"
            className="btn-candy flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[#FF8A80] text-white"
          >
            <X className="h-8 w-8" strokeWidth={3} />
          </button>
        </header>

        <div className="flex flex-col gap-6 overflow-y-auto px-6 py-5">
          {/* ───── 學習總覽 ───── */}
          <section className="flex flex-col gap-3">
            <h3 className="text-xl font-extrabold text-[#4A3728]"><UiIcon name="chart" className="h-7 w-7" /> 學習進度</h3>
            <div className="flex flex-wrap gap-3 text-base font-bold">
              <span className="rounded-full bg-[#FFF3D6] px-4 py-1.5 text-[#B9771E]"><UiIcon name="star" className="h-5 w-5" /> 星星 {progress.stars} 顆</span>
              <span className="rounded-full bg-[#F1E6FF] px-4 py-1.5 text-[#7E57C2]">
                <UiIcon name="notebook" className="h-5 w-5" /> 貼紙 {progress.unlockedStickers.length}/{STICKERS_DATA.length}
              </span>
            </div>
            <div className="grid gap-3">
              {stats.map((s) => (
                <div key={s.id} className="rounded-3xl border-2 border-[#FFE4B5] bg-white p-4">
                  <p className="mb-2 text-lg font-extrabold" style={{ color: s.color }}>
                    <ExampleVisual emoji={s.emoji} alt="" shape="circle" sizeClass="h-6 w-6" /> {s.title}
                  </p>
                  <div className="flex flex-col gap-2">
                    <ProgressBar label="認識" value={s.learned} total={s.total} color={s.color} />
                    <ProgressBar label="描紅" value={s.traced} total={s.total} color={`${s.color}AA`} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ───── 畫面背景主題 ───── */}
          <section className="flex flex-col gap-3">
            <h3 className="text-xl font-extrabold text-[#4A3728]">
              <UiIcon name={settings.themeMode === 'dark' ? 'moon' : 'sun'} className="h-7 w-7" /> 背景主題
            </h3>
            <div className="grid grid-cols-2 gap-3 rounded-3xl border-2 border-[#FFE4B5] bg-white p-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  updateSettings({ themeMode: 'dark' });
                }}
                aria-pressed={settings.themeMode === 'dark'}
                className={`btn-candy flex min-h-14 items-center justify-center gap-2 rounded-2xl border-3 px-4 text-base font-extrabold ${
                  settings.themeMode === 'dark'
                    ? 'border-[#35407A] bg-[#242C58] text-[#FFE8A3]'
                    : 'border-[#F0E3CE] bg-[#FFFDF8] text-[#6E5644]'
                }`}
              >
                <UiIcon name="moon" className="h-6 w-6" />
                深色星空（預設）
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  updateSettings({ themeMode: 'light' });
                }}
                aria-pressed={settings.themeMode === 'light'}
                className={`btn-candy flex min-h-14 items-center justify-center gap-2 rounded-2xl border-3 px-4 text-base font-extrabold ${
                  settings.themeMode === 'light'
                    ? 'border-[#FFB74D] bg-[#FFF3C4] text-[#8A5A00]'
                    : 'border-[#F0E3CE] bg-[#FFFDF8] text-[#6E5644]'
                }`}
              >
                <UiIcon name="sun" className="h-6 w-6" />
                淺色晴天
              </button>
            </div>
          </section>

          {/* ───── 聲音設定 ───── */}
          <section className="flex flex-col gap-4">
            <h3 className="text-xl font-extrabold text-[#4A3728]"><UiIcon name="music" className="h-7 w-7" /> 聲音設定</h3>

            <div className="flex flex-col gap-3 rounded-3xl border-2 border-[#FFE4B5] bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-lg font-bold text-[#4A3728]">
                  <Music className="h-6 w-6 text-[#B388FF]" strokeWidth={2.6} />
                  背景音樂
                </span>
                <Toggle checked={settings.bgmEnabled} onChange={handleBgmToggle} label="背景音樂開關" />
              </div>
              <label className="flex items-center gap-3">
                <span className="w-12 shrink-0 text-sm font-bold text-[#8A6A4F]">音量</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={settings.bgmVolume}
                  disabled={!settings.bgmEnabled}
                  onChange={(e) => updateSettings({ bgmVolume: Number(e.target.value) })}
                  className="h-3 flex-1 cursor-pointer accent-[#B388FF] disabled:opacity-40"
                  aria-label="背景音樂音量"
                />
                <span className="w-12 shrink-0 text-right text-sm font-bold text-[#4A3728]">
                  {Math.round(settings.bgmVolume * 100)}%
                </span>
              </label>
            </div>

            <div className="flex flex-col gap-3 rounded-3xl border-2 border-[#FFE4B5] bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-lg font-bold text-[#4A3728]">
                  <Volume2 className="h-6 w-6 text-[#FF9F45]" strokeWidth={2.6} />
                  互動音效
                </span>
                <Toggle checked={settings.sfxEnabled} onChange={handleSfxToggle} label="互動音效開關" />
              </div>
              <label className="flex items-center gap-3">
                <span className="w-12 shrink-0 text-sm font-bold text-[#8A6A4F]">音量</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={settings.sfxVolume}
                  disabled={!settings.sfxEnabled}
                  onChange={(e) => handleSfxVolume(Number(e.target.value))}
                  onPointerUp={handleSfxVolumeCommit}
                  className="h-3 flex-1 cursor-pointer accent-[#FF9F45] disabled:opacity-40"
                  aria-label="互動音效音量"
                />
                <span className="w-12 shrink-0 text-right text-sm font-bold text-[#4A3728]">
                  {Math.round(settings.sfxVolume * 100)}%
                </span>
              </label>
            </div>

            <div className="flex flex-col gap-3 rounded-3xl border-2 border-[#FFE4B5] bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-lg font-bold text-[#4A3728]"><UiIcon name="speaker" className="h-5 w-5" /> 朗讀語速</span>
                <button
                  type="button"
                  onClick={handleRatePreview}
                  className="btn-candy flex h-12 items-center gap-1 rounded-full border-4 border-white bg-[#4D96FF] px-4 text-base font-bold text-white"
                >
                  <Volume2 className="h-5 w-5" strokeWidth={2.8} />
                  試聽
                </button>
              </div>
              <label className="flex items-center gap-3">
                <span className="w-12 shrink-0 text-sm font-bold text-[#8A6A4F]"><UiIcon name="turtle" className="h-4 w-4" /> 慢</span>
                <input
                  type="range"
                  min={0.65}
                  max={1}
                  step={0.05}
                  value={settings.speechRate}
                  onChange={(e) => updateSettings({ speechRate: Number(e.target.value) })}
                  className="h-3 flex-1 cursor-pointer accent-[#4D96FF]"
                  aria-label="朗讀語速"
                />
                <span className="w-12 shrink-0 text-sm font-bold text-[#8A6A4F]"><UiIcon name="rabbit" className="h-4 w-4" /> 快</span>
              </label>
              <p className="text-sm font-bold text-[#8A6A4F]">
                目前：{settings.speechRate.toFixed(2)}（{rateLabel}）・建議 3-5 歲使用 0.75 ~ 0.85
              </p>
            </div>
          </section>

          {/* ───── 重置進度 ───── */}
          <section className="flex flex-col gap-3 rounded-3xl border-2 border-[#FFCDC7] bg-[#FFF4F2] p-4">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-[#D35445]">
              <AlertTriangle className="h-6 w-6" strokeWidth={2.6} />
              重置學習進度
            </h3>
            <p className="text-sm font-bold text-[#8A6A4F]">
              會清除所有認識、描紅、遊戲紀錄、星星與貼紙（聲音與語速設定會保留），無法復原。
            </p>
            {resetDone && (
              <p className="animate-pop-in text-base font-extrabold text-[#4CAF50]"><Check className="inline-block h-5 w-5 align-middle" aria-hidden="true" /> 進度已重置，可以重新開始冒險囉！</p>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleReset}
                className={`btn-candy flex h-14 items-center gap-2 rounded-full border-4 border-white px-5 text-base font-extrabold text-white ${
                  confirmReset ? 'bg-[#E53935]' : 'bg-[#FF8A80]'
                }`}
              >
                <RotateCcw className="h-5 w-5" strokeWidth={2.8} />
                {confirmReset ? '確定要清除全部進度嗎？再按一次確認' : '重置進度'}
              </button>
              {confirmReset && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setConfirmReset(false);
                  }}
                  className="btn-candy h-14 rounded-full border-4 border-white bg-[#D8CCBE] px-5 text-base font-extrabold text-[#4A3728]"
                >
                  取消
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default ParentModal;
