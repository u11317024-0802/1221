import { defineConfig } from 'vite';
export default defineConfig({
  // GitHub Pages 專案網址為 /1221/；本機 npm run dev 不受影響。
  base: '/1221/',
  build: { outDir: 'dist', assetsDir: 'assets', sourcemap: false }
});
