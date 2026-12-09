import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // GitHub Pagesのようにサブパスで配信しても動くよう、アセットを相対パスで参照する
  base: './',
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
