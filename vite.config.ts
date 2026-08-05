import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  server: {
    port: 5288,
    strictPort: true,
    open: false,
  },
  preview: {
    port: 5288,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          matter: ['matter-js'],
        },
      },
    },
  },
  worker: {
    format: 'es',
  },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['tests/unit/**/*.{test,spec}.ts'],
  },
});
