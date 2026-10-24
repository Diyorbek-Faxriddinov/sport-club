import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    // Backend tayyor bo'lgach: VITE_API_MODE=http — so'rovlar shu proksi orqali ketadi
    proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } },
  },
});
