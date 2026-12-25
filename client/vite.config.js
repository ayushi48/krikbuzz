import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The browser uses the SAME scoring engine file as the server.
  resolve: { alias: { '@engine': path.resolve(import.meta.dirname, '../server/src/engine') } },
  // three.js is about 1 MB, but only the /3d page downloads it (its own lazy chunk).
  build: { chunkSizeWarningLimit: 1100 },
  server: { fs: { allow: ['..'] }, proxy: { '/api': 'http://localhost:4000', '/ws': { target: 'ws://localhost:4000', ws: true } } },
});
