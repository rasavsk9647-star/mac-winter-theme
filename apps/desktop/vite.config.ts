import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        control: path.resolve(__dirname, 'control.html'),
        overlay: path.resolve(__dirname, 'overlay.html'),
        wallpaper: path.resolve(__dirname, 'wallpaper.html'),
      },
    },
  },
});
