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
