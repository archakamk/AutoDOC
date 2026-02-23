import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  root: 'src/dashboard',
  base: '/',
  build: {
    outDir: '../../dist/dashboard',
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      '@dashboard': path.resolve(__dirname, 'src/dashboard'),
    },
  },
  server: {
    port: 4041,
    proxy: {
      '/api': 'http://localhost:4040',
      '/ws': {
        target: 'ws://localhost:4040',
        ws: true,
      },
    },
  },
});
