import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 000-scaffolding T8：Vite + React 18 + TypeScript 骨架
// gen:api（openapi-typescript）与 lint（ESLint flat + Prettier）scripts 由 T9/T11 补
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
});
