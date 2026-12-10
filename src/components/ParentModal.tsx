/**
 * 星星森林小樂園 — 家長進度與設定彈窗
 * 由 Claude 負責：顯示三座島的認識／描紅進度、星星與貼紙總覽，
 * 提供多位小朋友檔案切換／新增／刪除、護眼定時提醒、背景音樂與音效開關、音量滑桿、
 * 語速調整（0.65 ~ 1.0），以及需二次確認的重置進度。
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Music, Plus, RotateCcw, Trash2, Volume2, X } from 'lucide-react';
import type { ChildAvatarId, IslandId, UserProgress } from '../types/game';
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

/** 小朋友頭像：emoji 欄位僅作為水彩插畫查表鍵值，由 ExampleVisual 顯示水彩頭像 */
const AVATARS: { id: ChildAvatarId; label: string; emoji: string; color: string }[] = [
  { id: 'bear', label: '小熊', emoji: '🐻', color: '#E0A060' },
  { id: 'owl', label: '貓頭鷹', emoji: '🦉', color: '#9C7BD6' },
  { id: 'bunny', label: '小兔', emoji: '🐰', color: '#FF9EC7' },
  { id: 'cat', label: '小貓', emoji: '🐱', color: '#FFB347' },
];
const AVATAR_BY_ID = Object.fromEntries(AVATARS.map((a) => [a.id, a])) as Record<ChildAvatarId, (typeof AVATARS)[number]>;

/** 最多可建立的小朋友檔案數 */
const MAX_PROFILES = 5;

/** 護眼定時選項 */
const EYE_REST_OPTIONS: { value: UserProgress['settings']['eyeRestMinutes']; label: string }[] = [
  { value: 0, label: '關閉' },
  { value: 15, label: '15 分鐘' },
  { value: 20, label: '20 分鐘' },
  { value: 30, label: '30 分鐘' },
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
  const {
    progress,
    profiles,
    activeProfile,
    switchProfile,
    addProfile,
    deleteProfile,
    updateSettings,
    resetProgress,
  } = useGameProgress();
  const { settings } = progress;
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  // 新增檔案表單
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<ChildAvatarId>('bunny');
  // 刪除檔案需二次確認（記錄正在確認的檔案 ID）
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // 關閉時重設確認狀態與表單
  useEffect(() => {
    if (!isOpen) {
      setConfirmReset(false);
      setResetDone(false);
      setConfirmDeleteId(null);
      setNewName('');
    }
  }, [isOpen]);

  // 切換檔案後，重置提示改為針對新檔案，先收起
  useEffect(() => {
    setConfirmReset(false);
    setResetDone(false);
  }, [activeProfile.id]);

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

  const canAddProfile = profiles.length < MAX_PROFILES;

  const handleSwitchProfile = (profileId: string) => {
    if (profileId === activeProfile.id) return;
    soundEngine.playClick();
    setConfirmDeleteId(null);
    switchProfile(profileId);
  };

  const handleAddProfile = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canAddProfile) return;
    soundEngine.init();
    soundEngine.playPop();
    // 新增後 store 會自動切換到新檔案
    addProfile(newName, newAvatar);
    setNewName('');
    setConfirmDeleteId(null);
  };

  const handleDeleteProfile = (profileId: string) => {
    if (profiles.length <= 1 || profileId === activeProfile.id) return;
    if (confirmDeleteId !== profileId) {
      soundEngine.playGentleOops();
      setConfirmDeleteId(profileId);
      return;
    }
    soundEngine.playClick();
    deleteProfile(profileId);
    setConfirmDeleteId(null);
  };

  const handleEyeRest = (value: UserProgress['settings']['eyeRestMinutes']) => {
    soundEngine.playClick();
    updateSettings({ eyeRestMinutes: value });
  };

  const rateLabel =settings.speechRate <= 0.72 ? '很慢' : settings.speechRate <= 0.85 ? '慢慢的' : '一般';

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
          {/* ───── 小朋友檔案 ───── */}
          <section className="flex flex-col gap-3">
            <h3 className="text-xl font-extrabold text-[#4A3728]">
              <UiIcon name="family" className="h-7 w-7" /> 小朋友檔案
              <span className="ml-2 text-sm font-bold text-[#8A6A4F]">
                {profiles.length}/{MAX_PROFILES} 位
              </span>
            </h3>

            {/* 檔案列表：點選即可切換 */}
            <div className="grid gap-2 sm:grid-cols-2">
              {profiles.map((p) => {
                const avatar = AVATAR_BY_ID[p.avatar] ?? AVATARS[0];
                const isActive = p.id === activeProfile.id;
                const canDelete = profiles.length > 1 && !isActive;
                const confirming = confirmDeleteId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center gap-2 rounded-3xl border-3 p-2 pr-2.5 transition-colors ${
                      isActive ? 'border-[#6BCB77] bg-[#EFFBF0]' : 'border-[#FFE4B5] bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSwitchProfile(p.id)}
                      aria-pressed={isActive}
                      aria-label={isActive ? `目前使用：${p.name}` : `切換到 ${p.name}`}
                      className="btn-candy flex min-h-14 min-w-0 flex-1 items-center gap-2.5 rounded-2xl text-left"
                    >
                      <ExampleVisual emoji={avatar.emoji} alt={avatar.label} shape="circle" sizeClass="h-12 w-12" />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-lg font-extrabold text-[#4A3728]">{p.name}</span>
                        <span className="flex items-center gap-1 text-xs font-bold text-[#8A6A4F]">
                          <UiIcon name="star" className="h-4 w-4" /> {p.progress.stars} 顆
                          {isActive && (
                            <span className="ml-1 inline-flex items-center gap-0.5 rounded-full bg-[#6BCB77] px-2 py-0.5 text-white">
                              <Check className="h-3 w-3" strokeWidth={3.5} aria-hidden="true" />
                              使用中
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteProfile(p.id)}
                        aria-label={confirming ? `確定刪除 ${p.name} 的檔案？再按一次確認` : `刪除 ${p.name} 的檔案`}
                        className={`btn-candy flex h-11 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border-3 border-white px-3 text-sm font-extrabold text-white ${
                          confirming ? 'bg-[#E53935]' : 'bg-[#FF8A80]'
                        }`}
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={2.8} />
                        {confirming ? '確定？' : ''}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {confirmDeleteId && (
              <p className="text-sm font-bold text-[#D35445]">
                刪除後該位小朋友的星星、貼紙與學習紀錄都會消失，無法復原。
              </p>
            )}

            {/* 新增檔案 */}
            {canAddProfile ? (
              <form
                onSubmit={handleAddProfile}
                className="flex flex-col gap-3 rounded-3xl border-2 border-dashed border-[#FFD08A] bg-[#FFFBF2] p-3"
              >
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-bold text-[#8A6A4F]">新增小朋友（最多 {MAX_PROFILES} 位）</span>
                  <input
                    type="text"
                    value={newName}
                    maxLength={10}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="輸入名字，例如：小米"
                    className="h-12 rounded-2xl border-3 border-[#FFE4B5] bg-white px-4 text-lg font-bold text-[#4A3728] outline-none focus:border-[#FFB347]"
                  />
                </label>
                <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="選擇頭像">
                  {AVATARS.map((a) => {
                    const selected = newAvatar === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={a.label}
                        onClick={() => {
                          soundEngine.playClick();
                          setNewAvatar(a.id);
                        }}
                        className={`btn-candy flex flex-col items-center gap-1 rounded-2xl border-3 p-1.5 text-xs font-extrabold sm:text-sm ${
                          selected ? 'bg-white text-[#4A3728]' : 'border-transparent bg-white/60 text-[#8A6A4F]'
                        }`}
                        style={selected ? { borderColor: a.color } : undefined}
                      >
                        <ExampleVisual emoji={a.emoji} alt="" shape="circle" sizeClass="h-12 w-12 sm:h-14 sm:w-14" />
                        {a.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="submit"
                  className="btn-candy flex h-12 items-center justify-center gap-1.5 rounded-full border-4 border-white bg-[#6BCB77] px-5 text-base font-extrabold text-white"
                >
                  <Plus className="h-5 w-5" strokeWidth={3} />
                  新增檔案
                </button>
              </form>
            ) : (
              <p className="rounded-2xl bg-[#FFF3D6] px-4 py-2 text-sm font-bold text-[#B9771E]">
                已經有 {MAX_PROFILES} 位小朋友囉，若要新增請先刪除一個檔案。
              </p>
            )}
          </section>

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

          {/* ───── 護眼定時提醒 ───── */}
          <section className="flex flex-col gap-3">
            <h3 className="text-xl font-extrabold text-[#4A3728]">
              <UiIcon name="eyes" className="h-7 w-7" /> 護眼定時提醒
            </h3>
            <div className="flex flex-col gap-2 rounded-3xl border-2 border-[#FFE4B5] bg-white p-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="護眼定時提醒">
                {EYE_REST_OPTIONS.map((opt) => {
                  const selected = settings.eyeRestMinutes === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleEyeRest(opt.value)}
                      className={`btn-candy flex min-h-12 items-center justify-center gap-1 whitespace-nowrap rounded-2xl border-3 px-3 text-base font-extrabold ${
                        selected
                          ? 'border-[#4FB286] bg-[#E3F7E6] text-[#2E7D4F]'
                          : 'border-[#F0E3CE] bg-[#FFFDF8] text-[#6E5644]'
                      }`}
                    >
                      {selected && <Check className="h-4 w-4 shrink-0" strokeWidth={3.2} aria-hidden="true" />}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-sm font-bold text-[#8A6A4F]">
                {settings.eyeRestMinutes === 0
                  ? '目前關閉。開啟後，連續使用到設定時間會溫柔提醒小朋友休息眼睛。'
                  : `每連續使用 ${settings.eyeRestMinutes} 分鐘，會提醒小朋友看看遠方、休息一下眼睛。`}
              </p>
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
              會清除「{activeProfile.name}」的所有認識、描紅、遊戲紀錄、星星與貼紙（聲音與語速設定會保留），其他小朋友的檔案不受影響，無法復原。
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
