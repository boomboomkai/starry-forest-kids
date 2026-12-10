/**
 * 星星森林小樂園 — 應用程式進入點
 * 以 React 18 createRoot 掛載 App，並載入全域繪本樣式。
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

const container = document.getElementById('root');

if (!container) {
  throw new Error('找不到 #root 掛載點，請確認 index.html');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// 註冊離線快取 Service Worker（僅於正式建置啟用，避免本機開發快取干擾）
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // 不支援或受限環境時靜默略過
    });
  });
}
