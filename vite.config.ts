import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // 依模組職責切分產物，縮減首屏載入體積並提升瀏覽器快取命中率
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
            return 'react-vendor';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'icons-vendor';
          }
          if (id.includes('/src/audio/audioManifest')) {
            return 'audio-manifest';
          }
          if (id.includes('/src/data/stories')) {
            return 'stories-data';
          }
          if (id.includes('/src/data/')) {
            return 'curriculum-data';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
