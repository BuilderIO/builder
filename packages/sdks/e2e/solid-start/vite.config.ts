import solid from '@solidjs/vite-plugin';
import path from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    solid({
      start: {
        app: './src/App.tsx',
        document: './src/Document.tsx',
        renderMode: 'async',
        nodeServer: true,
      },
      ssr: true,
    }),
  ],
  resolve: {
    alias: {
      '~': path.resolve(import.meta.dirname, './src'),
    },
  },
  optimizeDeps: {
    exclude: ['isolated-vm'],
  },
});
