/**
 * 星星森林小樂園 — 遊戲進度與多小孩檔案狀態管理
 * 支援：
 * - 多小孩檔案建立／切換／更名（自動相容舊版單人 localStorage 資料）
 * - 每日小花園任務（聽故事、練習寫、玩遊戲）與連續簽到花朵獎勵
 * - 繪本已讀進度徽章、錯題溫柔複習清單、自由貼紙畫板存檔
 * - 護眼定時設定與自動貼紙解鎖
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
import type {
  ChildAvatarId,
  ChildProfile,
  DailyQuestProgress,
  IslandId,
  PlacedSticker,
  StickerItem,
  UserProgress,
} from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { NUMBER_CHALLENGES, STICKERS_DATA, getItemById, getItemsByIsland } from '../data';

/** 舊版單人 localStorage 鍵值（自動遷移用） */
const LEGACY_STORAGE_KEY = 'starry-forest-kids-progress-v1';
/** 新版多檔案 localStorage 鍵值 */
const PROFILES_STORAGE_KEY = 'starry-forest-kids-profiles-v2';

type Settings = UserProgress['settings'];
export type DailyTaskKind = 'story' | 'trace' | 'game';

interface ProfilesStoreState {
  activeProfileId: string;
  profiles: ChildProfile[];
}

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 預設設定（音量與音效引擎預設值一致，語速 0.8 適合幼兒，預設深色星空） */
const DEFAULT_SETTINGS: Settings = {
  bgmEnabled: true,
  sfxEnabled: true,
  bgmVolume: 0.22,
  sfxVolume: 0.6,
  speechRate: 0.8,
  brushColor: '#FF7EB6',
  themeMode: 'dark',
  eyeRestMinutes: 0,
};

function createDefaultDailyQuest(): DailyQuestProgress {
  return {
    date: getTodayKey(),
    storyDone: false,
    traceDone: false,
    gameDone: false,
    streak: 0,
    flowers: 0,
    rewardClaimed: false,
  };
}

function createDefaultProgress(settings: Settings = DEFAULT_SETTINGS): UserProgress {
  return {
    learnedIds: [],
    tracedIds: [],
    appliedIds: [],
    readStoryIds: [],
    reviewIds: [],
    dailyQuest: createDefaultDailyQuest(),
    stickerCanvas: [],
    stars: 0,
    unlockedStickers: [],
    settings: { ...settings },
  };
}

// ───────── 資料清洗工具 ─────────

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(new Set(value.filter((v): v is string => typeof v === 'string')));
}

function toNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function sanitizeDailyQuest(raw: unknown): DailyQuestProgress {
  const today = getTodayKey();
  if (!raw || typeof raw !== 'object') return createDefaultDailyQuest();
  const d = raw as Partial<DailyQuestProgress>;
  const flowers = Math.max(0, Math.floor(toNumber(d.flowers, 0)));
  const prevStreak = Math.max(0, Math.floor(toNumber(d.streak, 0)));

  if (d.date === today) {
    return {
      date: today,
      storyDone: Boolean(d.storyDone),
      traceDone: Boolean(d.traceDone),
      gameDone: Boolean(d.gameDone),
      streak: prevStreak,
      flowers,
      rewardClaimed: Boolean(d.rewardClaimed),
    };
  }
  // 跨日後重置今日勾選；若昨天有完成任務則延續連續天數，否則歸零
  const keptStreak = d.date === getYesterdayKey() && d.rewardClaimed ? prevStreak : 0;
  return {
    date: today,
    storyDone: false,
    traceDone: false,
    gameDone: false,
    streak: keptStreak,
    flowers,
    rewardClaimed: false,
  };
}

function sanitizeStickerCanvas(raw: unknown): PlacedSticker[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 30)
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `ps-${idx}`,
      stickerId: typeof item.stickerId === 'string' ? item.stickerId : '',
      x: clamp(toNumber(item.x, 50), 8, 92),
      y: clamp(toNumber(item.y, 50), 12, 88),
    }))
    .filter((item) => item.stickerId !== '');
}

function sanitizeSettings(raw: unknown): Settings {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  const eyeRaw = toNumber(s.eyeRestMinutes, DEFAULT_SETTINGS.eyeRestMinutes);
  const eyeRestMinutes: Settings['eyeRestMinutes'] =
    eyeRaw === 15 || eyeRaw === 20 || eyeRaw === 30 ? eyeRaw : 0;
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
    eyeRestMinutes,
  };
}

function sanitizeProgress(raw: unknown): UserProgress {
  if (!raw || typeof raw !== 'object') return createDefaultProgress();
  const p = raw as Partial<Record<keyof UserProgress, unknown>>;
  return {
    learnedIds: toStringArray(p.learnedIds),
    tracedIds: toStringArray(p.tracedIds),
    appliedIds: toStringArray(p.appliedIds),
    readStoryIds: toStringArray(p.readStoryIds),
    reviewIds: toStringArray(p.reviewIds).slice(0, 12),
    dailyQuest: sanitizeDailyQuest(p.dailyQuest),
    stickerCanvas: sanitizeStickerCanvas(p.stickerCanvas),
    stars: Math.max(0, Math.floor(toNumber(p.stars, 0))),
    unlockedStickers: toStringArray(p.unlockedStickers),
    settings: sanitizeSettings(p.settings),
  };
}

function sanitizeAvatar(raw: unknown): ChildAvatarId {
  return raw === 'bear' || raw === 'owl' || raw === 'bunny' || raw === 'cat' ? raw : 'bear';
}

function createDefaultStore(): ProfilesStoreState {
  return {
    activeProfileId: 'kid-1',
    profiles: [
      {
        id: 'kid-1',
        name: '小寶貝',
        avatar: 'bear',
        progress: createDefaultProgress(),
      },
    ],
  };
}

function loadStore(): ProfilesStoreState {
  if (typeof window === 'undefined') return createDefaultStore();
  try {
    const rawV2 = window.localStorage.getItem(PROFILES_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<ProfilesStoreState>;
      if (Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        const profiles: ChildProfile[] = parsed.profiles
          .filter((p): p is ChildProfile => Boolean(p && typeof p === 'object' && typeof p.id === 'string'))
          .slice(0, 5)
          .map((p, idx) => ({
            id: p.id || `kid-${idx + 1}`,
            name: typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 10) : `寶貝 ${idx + 1}`,
            avatar: sanitizeAvatar(p.avatar),
            progress: sanitizeProgress(p.progress),
          }));
        if (profiles.length > 0) {
          const activeId = profiles.some((p) => p.id === parsed.activeProfileId)
            ? (parsed.activeProfileId as string)
            : profiles[0].id;
          return { activeProfileId: activeId, profiles };
        }
      }
    }
    // 自動無痛遷移舊版單人進度
    const rawLegacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      return {
        activeProfileId: 'kid-1',
        profiles: [
          {
            id: 'kid-1',
            name: '小寶貝',
            avatar: 'bear',
            progress: sanitizeProgress(JSON.parse(rawLegacy)),
          },
        ],
      };
    }
  } catch {
    // 讀取失敗時使用預設值
  }
  return createDefaultStore();
}

function saveStore(state: ProfilesStoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 無痕模式或空間不足時靜默失敗
  }
}

// ───────── 貼紙解鎖規則 ─────────

const NUMBER_CHALLENGE_IDS = new Set(NUMBER_CHALLENGES.map((c) => c.id));

function islandOf(id: string): IslandId | null {
  const item = getItemById(id);
  if (item) return item.island;
  if (NUMBER_CHALLENGE_IDS.has(id) || id.startsWith('dyn-num-')) return 'numbers';
  return null;
}

function countByIsland(ids: string[], island: IslandId): number {
  return ids.reduce((n, id) => (islandOf(id) === island ? n + 1 : n), 0);
}

function learnedAll(p: UserProgress, island: IslandId): boolean {
  const items = getItemsByIsland(island);
  if (items.length === 0) return false;
  const learned = new Set(p.learnedIds);
  return items.every((item) => learned.has(item.id));
}

const STICKER_RULES: Record<string, (p: UserProgress) => boolean> = {
  'stk-bpmf-first': (p) => countByIsland(p.learnedIds, 'bopomofo') >= 1,
  'stk-bpmf-learn10': (p) => countByIsland(p.learnedIds, 'bopomofo') >= 10,
  'stk-bpmf-trace10': (p) => countByIsland(p.tracedIds, 'bopomofo') >= 10,
  'stk-bpmf-apply10': (p) => countByIsland(p.appliedIds, 'bopomofo') >= 10,
  'stk-bpmf-all': (p) => learnedAll(p, 'bopomofo'),
  'stk-abc-first': (p) => countByIsland(p.learnedIds, 'alphabet') >= 1,
  'stk-abc-learn10': (p) => countByIsland(p.learnedIds, 'alphabet') >= 10,
  'stk-abc-trace10': (p) => countByIsland(p.tracedIds, 'alphabet') >= 10,
  'stk-abc-apply10': (p) => countByIsland(p.appliedIds, 'alphabet') >= 10,
  'stk-abc-all': (p) => learnedAll(p, 'alphabet'),
  'stk-num-first': (p) => countByIsland(p.learnedIds, 'numbers') >= 1,
  'stk-num-group1': (p) => ['num-1', 'num-2', 'num-3', 'num-4'].every((id) => p.learnedIds.includes(id)),
  'stk-num-trace5': (p) => countByIsland(p.tracedIds, 'numbers') >= 5,
  'stk-num-apply5': (p) => countByIsland(p.appliedIds, 'numbers') >= 5,
  'stk-num-all': (p) => learnedAll(p, 'numbers'),
  'stk-star-10': (p) => p.stars >= 10,
  'stk-explorer': (p) =>
    (['bopomofo', 'alphabet', 'numbers'] as IslandId[]).every((island) => countByIsland(p.learnedIds, island) >= 1),
  'stk-star-50': (p) => p.stars >= 50,
};

function findNextUnlockable(p: UserProgress): StickerItem | null {
  const owned = new Set(p.unlockedStickers);
  for (const sticker of STICKERS_DATA) {
    if (owned.has(sticker.id)) continue;
    const rule = STICKER_RULES[sticker.id];
    if (rule && rule(p)) return sticker;
  }
  return null;
}

/** 勾選一項今日任務，若三項皆達成則自動綻放一朵水彩花並送出 3 顆星星 */
function applyDailyTask(prev: UserProgress, kind: DailyTaskKind): UserProgress {
  const dq = sanitizeDailyQuest(prev.dailyQuest);
  const nextDq: DailyQuestProgress = {
    ...dq,
    storyDone: dq.storyDone || kind === 'story',
    traceDone: dq.traceDone || kind === 'trace',
    gameDone: dq.gameDone || kind === 'game',
  };
  let bonusStars = 0;
  if (nextDq.storyDone && nextDq.traceDone && nextDq.gameDone && !nextDq.rewardClaimed) {
    nextDq.rewardClaimed = true;
    nextDq.flowers += 1;
    nextDq.streak += 1;
    bonusStars = 3;
  }
  return {
    ...prev,
    dailyQuest: nextDq,
    stars: prev.stars + bonusStars,
  };
}

// ───────── Context 定義 ─────────

export interface ProgressActionResult {
  unlockedSticker: StickerItem | null;
}

export interface GameProgressContextValue {
  progress: UserProgress;
  profiles: ChildProfile[];
  activeProfile: ChildProfile;
  switchProfile: (profileId: string) => void;
  addProfile: (name: string, avatar: ChildAvatarId) => void;
  renameProfile: (profileId: string, name: string) => void;
  deleteProfile: (profileId: string) => void;
  markLearned: (id: string) => ProgressActionResult;
  markTraced: (id: string) => ProgressActionResult;
  markApplied: (id: string) => ProgressActionResult;
  markStoryRead: (storyId: string) => ProgressActionResult;
  markDailyTask: (kind: DailyTaskKind) => ProgressActionResult;
  recordMistake: (itemId: string) => void;
  resolveMistake: (itemId: string) => void;
  setStickerCanvas: (placed: PlacedSticker[]) => void;
  addStars: (n: number) => ProgressActionResult;
  updateSettings: (partial: Partial<Settings>) => void;
  resetProgress: () => void;
}

const GameProgressContext = createContext<GameProgressContextValue | null>(null);

export function GameProgressProvider({ children }: { children?: ReactNode }) {
  const [store, setStore] = useState<ProfilesStoreState>(loadStore);
  const storeRef = useRef(store);

  const activeProfile = useMemo(
    () => store.profiles.find((p) => p.id === store.activeProfileId) ?? store.profiles[0],
    [store]
  );
  const progress = activeProfile.progress;

  /** 更新目前作用中檔案的進度並檢查貼紙解鎖 */
  const commit = useCallback(
    (updater: (prev: UserProgress) => UserProgress): ProgressActionResult => {
      const curStore = storeRef.current;
      const idx = curStore.profiles.findIndex((p) => p.id === curStore.activeProfileId);
      const targetIdx = idx >= 0 ? idx : 0;
      const prev = curStore.profiles[targetIdx].progress;
      let next = updater(prev);
      const unlocked = findNextUnlockable(next);
      if (unlocked) {
        next = { ...next, unlockedStickers: [...next.unlockedStickers, unlocked.id] };
        soundEngine.playStickerUnlock();
      }
      if (next !== prev) {
        const nextProfiles = curStore.profiles.map((p, i) =>
          i === targetIdx ? { ...p, progress: next } : p
        );
        const nextStore: ProfilesStoreState = { ...curStore, profiles: nextProfiles };
        storeRef.current = nextStore;
        setStore(nextStore);
      }
      return { unlockedSticker: unlocked };
    },
    []
  );

  const markLearned = useCallback(
    (id: string) =>
      commit((prev) => (prev.learnedIds.includes(id) ? prev : { ...prev, learnedIds: [...prev.learnedIds, id] })),
    [commit]
  );

  const markTraced = useCallback(
    (id: string) =>
      commit((prev) => {
        const withId = prev.tracedIds.includes(id) ? prev : { ...prev, tracedIds: [...prev.tracedIds, id] };
        return applyDailyTask(withId, 'trace');
      }),
    [commit]
  );

  const markApplied = useCallback(
    (id: string) =>
      commit((prev) => {
        const withId = prev.appliedIds.includes(id) ? prev : { ...prev, appliedIds: [...prev.appliedIds, id] };
        return applyDailyTask(withId, 'game');
      }),
    [commit]
  );

  const markStoryRead = useCallback(
    (storyId: string) =>
      commit((prev) => {
        const withId = prev.readStoryIds.includes(storyId)
          ? prev
          : { ...prev, readStoryIds: [...prev.readStoryIds, storyId] };
        return applyDailyTask(withId, 'story');
      }),
    [commit]
  );

  const markDailyTask = useCallback(
    (kind: DailyTaskKind) => commit((prev) => applyDailyTask(prev, kind)),
    [commit]
  );

  const recordMistake = useCallback(
    (itemId: string) => {
      if (!getItemById(itemId)) return;
      commit((prev) => {
        const filtered = prev.reviewIds.filter((id) => id !== itemId);
        return { ...prev, reviewIds: [itemId, ...filtered].slice(0, 12) };
      });
    },
    [commit]
  );

  const resolveMistake = useCallback(
    (itemId: string) => {
      commit((prev) =>
        prev.reviewIds.includes(itemId)
          ? { ...prev, reviewIds: prev.reviewIds.filter((id) => id !== itemId) }
          : prev
      );
    },
    [commit]
  );

  const setStickerCanvas = useCallback(
    (placed: PlacedSticker[]) => {
      commit((prev) => ({ ...prev, stickerCanvas: sanitizeStickerCanvas(placed) }));
    },
    [commit]
  );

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
    const curStore = storeRef.current;
    // 主題、護眼與聲音設定同步套用到目前檔案
    const nextProfiles = curStore.profiles.map((p) =>
      p.id === curStore.activeProfileId
        ? { ...p, progress: { ...p.progress, settings: sanitizeSettings({ ...p.progress.settings, ...partial }) } }
        : p
    );
    const nextStore: ProfilesStoreState = { ...curStore, profiles: nextProfiles };
    storeRef.current = nextStore;
    setStore(nextStore);
  }, []);

  const resetProgress = useCallback(() => {
    commit((prev) => createDefaultProgress(prev.settings));
  }, [commit]);

  const switchProfile = useCallback((profileId: string) => {
    const curStore = storeRef.current;
    if (!curStore.profiles.some((p) => p.id === profileId)) return;
    const nextStore: ProfilesStoreState = { ...curStore, activeProfileId: profileId };
    storeRef.current = nextStore;
    setStore(nextStore);
  }, []);

  const addProfile = useCallback((name: string, avatar: ChildAvatarId) => {
    const curStore = storeRef.current;
    if (curStore.profiles.length >= 5) return;
    const currentSettings =
      curStore.profiles.find((p) => p.id === curStore.activeProfileId)?.progress.settings ?? DEFAULT_SETTINGS;
    const id = `kid-${Date.now().toString(36)}`;
    const cleanName = name.trim().slice(0, 10) || `寶貝 ${curStore.profiles.length + 1}`;
    const newProfile: ChildProfile = {
      id,
      name: cleanName,
      avatar: sanitizeAvatar(avatar),
      progress: createDefaultProgress(currentSettings),
    };
    const nextStore: ProfilesStoreState = {
      activeProfileId: id,
      profiles: [...curStore.profiles, newProfile],
    };
    storeRef.current = nextStore;
    setStore(nextStore);
  }, []);

  const renameProfile = useCallback((profileId: string, name: string) => {
    const clean = name.trim().slice(0, 10);
    if (!clean) return;
    const curStore = storeRef.current;
    const nextStore: ProfilesStoreState = {
      ...curStore,
      profiles: curStore.profiles.map((p) => (p.id === profileId ? { ...p, name: clean } : p)),
    };
    storeRef.current = nextStore;
    setStore(nextStore);
  }, []);

  const deleteProfile = useCallback((profileId: string) => {
    const curStore = storeRef.current;
    if (curStore.profiles.length <= 1) return;
    const remaining = curStore.profiles.filter((p) => p.id !== profileId);
    const nextActive =
      curStore.activeProfileId === profileId ? remaining[0].id : curStore.activeProfileId;
    const nextStore: ProfilesStoreState = {
      activeProfileId: nextActive,
      profiles: remaining,
    };
    storeRef.current = nextStore;
    setStore(nextStore);
  }, []);

  useEffect(() => {
    saveStore(store);
  }, [store]);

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
      profiles: store.profiles,
      activeProfile,
      switchProfile,
      addProfile,
      renameProfile,
      deleteProfile,
      markLearned,
      markTraced,
      markApplied,
      markStoryRead,
      markDailyTask,
      recordMistake,
      resolveMistake,
      setStickerCanvas,
      addStars,
      updateSettings,
      resetProgress,
    }),
    [
      progress,
      store.profiles,
      activeProfile,
      switchProfile,
      addProfile,
      renameProfile,
      deleteProfile,
      markLearned,
      markTraced,
      markApplied,
      markStoryRead,
      markDailyTask,
      recordMistake,
      resolveMistake,
      setStickerCanvas,
      addStars,
      updateSettings,
      resetProgress,
    ]
  );

  return createElement(GameProgressContext.Provider, { value }, children);
}

export function useGameProgress(): GameProgressContextValue {
  const ctx = useContext(GameProgressContext);
  if (!ctx) {
    throw new Error('useGameProgress 必須在 <GameProgressProvider> 內使用');
  }
  return ctx;
}
