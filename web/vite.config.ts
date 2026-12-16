import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 000-scaffolding T8：Vite + React 18 + TypeScript 骨架
// gen:api（openapi-typescript）与 lint（ESLint flat + Prettier）scripts 由 T9/T11 补
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    // 001 T1：dev 代理 /admin-api → 后端 48080（application-local.yaml 实锚）
    // dev 态同源规避 CORS；生产态 nginx 反代同构（代理行为实测挂 T5 活后端）
    proxy: {
      '/admin-api': {
        target: 'http://127.0.0.1:48080',
        changeOrigin: true,
      },
    },
  },
});
