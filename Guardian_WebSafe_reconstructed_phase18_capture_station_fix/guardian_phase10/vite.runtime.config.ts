import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig([
  {
    build: {
      outDir: 'runtime-build/background',
      emptyOutDir: true,
      sourcemap: true,
      lib: {
        entry: resolve(__dirname, 'src/background/index.ts'),
        formats: ['es'],
        fileName: () => 'service-worker.js',
      },
      rollupOptions: {
        output: { inlineDynamicImports: true },
      },
    },
  },
  {
    build: {
      outDir: 'runtime-build/content',
      emptyOutDir: true,
      sourcemap: true,
      lib: {
        entry: resolve(__dirname, 'src/content/index.ts'),
        formats: ['iife'],
        name: 'GuardianContentRuntime',
        fileName: () => 'content-script.js',
      },
      rollupOptions: {
        output: { inlineDynamicImports: true },
      },
    },
  },
]);
