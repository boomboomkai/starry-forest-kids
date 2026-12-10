/**
 * 星星森林小樂園 — 三方 AI 協作共用型別契約
 * 由 Antigravity 定義，Claude 與 Codex 嚴格遵守此介面
 */

export type IslandId = 'bopomofo' | 'alphabet' | 'numbers';

export type ActivityMode = 'learn' | 'trace' | 'bubble' | 'apply';

/** 正規化座標點（範圍 0..100，對應正方形書寫畫布） */
export interface StrokePoint {
  x: number;
  y: number;
}

/** 單一筆畫定義（起點至終點的折線點列） */
export interface StrokePath {
  /** 筆畫點列（至少 2 點，範圍 0..100） */
  points: StrokePoint[];
  /** 筆順口訣提示（給家長或語音朗讀，例如「由上往下畫直線」） */
  hint?: string;
}

/** 單字／生活詞彙範例 */
export interface ExampleWord {
  /** 顯示文字，如「爸爸」或「Apple」 */
  word: string;
  /** 補充讀音或翻譯，如「ㄅㄚˋ ㄅㄚ˙」或「蘋果」 */
  subtext: string;
  /** 語音朗讀用文字 */
  speechText: string;
  /** 可愛圖示 Emoji */
  emoji: string;
  /** 朗讀語言 */
  lang: 'zh-TW' | 'en-US';
}

/** 通用學習項目（涵蓋注音、英文字母、數字） */
export interface LearningItem {
  id: string;
  island: IslandId;
  /** 群組編號（從 1 開始，方便 3-5 歲分組遊玩） */
  group: number;
  /** 群組名稱，如「第一站：ㄅㄆㄇㄈ」 */
  groupName: string;
  /** 主顯示符號，如「ㄅ」、「A」、「1」 */
  symbol: string;
  /** 副顯示符號（例如英文小寫 'a'，數字中文 '一'） */
  secondarySymbol?: string;
  /** 符號名稱（唸出來給小朋友聽） */
  name: string;
  /** 發音文字（供 TTS 朗讀該符號） */
  speechText: string;
  /** 英文 Phonics 自然發音提示（僅 alphabet） */
  phonicsText?: string;
  /** 語音語言 */
  lang: 'zh-TW' | 'en-US';
  /** 主題代表色（Hex） */
  color: string;
  /** 代表可愛圖示 Emoji */
  emoji: string;
  /** 可愛小口訣／介紹語（唸給 3-5 歲小朋友聽） */
  storyHint: string;
  /** 標準筆畫路徑（座標 0..100） */
  strokes: StrokePath[];
  /** 副符號筆畫路徑（例如英文小寫） */
  secondaryStrokes?: StrokePath[];
  /** 生活範例詞彙（每項 2~3 個） */
  examples: ExampleWord[];
  /** 數字專屬數值（1..10） */
  numericValue?: number;
  /** 數字專屬計數物品名稱，如「顆草莓」 */
  countUnit?: string;
}

/** 數字應用概念題（多與少、數數餵食、簡單圖像加法） */
export interface NumberChallenge {
  id: string;
  type: 'count-feed' | 'compare-more' | 'simple-add' | 'find-missing' | 'count-select';
  prompt: string;
  speechPrompt: string;
  emoji: string;
  targetNumber: number;
  /** 選項或題目視覺參數 */
  leftCount?: number;
  rightCount?: number;
  options: number[];
  animal: 'bear' | 'bunny' | 'fox' | 'owl';
  /** 動態題目用的分段語音序列（全部使用預錄短句，確保 100% 有聲） */
  speechParts?: string[];
}

/** 貼紙獎勵項目 */
export interface StickerItem {
  id: string;
  name: string;
  emoji: string;
  category: IslandId | 'special';
  description: string;
  unlockRequirement: string;
}

/** 每日任務與小花園進度 */
export interface DailyQuestProgress {
  /** 任務日期 YYYY-MM-DD */
  date: string;
  storyDone: boolean;
  traceDone: boolean;
  gameDone: boolean;
  /** 連續達標天數 */
  streak: number;
  /** 累積種出的水彩花朵數 */
  flowers: number;
  /** 今日是否已領取花朵獎勵 */
  rewardClaimed: boolean;
}

/** 貼紙畫板上擺放的貼紙 */
export interface PlacedSticker {
  id: string;
  stickerId: string;
  x: number;
  y: number;
}

/** 小朋友檔案頭像類型 */
export type ChildAvatarId = 'bear' | 'owl' | 'bunny' | 'cat';

/** 使用者進度與設定 */
export interface UserProgress {
  /** 已認識的項目 ID */
  learnedIds: string[];
  /** 已完成描紅書寫的項目 ID */
  tracedIds: string[];
  /** 已透過應用遊戲通關的項目 ID */
  appliedIds: string[];
  /** 已讀完的繪本 ID */
  readStoryIds: string[];
  /** 待溫柔複習的項目 ID（答錯時加入，答對時移出） */
  reviewIds: string[];
  /** 每日小花園任務進度 */
  dailyQuest: DailyQuestProgress;
  /** 自由貼紙畫板擺放紀錄 */
  stickerCanvas: PlacedSticker[];
  /** 總星星數 */
  stars: number;
  /** 已解鎖貼紙 ID */
  unlockedStickers: string[];
  /** 偏好設定 */
  settings: {
    bgmEnabled: boolean;
    sfxEnabled: boolean;
    bgmVolume: number;
    sfxVolume: number;
    speechRate: number; // 0.65 ~ 1.0，預設 0.8 適合幼兒
    brushColor: string;
    /** 背景主題模式：預設深色星空（dark），可切換為淺色晴天（light） */
    themeMode: 'dark' | 'light';
    /** 護眼定時提醒（分鐘，0 代表關閉） */
    eyeRestMinutes: 0 | 15 | 20 | 30;
  };
}

/** 多小孩檔案結構 */
export interface ChildProfile {
  id: string;
  name: string;
  avatar: ChildAvatarId;
  progress: UserProgress;
}

/** 描紅畫布回呼與屬性 */
export interface TracingCanvasProps {
  strokes: StrokePath[];
  symbol: string;
  accentColor: string;
  brushColor: string;
  onStrokeComplete?: (strokeIndex: number, totalStrokes: number) => void;
  onAllStrokesComplete?: (accuracy: number) => void;
  onDrawMove?: (x: number, y: number) => void;
  onStrokeStart?: () => void;
}

/** 繪本頁面上的可點擊互動彩蛋 */
export interface StoryHotspot {
  id: string;
  /** 對應繪本元素視覺類型（'word-art' 透過 visualWord/visualEmoji 顯示水彩插畫；'symbol-magic' 顯示發光符號） */
  visualKey: 'dad' | 'cup' | 'icecream' | 'bear' | 'owl' | 'bopomofo-b' | 'sun' | 'butterfly' | 'word-art' | 'symbol-magic';
  /** 對應生活詞彙名稱（用於查詢原創水彩插畫，如 '葡萄'、'Apple'） */
  visualWord?: string;
  /** 備用或查表用 Emoji */
  visualEmoji?: string;
  /** 魔法符號徽章顯示文字（當 visualKey === 'symbol-magic' 時顯示，如 'ㄆ'、'A'、'3'） */
  symbolBadge?: string;
  /** 畫布相對位置百分比 (0..100) */
  x: number;
  y: number;
  /** 點擊時顯示的小泡泡文字 */
  label: string;
  /** 點擊時朗讀的可愛台詞 */
  speechText: string;
}

/** 繪本場景主題 */
export type StorySceneId =
  | 'sunny-park'
  | 'picnic-cup'
  | 'icecream-magic'
  | 'b-hug-ending'
  | 'starry-night'
  | 'ocean-breeze'
  | 'rainbow-garden'
  | 'train-meadow';

/** 繪本單頁資料 */
export interface StoryPage {
  pageNumber: number;
  /** 舞台場景主題（由 Antigravity 動畫舞台渲染） */
  sceneId: StorySceneId;
  /** 頁面小標題 */
  title: string;
  /** 說故事旁白文字（溫柔短句，適合 3-5 歲） */
  narration: string;
  /** 畫面下方給家長或小朋友的互動提示 */
  interactionHint: string;
  /** 本頁強調的學習關鍵字 */
  highlightWords: string[];
  /** 可點擊觸發動畫與配音的互動彩蛋 */
  hotspots: StoryHotspot[];
}

/** 單一學習項目的專屬互動繪本（可擴充至全部 37 注音 + 26 字母 + 10 數字） */
export interface StoryBook {
  id: string;
  /** 對應的學習項目 ID（例如 'bpmf-b'） */
  itemId: string;
  symbol: string;
  title: string;
  subtitle: string;
  accentColor: string;
  pages: StoryPage[];
}

/** 音效引擎介面（由 Antigravity 實作，Claude/Codex 直接呼叫） */
export interface SoundEngineAPI {
  init(): void;
  playClick(): void;
  playPop(): void;
  playPageTurn(): void;
  playMagicChime(): void;
  playStrokeStep(stepIndex: number): void;
  playStrokeComplete(): void;
  playSuccessFanfare(): void;
  playGentleOops(): void;
  playStarCollect(): void;
  playStickerUnlock(): void;
  playBrushSparkle(): void;
  startBgm(theme: 'home' | 'story' | IslandId): void;
  stopBgm(): void;
  setBgmEnabled(enabled: boolean): void;
  setSfxEnabled(enabled: boolean): void;
  setBgmVolume(vol: number): void;
  setSfxVolume(vol: number): void;
}
