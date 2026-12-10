/**
 * 星星森林小樂園 — 我的貼紙簿
 * 由 Claude 負責：
 * - 「我的貼紙牆」：展示全部 18 張貼紙，支援分類篩選；已解鎖的彩色發亮、點一下會跳動並朗讀歡呼，
 *   未解鎖的顯示剪影與取得提示。
 * - 「自由貼紙畫板」：在星空森林水彩畫布上自由擺放已解鎖貼紙，可選取移動、刪除與清空，
 *   所有變更自動存檔到目前小朋友的檔案。
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Move, Trash2, X } from 'lucide-react';
import type { PlacedSticker, StickerItem } from '../types/game';
import { useGameProgress } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { ExampleVisual } from './ExampleVisual';
import { STICKERS_DATA } from '../data';
import { getExampleImageUrl } from '../data/exampleImages';
import { EMOJI_TO_UI_ICON, UiIcon } from './UiIcon';

interface StickerBookProps {
  onBack: () => void;
}

type FilterId = 'all' | StickerItem['category'];
type TabId = 'wall' | 'canvas';

/** 分類頁籤（emoji 欄位僅作為水彩插畫查表鍵值，不直接顯示） */
const FILTERS: { id: FilterId; label: string; emoji: string; color: string }[] = [
  { id: 'all', label: '全部', emoji: '📒', color: '#FF9F45' },
  { id: 'bopomofo', label: '注音島', emoji: '🐱', color: '#FF7EB6' },
  { id: 'alphabet', label: '字母島', emoji: '🐶', color: '#4D96FF' },
  { id: 'numbers', label: '數字島', emoji: '🐰', color: '#6BCB77' },
  { id: 'special', label: '特別', emoji: '🌟', color: '#B388FF' },
];

/** 各分類貼紙底色 */
const CATEGORY_BG: Record<StickerItem['category'], string> = {
  bopomofo: '#FFE3EF',
  alphabet: '#E1EEFF',
  numbers: '#E3F7E6',
  special: '#F1E6FF',
};

/** 歡呼語輪替 */
const CHEERS = ['哇！', '好可愛！', '耶～', '太棒了！'];

/** 畫布上最多可放的貼紙數（與存檔清洗上限一致） */
const MAX_PLACED = 30;

/** 貼紙座標可用範圍（百分比，與存檔清洗規則一致，避免貼紙超出畫布） */
const X_RANGE: [number, number] = [8, 92];
const Y_RANGE: [number, number] = [12, 88];

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const STICKER_BY_ID = new Map(STICKERS_DATA.map((s) => [s.id, s]));

/** 貼紙水彩圖：優先使用水彩插畫，否則使用水彩 UI 圖示 */
const StickerArt: React.FC<{
  sticker: StickerItem;
  sizeClass: string;
  owned?: boolean;
  animKey?: string;
  animatePop?: boolean;
}> = ({ sticker, sizeClass, owned = true, animKey, animatePop = false }) => {
  const stickerIcon = EMOJI_TO_UI_ICON[sticker.emoji];
  if (!stickerIcon && getExampleImageUrl(undefined, sticker.emoji)) {
    return (
      <ExampleVisual
        emoji={sticker.emoji}
        alt={sticker.name}
        shape="circle"
        sizeClass={sizeClass}
        animKey={animKey}
        animatePop={animatePop}
        silhouette={!owned}
      />
    );
  }
  return (
    <UiIcon
      key={animKey}
      name={stickerIcon ?? 'star'}
      alt={sticker.name}
      className={`${sizeClass} ${animatePop ? 'animate-pop-in' : ''} ${owned ? '' : 'opacity-20 brightness-0'}`}
    />
  );
};

export const StickerBook: React.FC<StickerBookProps> = ({ onBack }) => {
  const { progress, setStickerCanvas } = useGameProgress();
  const rate = progress.settings.speechRate;
  const isDark = progress.settings.themeMode === 'dark';
  const [tab, setTab] = useState<TabId>('wall');
  const [filter, setFilter] = useState<FilterId>('all');
  const [tapped, setTapped] = useState<{ id: string; stamp: number } | null>(null);
  /** 畫板上目前選取（準備移動）的貼紙 */
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const owned = useMemo(() => new Set(progress.unlockedStickers), [progress.unlockedStickers]);
  const visible = useMemo(
    () => (filter === 'all' ? STICKERS_DATA : STICKERS_DATA.filter((s) => s.category === filter)),
    [filter]
  );
  const ownedCount = STICKERS_DATA.filter((s) => owned.has(s.id)).length;
  const ownedStickers = useMemo(() => STICKERS_DATA.filter((s) => owned.has(s.id)), [owned]);

  /** 畫布上的貼紙（只顯示仍存在於貼紙資料中的項目） */
  const placed = progress.stickerCanvas;
  const placedVisible = useMemo(
    () =>
      placed.flatMap((item) => {
        const sticker = STICKER_BY_ID.get(item.stickerId);
        return sticker ? [{ item, sticker }] : [];
      }),
    [placed]
  );
  const canvasFull = placed.length >= MAX_PLACED;

  // 離開貼紙簿時停止朗讀
  useEffect(() => () => speechEngine.stop(), []);

  // 選取的貼紙若已被移除（例如清空畫布或切換檔案），一併取消選取
  useEffect(() => {
    if (selectedId && !placed.some((p) => p.id === selectedId)) setSelectedId(null);
  }, [placed, selectedId]);

  const handleTab = (next: TabId) => {
    if (next === tab) return;
    soundEngine.playClick();
    setTab(next);
    setSelectedId(null);
    speechEngine.speak(next === 'wall' ? '我的貼紙牆' : '自由貼紙畫板', 'zh-TW', rate);
  };

  const handleFilter = (f: (typeof FILTERS)[number]) => {
    soundEngine.playClick();
    setFilter(f.id);
    speechEngine.speak(f.label, 'zh-TW', rate);
  };

  const handleSticker = (sticker: StickerItem) => {
    soundEngine.init();
    setTapped((prev) => ({ id: sticker.id, stamp: (prev?.stamp ?? 0) + 1 }));
    if (owned.has(sticker.id)) {
      soundEngine.playStarCollect();
      const cheer = CHEERS[Math.floor(Math.random() * CHEERS.length)];
      speechEngine.speak(`${cheer}${sticker.name}！${sticker.description}`, 'zh-TW', rate);
    } else {
      soundEngine.playGentleOops();
      speechEngine.speak(`這張貼紙還沒拿到喔，${sticker.unlockRequirement}，就可以得到它！`, 'zh-TW', rate);
    }
  };

  const handleBack = () => {
    soundEngine.playClick();
    onBack();
  };

  // ───────── 自由貼紙畫板操作（每次變更都自動存檔） ─────────

  const saveCanvas = (next: PlacedSticker[]) => {
    setStickerCanvas(next);
  };

  /** 從下方貼紙列加入一張貼紙到畫布（隨機落在中央區域，避免全部疊在一起） */
  const handleAddToCanvas = (sticker: StickerItem) => {
    soundEngine.init();
    if (canvasFull) {
      soundEngine.playGentleOops();
      speechEngine.speak('畫布貼滿囉，先拿掉幾張再貼吧！', 'zh-TW', rate);
      return;
    }
    soundEngine.playPop();
    const newItem: PlacedSticker = {
      id: `ps-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      stickerId: sticker.id,
      x: Math.round(25 + Math.random() * 50),
      y: Math.round(28 + Math.random() * 44),
    };
    saveCanvas([...placed, newItem]);
    setSelectedId(null);
  };

  /** 點畫布上的貼紙：選取／取消選取 */
  const handlePlacedTap = (e: React.MouseEvent, item: PlacedSticker) => {
    e.stopPropagation();
    soundEngine.playClick();
    setSelectedId((prev) => (prev === item.id ? null : item.id));
  };

  /** 已選取貼紙時，點畫布任一處把貼紙移過去 */
  const handleCanvasTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = clamp(((e.clientX - rect.left) / rect.width) * 100, X_RANGE[0], X_RANGE[1]);
    const y = clamp(((e.clientY - rect.top) / rect.height) * 100, Y_RANGE[0], Y_RANGE[1]);
    soundEngine.playPop();
    saveCanvas(
      placed.map((p) => (p.id === selectedId ? { ...p, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 } : p))
    );
    setSelectedId(null);
  };

  const handleRemovePlaced = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    soundEngine.playClick();
    saveCanvas(placed.filter((p) => p.id !== id));
    setSelectedId(null);
  };

  const handleClearCanvas = () => {
    if (placed.length === 0) return;
    soundEngine.playClick();
    saveCanvas([]);
    setSelectedId(null);
  };

  const bgUrl = `${import.meta.env.BASE_URL}assets/images/${isDark ? 'forest-bg-dark.jpg' : 'forest-bg.jpg'}`;

  return (
    <div className={`min-h-[100dvh] w-full ${isDark ? '' : 'bg-gradient-to-b from-[#FFF0D9] to-[#FFF9EC]'}`}>
      <div className="safe-pt safe-pb mx-auto flex w-full max-w-6xl flex-col gap-3.5 px-3 sm:gap-5 sm:px-5 lg:px-8 xl:max-w-7xl">
        {/* ───── 頂部 ───── */}
        <header className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={handleBack}
              aria-label="回到地圖"
              className="btn-candy flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-4 border-white bg-[#FFD166] text-[#6B4A1E] sm:h-16 sm:w-16"
            >
              <ArrowLeft className="h-7 w-7 sm:h-9 sm:w-9" strokeWidth={3} />
            </button>
            <h1 className="truncate text-2xl font-extrabold text-[#E0731B] sm:text-5xl"><UiIcon name="notebook" className="h-7 w-7 sm:h-10 sm:w-10" /> 我的貼紙簿</h1>
          </div>
          <div className="flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-4 border-[#FFE08A] bg-white px-3.5 text-lg font-extrabold text-[#E8A317] shadow-md sm:h-16 sm:gap-2 sm:px-5 sm:text-2xl">
            <UiIcon name="sparkle" className="animate-twinkle h-5 w-5 sm:h-7 sm:w-7" />
            {ownedCount}/{STICKERS_DATA.length}
          </div>
        </header>

        {/* ───── 雙頁籤：我的貼紙牆／自由貼紙畫板 ───── */}
        <div role="tablist" aria-label="貼紙簿頁面" className="grid grid-cols-2 gap-2 rounded-full border-4 border-white bg-white/70 p-1.5 shadow-md sm:gap-3">
          {(
            [
              { id: 'wall', label: '我的貼紙牆', icon: 'notebook', color: '#FF9F45' },
              { id: 'canvas', label: '自由貼紙畫板', icon: 'crayon', color: '#B388FF' },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTab(t.id)}
                className={`btn-candy flex h-12 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-base font-extrabold sm:h-14 sm:gap-2 sm:text-xl ${
                  active ? 'text-white shadow' : 'bg-transparent text-[#8A6A4F]'
                }`}
                style={active ? { backgroundColor: t.color } : undefined}
              >
                <UiIcon name={t.icon} className="h-6 w-6 sm:h-7 sm:w-7" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {tab === 'wall' ? (
          <>
            {/* ───── 分類篩選 ───── */}
            <nav className="flex gap-2.5 overflow-x-auto pb-3 pt-1 sm:gap-3" aria-label="貼紙分類">
              {FILTERS.map((f) => {
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleFilter(f)}
                    aria-pressed={active}
                    className={`btn-candy flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-4 border-white px-4 text-base font-extrabold sm:h-16 sm:gap-2 sm:px-5 sm:text-xl ${
                      active ? 'text-white' : 'bg-white/90 text-[#8A6A4F]'
                    }`}
                    style={active ? { backgroundColor: f.color } : undefined}
                  >
                    {f.id === 'all' || f.id === 'special' ? (
                      <UiIcon name={f.id === 'all' ? 'notebook' : 'star'} className="h-6 w-6 sm:h-7 sm:w-7" />
                    ) : (
                      <ExampleVisual emoji={f.emoji} shape="circle" sizeClass="h-6 w-6 sm:h-7 sm:w-7" />
                    )}
                    {f.label}
                  </button>
                );
              })}
            </nav>

            {/* ───── 貼紙格 ───── */}
            <section key={filter} className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {visible.map((sticker, idx) => {
                const isOwned = owned.has(sticker.id);
                const isTapped = tapped?.id === sticker.id;
                const visualKey = isTapped ? `tap-${tapped?.stamp}` : 'idle';
                return (
                  <div key={sticker.id} className="animate-pop-in" style={{ animationDelay: `${idx * 0.04}s`, opacity: 0 }}>
                    <button
                      type="button"
                      onClick={() => handleSticker(sticker)}
                      aria-label={isOwned ? sticker.name : `還沒得到的貼紙：${sticker.unlockRequirement}`}
                      className={`btn-candy flex h-full w-full flex-col items-center gap-2 rounded-[2rem] border-4 p-4 text-center ${
                        isOwned ? 'storybook-card' : 'border-dashed border-[#E2D3BE] bg-white/60'
                      }`}
                      style={isOwned ? { backgroundColor: CATEGORY_BG[sticker.category] } : undefined}
                    >
                      <div className="relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
                        {isOwned && (
                          <UiIcon name="sparkle" className="animate-twinkle absolute -right-1 -top-1 h-6 w-6" />
                        )}
                        <StickerArt
                          sticker={sticker}
                          sizeClass="h-20 w-20 sm:h-24 sm:w-24"
                          owned={isOwned}
                          animKey={visualKey}
                          animatePop={isTapped}
                        />
                        {!isOwned && (
                          <span className="absolute text-4xl font-extrabold text-[#B9A089]" aria-hidden>
                            ?
                          </span>
                        )}
                      </div>

                      {isOwned ? (
                        <>
                          <span className="text-xl font-extrabold text-[#4A3728]">{sticker.name}</span>
                          <span className="text-sm font-bold text-[#8A6A4F]">{sticker.description}</span>
                        </>
                      ) : (
                        <>
                          <span className="text-xl font-extrabold text-[#B9A089]"><UiIcon name="lock" className="h-5 w-5" /> 神秘貼紙</span>
                          <span className="rounded-2xl bg-[#FFF3D6] px-3 py-1 text-sm font-bold text-[#B9771E]">
                            <UiIcon name="bulb" className="h-4 w-4" /> {sticker.unlockRequirement}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </section>
          </>
        ) : (
          <section className="flex flex-col gap-3 sm:gap-4" aria-label="自由貼紙畫板">
            {/* ───── 操作提示與清空按鈕 ───── */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="theme-surface-subtext flex min-w-0 items-center gap-1.5 text-sm font-bold text-[#8A6A4F] sm:text-lg">
                {selectedId ? (
                  <>
                    <Move className="h-5 w-5 shrink-0 text-[#B388FF]" strokeWidth={2.8} aria-hidden="true" />
                    點畫布任何地方，把貼紙搬過去！
                  </>
                ) : (
                  <>
                    <UiIcon name="wand" className="h-5 w-5" />
                    點下面的貼紙貼上去，點畫布上的貼紙可以搬家喔！
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={handleClearCanvas}
                disabled={placed.length === 0}
                className="btn-candy flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-4 border-white bg-[#FF8A80] px-4 text-sm font-extrabold text-white disabled:pointer-events-none disabled:opacity-40 sm:h-14 sm:text-lg"
              >
                <UiIcon name="broom" className="h-5 w-5 sm:h-6 sm:w-6" />
                清空畫布
              </button>
            </div>

            {/* ───── 星空森林水彩畫布 ───── */}
            <div
              onClick={handleCanvasTap}
              role="application"
              aria-label={selectedId ? '畫布：點一下把選取的貼紙移到這裡' : '星空森林貼紙畫布'}
              className={`relative aspect-[16/10] w-full overflow-hidden rounded-[2rem] border-4 border-white bg-cover bg-center shadow-lg ${
                selectedId ? 'cursor-crosshair' : ''
              }`}
              style={{ backgroundImage: `url(${bgUrl})` }}
            >
              {placedVisible.length === 0 && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                  <span className="rounded-full bg-white/85 px-4 py-2 text-center text-base font-extrabold text-[#8A6A4F] shadow sm:text-2xl">
                    <UiIcon name="sparkle" className="h-6 w-6 sm:h-8 sm:w-8" /> 把喜歡的貼紙貼到森林裡吧！
                  </span>
                </div>
              )}

              {placedVisible.map(({ item, sticker }) => {
                const isSelected = selectedId === item.id;
                return (
                  <div
                    key={item.id}
                    className="absolute -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-300 ease-out"
                    style={{ left: `${item.x}%`, top: `${item.y}%`, zIndex: isSelected ? 20 : 10 }}
                  >
                    <button
                      type="button"
                      onClick={(e) => handlePlacedTap(e, item)}
                      aria-pressed={isSelected}
                      aria-label={isSelected ? `已選取${sticker.name}，點畫布移動` : `選取${sticker.name}`}
                      className={`flex items-center justify-center rounded-full transition-transform ${
                        isSelected ? 'scale-115 ring-4 ring-[#FFD166] ring-offset-2 ring-offset-transparent animate-pulse' : 'hover:scale-105'
                      }`}
                    >
                      <StickerArt sticker={sticker} sizeClass="h-14 w-14 sm:h-20 sm:w-20 lg:h-24 lg:w-24" />
                    </button>
                    {isSelected && (
                      <button
                        type="button"
                        onClick={(e) => handleRemovePlaced(e, item.id)}
                        aria-label={`拿掉${sticker.name}`}
                        className="btn-candy absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border-3 border-white bg-[#FF6B6B] text-white shadow-md sm:h-9 sm:w-9"
                      >
                        <X className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={3.2} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* ───── 已解鎖貼紙列 ───── */}
            <div className="storybook-card flex flex-col gap-2 rounded-[2rem] p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#4A3728] sm:text-xl">
                  <UiIcon name="notebook" className="h-6 w-6" /> 我的貼紙
                </h2>
                <span className="whitespace-nowrap text-sm font-bold text-[#8A6A4F] sm:text-base">
                  已貼 {placed.length}/{MAX_PLACED}
                </span>
              </div>
              {ownedStickers.length > 0 ? (
                <div className="flex gap-2.5 overflow-x-auto pb-2 pt-1 sm:gap-3">
                  {ownedStickers.map((sticker) => (
                    <button
                      key={sticker.id}
                      type="button"
                      onClick={() => handleAddToCanvas(sticker)}
                      disabled={canvasFull}
                      aria-label={`把${sticker.name}貼到畫布上`}
                      className="btn-candy flex w-20 shrink-0 flex-col items-center gap-1 rounded-3xl border-4 border-white p-2 disabled:opacity-40 sm:w-24"
                      style={{ backgroundColor: CATEGORY_BG[sticker.category] }}
                    >
                      <StickerArt sticker={sticker} sizeClass="h-12 w-12 sm:h-16 sm:w-16" />
                      <span className="w-full truncate text-center text-xs font-extrabold text-[#4A3728] sm:text-sm">
                        {sticker.name}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="py-3 text-center text-base font-bold text-[#8A6A4F] sm:text-lg">
                  <UiIcon name="lock" className="h-5 w-5" /> 還沒有貼紙喔！去島上學習、聽故事，就能拿到貼紙來畫畫。
                </p>
              )}
              {canvasFull && (
                <p className="flex items-center gap-1.5 text-sm font-bold text-[#D35445]">
                  <Trash2 className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
                  畫布貼滿囉！點選貼紙後按紅色小叉叉可以拿掉。
                </p>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default StickerBook;
