import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    outDir: 'runtime-build/page-context',
    emptyOutDir: true,
    sourcemap: true,
    lib: {
      entry: resolve(__dirname, 'src/page-context/main-world-bridge.ts'),
      formats: ['iife'],
      name: 'GuardianMainWorldBridge',
      fileName: () => 'main-world-bridge.js',
    },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
