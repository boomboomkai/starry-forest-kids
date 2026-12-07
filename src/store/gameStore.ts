/**
 * 星星森林小樂園 — 遊戲進度狀態管理
 * 由 Claude 負責：以 React Context 提供全域進度，localStorage 持久化，
 * 同步音效引擎設定，並在達成條件時自動解鎖貼紙。
 *
 * 注意：本檔為 .ts（非 .tsx），因此 Provider 以 createElement 建立，不使用 JSX。
 */

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { IslandId, StickerItem, UserProgress } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { NUMBER_CHALLENGES, STICKERS_DATA, getItemById, getItemsByIsland } from '../data';

/** localStorage 儲存鍵值 */
const STORAGE_KEY = 'starry-forest-kids-progress-v1';

type Settings = UserProgress['settings'];

/** 預設設定（音量與音效引擎預設值一致，語速 0.8 適合幼兒） */
const DEFAULT_SETTINGS: Settings = {
  bgmEnabled: true,
  sfxEnabled: true,
  bgmVolume: 0.22,
  sfxVolume: 0.6,
  speechRate: 0.8,
  brushColor: '#FF7EB6',
  themeMode: 'dark',
};

function createDefaultProgress(settings: Settings = DEFAULT_SETTINGS): UserProgress {
  return {
    learnedIds: [],
    tracedIds: [],
    appliedIds: [],
    stars: 0,
    unlockedStickers: [],
    settings: { ...settings },
  };
}

// ───────── 資料清洗工具（避免舊版或被竄改的 localStorage 造成錯誤）─────────

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(new Set(value.filter((v): v is string => typeof v === 'string')));
}

function toNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function sanitizeSettings(raw: unknown): Settings {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  return {
    bgmEnabled: typeof s.bgmEnabled === 'boolean' ? s.bgmEnabled : DEFAULT_SETTINGS.bgmEnabled,
    sfxEnabled: typeof s.sfxEnabled === 'boolean' ? s.sfxEnabled : DEFAULT_SETTINGS.sfxEnabled,
    bgmVolume: clamp(toNumber(s.bgmVolume, DEFAULT_SETTINGS.bgmVolume), 0, 1),
    sfxVolume: clamp(toNumber(s.sfxVolume, DEFAULT_SETTINGS.sfxVolume), 0, 1),
    speechRate: clamp(toNumber(s.speechRate, DEFAULT_SETTINGS.speechRate), 0.65, 1.0),
    brushColor:
      typeof s.brushColor === 'string' && s.brushColor.trim() !== ''
        ? s.brushColor
        : DEFAULT_SETTINGS.brushColor,
    themeMode: s.themeMode === 'light' || s.themeMode === 'dark' ? s.themeMode : DEFAULT_SETTINGS.themeMode,
  };
}

function sanitizeProgress(raw: unknown): UserProgress {
  if (!raw || typeof raw !== 'object') return createDefaultProgress();
  const p = raw as Partial<Record<keyof UserProgress, unknown>>;
  return {
    learnedIds: toStringArray(p.learnedIds),
    tracedIds: toStringArray(p.tracedIds),
    appliedIds: toStringArray(p.appliedIds),
    stars: Math.max(0, Math.floor(toNumber(p.stars, 0))),
    unlockedStickers: toStringArray(p.unlockedStickers),
    settings: sanitizeSettings(p.settings),
  };
}

function loadProgress(): UserProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? sanitizeProgress(JSON.parse(raw)) : createDefaultProgress();
  } catch {
    return createDefaultProgress();
  }
}

function saveProgress(progress: UserProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // 無痕模式或空間不足時靜默失敗，不影響小朋友遊玩
  }
}

// ───────── 貼紙解鎖規則 ─────────

// 數字應用題 id 集合（應用遊戲可能以題目 id 呼叫 markApplied）
const NUMBER_CHALLENGE_IDS = new Set(NUMBER_CHALLENGES.map((c) => c.id));

/** 判斷某個 id 屬於哪座島（學習項目或數字應用題） */
function islandOf(id: string): IslandId | null {
  const item = getItemById(id);
  if (item) return item.island;
  if (NUMBER_CHALLENGE_IDS.has(id)) return 'numbers';
  return null;
}

function countByIsland(ids: string[], island: IslandId): number {
  return ids.reduce((n, id) => (islandOf(id) === island ? n + 1 : n), 0);
}

/** 是否已認識該島全部項目（資料為空時視為未達成） */
function learnedAll(p: UserProgress, island: IslandId): boolean {
  const items = getItemsByIsland(island);
  if (items.length === 0) return false;
  const learned = new Set(p.learnedIds);
  return items.every((item) => learned.has(item.id));
}

/** 貼紙 id → 解鎖條件 */
const STICKER_RULES: Record<string, (p: UserProgress) => boolean> = {
  // 注音島
  'stk-bpmf-first': (p) => countByIsland(p.learnedIds, 'bopomofo') >= 1,
  'stk-bpmf-learn10': (p) => countByIsland(p.learnedIds, 'bopomofo') >= 10,
  'stk-bpmf-trace10': (p) => countByIsland(p.tracedIds, 'bopomofo') >= 10,
  'stk-bpmf-apply10': (p) => countByIsland(p.appliedIds, 'bopomofo') >= 10,
  'stk-bpmf-all': (p) => learnedAll(p, 'bopomofo'),
  // 字母島
  'stk-abc-first': (p) => countByIsland(p.learnedIds, 'alphabet') >= 1,
  'stk-abc-learn10': (p) => countByIsland(p.learnedIds, 'alphabet') >= 10,
  'stk-abc-trace10': (p) => countByIsland(p.tracedIds, 'alphabet') >= 10,
  'stk-abc-apply10': (p) => countByIsland(p.appliedIds, 'alphabet') >= 10,
  'stk-abc-all': (p) => learnedAll(p, 'alphabet'),
  // 數字島
  'stk-num-first': (p) => countByIsland(p.learnedIds, 'numbers') >= 1,
  'stk-num-group1': (p) => ['num-1', 'num-2', 'num-3', 'num-4'].every((id) => p.learnedIds.includes(id)),
  'stk-num-trace5': (p) => countByIsland(p.tracedIds, 'numbers') >= 5,
  'stk-num-apply5': (p) => countByIsland(p.appliedIds, 'numbers') >= 5,
  'stk-num-all': (p) => learnedAll(p, 'numbers'),
  // 特別成就
  'stk-star-10': (p) => p.stars >= 10,
  'stk-explorer': (p) =>
    (['bopomofo', 'alphabet', 'numbers'] as IslandId[]).every((island) => countByIsland(p.learnedIds, island) >= 1),
  'stk-star-50': (p) => p.stars >= 50,
};

/**
 * 找出第一張「已達標但尚未解鎖」的貼紙。
 * 每次動作最多解鎖一張，讓每張貼紙都能有自己的慶祝畫面；
 * 若同時達成多張，其餘會在下一次動作時接續解鎖。
 */
function findNextUnlockable(p: UserProgress): StickerItem | null {
  const owned = new Set(p.unlockedStickers);
  for (const sticker of STICKERS_DATA) {
    if (owned.has(sticker.id)) continue;
    const rule = STICKER_RULES[sticker.id];
    if (rule && rule(p)) return sticker;
  }
  return null;
}

// ───────── Context 定義 ─────────

/** 進度動作的回傳結果 */
export interface ProgressActionResult {
  unlockedSticker: StickerItem | null;
}

export interface GameProgressContextValue {
  progress: UserProgress;
  markLearned: (id: string) => ProgressActionResult;
  markTraced: (id: string) => ProgressActionResult;
  markApplied: (id: string) => ProgressActionResult;
  addStars: (n: number) => ProgressActionResult;
  updateSettings: (partial: Partial<Settings>) => void;
  /** 清除學習進度、星星與貼紙（保留家長的音效與語速設定） */
  resetProgress: () => void;
}

const GameProgressContext = createContext<GameProgressContextValue | null>(null);

export function GameProgressProvider({ children }: { children?: ReactNode }) {
  const [progress, setProgress] = useState<UserProgress>(loadProgress);

  // 以 ref 保存最新進度，讓動作函式能同步計算並立即回傳解鎖結果
  const progressRef = useRef(progress);

  /** 套用更新：計算新進度 → 檢查貼紙解鎖 → 寫入狀態 */
  const commit = useCallback(
    (updater: (prev: UserProgress) => UserProgress): ProgressActionResult => {
      const prev = progressRef.current;
      let next = updater(prev);
      const unlocked = findNextUnlockable(next);
      if (unlocked) {
        next = { ...next, unlockedStickers: [...next.unlockedStickers, unlocked.id] };
        soundEngine.playStickerUnlock();
      }
      if (next !== prev) {
        progressRef.current = next;
        setProgress(next);
      }
      return { unlockedSticker: unlocked };
    },
    []
  );

  /** 產生「把 id 加入某個清單」的動作 */
  const addIdTo = useCallback(
    (key: 'learnedIds' | 'tracedIds' | 'appliedIds', id: string) =>
      commit((prev) => (prev[key].includes(id) ? prev : { ...prev, [key]: [...prev[key], id] })),
    [commit]
  );

  const markLearned = useCallback((id: string) => addIdTo('learnedIds', id), [addIdTo]);
  const markTraced = useCallback((id: string) => addIdTo('tracedIds', id), [addIdTo]);
  const markApplied = useCallback((id: string) => addIdTo('appliedIds', id), [addIdTo]);

  const addStars = useCallback(
    (n: number) => {
      const amount = Number.isFinite(n) ? Math.floor(n) : 0;
      return commit((prev) =>
        amount === 0 ? prev : { ...prev, stars: Math.max(0, prev.stars + amount) }
      );
    },
    [commit]
  );

  const updateSettings = useCallback((partial: Partial<Settings>) => {
    const prev = progressRef.current;
    const next: UserProgress = {
      ...prev,
      settings: sanitizeSettings({ ...prev.settings, ...partial }),
    };
    progressRef.current = next;
    setProgress(next);
  }, []);

  const resetProgress = useCallback(() => {
    const next = createDefaultProgress(progressRef.current.settings);
    progressRef.current = next;
    setProgress(next);
  }, []);

  // 進度變更時寫入 localStorage
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // 同步音效引擎設定（逐欄位監聽，避免調整音量時重啟背景音樂排程）
  const { bgmEnabled, sfxEnabled, bgmVolume, sfxVolume } = progress.settings;
  useEffect(() => {
    soundEngine.setBgmEnabled(bgmEnabled);
  }, [bgmEnabled]);
  useEffect(() => {
    soundEngine.setSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);
  useEffect(() => {
    soundEngine.setBgmVolume(bgmVolume);
  }, [bgmVolume]);
  useEffect(() => {
    soundEngine.setSfxVolume(sfxVolume);
  }, [sfxVolume]);

  const value = useMemo<GameProgressContextValue>(
    () => ({
      progress,
      markLearned,
      markTraced,
      markApplied,
      addStars,
      updateSettings,
      resetProgress,
    }),
    [progress, markLearned, markTraced, markApplied, addStars, updateSettings, resetProgress]
  );

  return createElement(GameProgressContext.Provider, { value }, children);
}

/** 取得遊戲進度與操作函式（必須在 GameProgressProvider 內使用） */
export function useGameProgress(): GameProgressContextValue {
  const ctx = useContext(GameProgressContext);
  if (!ctx) {
    throw new Error('useGameProgress 必須在 <GameProgressProvider> 內使用');
  }
  return ctx;
}
