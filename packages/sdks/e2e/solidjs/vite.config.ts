import solidPlugin from '@solidjs/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [solidPlugin()],
  server: {
    port: 3000,
  },
  build: {
    target: 'esnext',
  },
  optimizeDeps: {
    exclude: ['isolated-vm'],
  },
  resolve: {
    // we must preserve symlinks for our sym-linked package to work properly
    preserveSymlinks: true,
  },
});
