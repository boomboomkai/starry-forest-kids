# 星星森林小樂園 — 三方 AI 協作架構規格書

## 角色分工
- **Antigravity（本代理）**：架構整合、美術插畫資產（`public/assets/images/`）、童趣繪本視覺樣式（`src/index.css`）、動畫系統（`src/components/animations/`）、Web Audio 音樂與音效引擎（`src/audio/soundEngine.ts`）、最終整合建置與瀏覽器實機驗證。
- **Claude Code**：教育課綱資料庫（`src/data/bopomofo.ts`、`src/data/alphabet.ts`、`src/data/numbers.ts`、`src/data/stickers.ts`、`src/data/index.ts`）、狀態管理（`src/store/gameStore.ts`）、主介面與學習/應用小遊戲元件（`src/components/HomeMap.tsx`、`src/components/IslandHub.tsx`、`src/components/LearnCard.tsx`、`src/components/StickerBook.tsx`、`src/components/ParentModal.tsx`、`src/components/games/BubblePopGame.tsx`、`src/components/games/NumberApplyGame.tsx`、`src/components/games/MatchTrainGame.tsx`）。
- **Codex**：幼兒溫柔描紅核心演算法與 Canvas 元件（`src/engine/tracingEngine.ts`、`src/components/TracingCanvas.tsx`）、雙語語音發音引擎（`src/engine/speechEngine.ts`）、完整 Vitest 單元測試（`src/engine/__tests__/tracingEngine.test.ts`、`src/data/__tests__/curriculum.test.ts`）。

## 共用契約
- 所有型別定義於 `src/types/game.ts`，三方皆直接 import 使用，不可任意破壞既有欄位。
- 音效呼叫統一 import `{ soundEngine } from '../audio/soundEngine'`。
- 語音朗讀統一 import `{ speechEngine } from '../engine/speechEngine'`。
- 動畫元件統一從 `src/components/animations/` 匯入（`MascotCompanion`、`CelebrationOverlay`、`FloatingScenery`）。
